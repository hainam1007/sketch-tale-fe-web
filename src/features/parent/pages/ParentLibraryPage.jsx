import FamilyBooks from "../components/FamilyBooks";
import { familyStoriesQuery } from "../services/familyStoryService";
import { useReaderFocus } from "../useReaderFocus";
import ParentReaderStage from "../components/ParentReaderStage";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  BookOpen,
  MagnifyingGlass,
  ArrowLeft,
  ArrowRight,
  SquaresFour,
  ListBullets,
  X,
  Sparkle,
} from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import ReaderPositionLost from "../components/ReaderPositionLost";
import UnavailableStory from "../components/UnavailableStory";
import { updateLibraryEntry, readingSaveWarning, useLibraryEntry, useReadingPosition } from "../useLibraryEntry";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../auth/useAuth";
import { useCatalogThemes } from "../useCatalogThemes";
import { childrenService } from "../services/childrenService";
import { moduleApiModes } from "../../../lib/api/featureApi";
import { queryKeys } from "../../../lib/api/queryKeys";
import { ErrorState, LoadingState } from "../../../components/feedback/States";
import "../parent-library.css";
import "../parent-experience.css";
import "../parent-library-redesign.css";
const topicNames = {
  Nature: "Thiên nhiên",
  Courage: "Lòng can đảm",
  Kindness: "Lòng tốt",
  Friendship: "Tình bạn",
  Family: "Gia đình",
  Adventure: "Phiêu lưu",
};
function topicLabel(value) {
  return Object.hasOwn(topicNames, value) ? topicNames[value] : value || "Khám phá";
}
function normalizeSearch(value) {
  return value.toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d")
    .trim().replace(/\s+/g, " ");
}

function topicOptions(stories, live) {
  const options = new Map();
  const groups = new Map();
  for (const story of stories) {
    const key = live ? story.categoryId : story.category;
    if (!key || !story.category || options.has(key)) continue;
    const label = topicLabel(story.category);
    options.set(key, { key, label, name: story.category });
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(key);
  }
  // Keep suffixes stable when the catalog changes order.
  for (const [label, keys] of groups) {
    if (keys.length < 2) continue;
    keys.sort().forEach((key, index) => {
      options.get(key).label = `${label} (${index + 1})`;
    });
  }
  return [...options.values()];
}

// Reveal the restored filter without moving the page or taking keyboard focus.
function revealTopic(button) {
  if (!button) return;
  const strip = button.parentElement;
  const bounds = strip.getBoundingClientRect();
  const item = button.getBoundingClientRect();
  if (item.left < bounds.left) strip.scrollLeft += item.left - bounds.left;
  else if (item.right > bounds.right) strip.scrollLeft += item.right - bounds.right;
}

function BookVolume({ story }) {
  return <span className="library-book-object" aria-hidden="true">
    <span className="library-book-back" />
    <span className="library-book-pages" />
    <span className="library-book-bottom" />
    <span className="library-book-front"><Cover story={story} /></span>
  </span>;
}
function Cover({ story }) {
  const [failedUrl, setFailedUrl] = useState(null);
  return story.imageUrl && failedUrl !== story.imageUrl ? (
    <img
      src={story.imageUrl}
      alt={`Bìa truyện ${story.title}`}
      loading="lazy"
      decoding="async"
      onError={() => setFailedUrl(story.imageUrl)}
    />
  ) : (
    <div
      className={`library-designed-cover library-cover-${story.category || "default"}`}
    >
      <img
        src={
          story.category === "Nature" || story.category === "Thiên nhiên"
            ? "/images/seed.webp"
            : story.category === "Courage" || story.category === "Adventure"
              ? "/images/stars.webp"
              : "/images/rabbit.webp"
        }
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
      />
      <div className="library-jacket-title">
        <span>SKETCHTALE</span>
        <strong>{story.title}</strong>
        <span>{topicLabel(story.category)}</span>
      </div>
    </div>
  );
}
export default function ParentLibraryPage() {
  const { user } = useAuth();
  const { stale, owner } = useLibraryEntry(user.id);
  if (stale) return <Navigate replace to="/parent/library" />;
  return <Library key={owner} user={user} owner={owner} />;
}

function Library({ user, owner }) {
  const navigate = useNavigate();
  const searchInput = useRef(null);
  const library = useRef(null);
  const location = useLocation();
  // Back restores the original history entry, even after a reader reload.
  // The reader's return link creates a new entry with router state instead.
  const [origin] = useState(() =>
    window.history.state?.sketchTaleLibraryOrigin ?? location.state?.libraryOrigin,
  );
  const returning = origin && origin.userId === user.id;
  const restored = useRef(false);
  const [params, setParams] = useSearchParams();
  const sort = params.get("sort") === "title" ? "title" : "default";
  const view = params.get("view") === "list" ? "list" : "grid";
  const live = moduleApiModes.parentCatalog === "real";
  const family = live && params.get("shelf") === "family";
  const mine = useQuery({ ...familyStoriesQuery(user.id), enabled: family });
  const catalog = useQuery({
    enabled: !family,
    refetchOnMount: returning && live ? "always" : true,
    queryKey: ["parent-stories", user.id, moduleApiModes.parentCatalog],
    queryFn: ({ signal }) => childrenService.storyCatalog({ signal }),
  });
  const search = params.get("q") || "";
  const categoryId = live ? params.get("categoryId") : null;
  const category = categoryId ? "" : params.get("category") || "";
  const hasTopic = Boolean(categoryId || category);
  const themes = useCatalogThemes(user.id, !family);
  const waitingForFilter = live && hasTopic && !themes.data;
  // A previously published story may have disappeared while the reader was open.
  const offline = catalog.isPaused || (waitingForFilter && themes.isPaused);
  const refreshing = returning && live && catalog.isFetching &&
    (!catalog.isFetchedAfterMount || catalog.isRefetchError);
  const loading = catalog.isPending || refreshing;
  const stories = (refreshing || catalog.isPaused || catalog.isError ? [] : catalog.data?.items || []).map(story => ({
    ...story, category: themes.data?.get(story.categoryId) || story.category,
  }));
  const requestedStory = params.get("story");
  const selected = requestedStory && stories.find(story =>
    live ? story.id.toLowerCase() === requestedStory.toLowerCase() : story.id === requestedStory,
  );
  const missingStory = live && requestedStory && !selected && catalog.isSuccess &&
    !catalog.isFetching && !catalog.isPaused;
  const featured = stories[0];
  const options = topicOptions(stories, live);
  // Older links select every topic with the supplied name.
  const matchesTopic = option => categoryId ? option.key === categoryId : option.name === category;
  const activeTopic = options.find(matchesTopic);
  const missingTopic = catalog.isSuccess && !loading && hasTopic && !waitingForFilter && !activeTopic;
  const needle = normalizeSearch(search);
  const hasFilters = Boolean(search || hasTopic);
  const filtered = stories
    .filter(story =>
      (!hasTopic || (categoryId ? story.categoryId === categoryId : story.category === category)) &&
      (!needle || normalizeSearch(
        `${story.title} ${story.description} ${topicLabel(story.category)}`,
      ).includes(needle)),
    )
    .sort((a, b) =>
      sort === "title" ? a.title.localeCompare(b.title, "vi") : 0,
    );
  function update(name, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    // Commit controlled filters before the next input or navigation reads them.
    setParams(next, { state: { libraryOwner: owner }, replace: true, flushSync: name !== "story" });
  }
  function selectTopic(key, clearSearch = false) {
    const next = new URLSearchParams(params);
    next.delete("category");
    next.delete("categoryId");
    if (key) next.set(live ? "categoryId" : "category", key);
    if (clearSearch) next.delete("q");
    setParams(next, { state: { libraryOwner: owner }, replace: true, flushSync: true });
  }
  function clearSearch() {
    update("q", "");
    searchInput.current?.focus();
  }
  function resetFilters(clearKeyword) {
    selectTopic("", clearKeyword);
    searchInput.current?.focus();
  }
  useEffect(() => {
    if (!returning || restored.current || family || selected || !catalog.isSuccess ||
        catalog.isFetching || offline || waitingForFilter) return;
    const frame = requestAnimationFrame(() => {
      restored.current = true;
      // A slow response must not interrupt someone already using the library.
      if (library.current?.contains(document.activeElement)) return;
      const controls = Array.from(library.current.querySelectorAll("[data-library-control]"));
      const sameStory = controls.filter(node => node.dataset.storyId === origin.storyId);
      const target = sameStory.find(node => node.dataset.libraryControl === origin.control) ??
        sameStory.find(node => node.dataset.libraryControl === "title");
      if (!target) {
        searchInput.current?.focus();
        return;
      }
      target.focus({ preventScroll: true });
      const box = target.getBoundingClientRect();
      const top = Math.max(80, Math.min(origin.top, window.innerHeight - box.height - 12));
      window.scrollBy({ top: box.top - top, behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [returning, origin, family, selected, catalog.isSuccess, catalog.isFetching, offline, waitingForFilter]);

  function storyButton(story, control) {
    return {
      "data-story-id": story.id,
      "data-library-control": control,
      onClick: event => openStory(story, control, event.currentTarget.getBoundingClientRect().top),
    };
  }
  function openStory(story, control, top) {
    const libraryOrigin = { userId: user.id, storyId: story.id, control, top };
    // Preserve React Router's key, index and user state without adding a navigation.
    updateLibraryEntry({ sketchTaleLibraryOrigin: libraryOrigin });
    const query = params.toString();
    navigate(`/parent/library/${encodeURIComponent(story.id)}/read`, {
      state: {
        story,
        libraryOrigin,
        libraryOwner: owner,
        returnTo: query ? `/parent/library?${query}` : "/parent/library",
      },
    });
  }
  return (
    <div ref={library} className="parent-page parent-catalog family-catalog library-redesign">
      <header className="family-library-heading">
        <div>
          <p className="workspace-eyebrow">PHỤ HUYNH / THƯ VIỆN TRUYỆN</p>
          <h1>Thư viện truyện</h1>
        </div>
        <div className="library-heading-note">
          <BookOpen size={24} weight="duotone" aria-hidden="true" />
          <span>
            Mỗi ngày,
            <br />
            <strong>một câu chuyện</strong>
          </span>
        </div>
      </header>
      {live && (family || !selected) && (
        <nav className="book-shelves" aria-label="Kho truyện">
          <Link to="/parent/library" aria-current={!family ? "page" : undefined}>Truyện mẫu</Link>
          <Link to="/parent/library?shelf=family" aria-current={family ? "page" : undefined}>Truyện gia đình</Link>
        </nav>
      )}
      {family ? <FamilyBooks key={user.id} query={mine} /> : missingStory ? (
        <section className="catalog-detail">
          <button className="parent-text-link parent-reader-back library-back-button" onClick={() => update("story", "")}>
            <ArrowLeft size={18} /> Về thư viện truyện
          </button>
          <UnavailableStory />
        </section>
      ) : selected ? (
        <StoryDetail
          key={selected.id}
          owner={owner}
          story={selected}
          themeNames={themes.data}
          userId={user.id}
          returnTo={`/parent/library?${params.toString()}`}
          onBack={() => update("story", "")}
        />
      ) : (
        <>
          {catalog.isSuccess && featured && (
            <section
              className={`library-discovery ${stories.length < 2 ? "library-discovery-single" : ""}`}
              aria-label="Khám phá truyện"
            >
              <article className="library-spotlight">
                <div className="library-spotlight-copy">
                  <p className="library-overline">
                    <Sparkle size={16} weight="fill" aria-hidden="true" /> CÙNG
                    BÉ KHÁM PHÁ
                  </p>
                  <h2>{featured.title}</h2>
                  <p>
                    {featured.description ||
                      "Mở câu chuyện và cùng bé khám phá những điều thú vị qua từng trang sách."}
                  </p>
                  <span className="library-topic-label">
                    {topicLabel(featured.category)}
                  </span>
                  <button
                    className="workspace-button"
                    {...storyButton(featured, "discover")}
                  >
                    Khám phá câu chuyện{" "}
                    <ArrowRight size={18} aria-hidden="true" />
                  </button>
                </div>
                <button
                  className="library-spotlight-cover"
                  {...storyButton(featured, "featured")}
                  aria-label={`Khám phá ${featured.title}`}
                >
                  <BookVolume key={featured.id} story={featured} />
                </button>
              </article>
              {stories.length > 1 && (
                <aside
                  className="library-next-shelf"
                  aria-labelledby="library-next-title"
                >
                  <p className="library-overline">TRÊN KỆ SÁCH</p>
                  <h2 id="library-next-title">Thêm một câu chuyện</h2>
                  {stories.slice(1, 3).map((story) => (
                    <button
                      className="library-mini-book"
                      key={story.id}
                      aria-label={`Xem truyện ${story.title}`}
                      {...storyButton(story, "mini")}
                    >
                      <div className="library-mini-cover">
                        <Cover story={story} />
                      </div>
                      <span className="library-mini-copy">
                        <small>{topicLabel(story.category)}</small>
                        <strong>{story.title}</strong>
                        <span>
                          Xem truyện <ArrowRight size={14} aria-hidden="true" />
                        </span>
                      </span>
                    </button>
                  ))}
                </aside>
              )}
            </section>
          )}
          <section className="library-browse" aria-label="Tìm và chọn truyện">
            <section className="family-library-controls">
              <div className="library-search">
                <MagnifyingGlass size={22} />
                <label className="sr-only" htmlFor="catalog-search">Tìm truyện</label>
                <input
                  id="catalog-search"
                  ref={searchInput}
                  value={search}
                  onKeyDown={(event) => {
                    if (event.key !== "Escape" || event.nativeEvent.isComposing || !search) return;
                    event.preventDefault();
                    clearSearch();
                  }}
                  onChange={(event) => update("q", event.target.value)}
                />
                {search && (
                  <button
                    type="button"
                    className="library-clear-search"
                    aria-label="Xóa tìm kiếm"
                    onClick={clearSearch}
                  >
                    <X size={17} />
                  </button>
                )}
              </div>
              <label className="family-sort">
                <span className="sr-only">Sắp xếp truyện</span>
                <select
                  value={sort}
                  onChange={(event) => update("sort", event.target.value === "title" ? "title" : "")}
                >
                  <option value="default">Thứ tự thư viện</option>
                  <option value="title">Tên truyện A–Z</option>
                </select>
              </label>
            </section>
            {live && catalog.isSuccess && themes.isError && (
              <p role="alert">
                Chưa tải được chủ đề.{" "}
                <button type="button" className="parent-text-link" disabled={themes.isFetching}
                  onClick={() => themes.refetch()}>Thử tải lại chủ đề</button>
              </p>
            )}
            <div className="catalog-filters" aria-label="Chủ đề truyện">
              <button ref={!hasTopic ? revealTopic : null} aria-pressed={!hasTopic} onClick={() => selectTopic("")}>
                Tất cả truyện
              </button>
              {options.map(option => (
                <button
                  key={option.key}
                  ref={activeTopic === option ? revealTopic : null}
                  aria-pressed={matchesTopic(option)}
                  onClick={() => selectTopic(option.key)}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <div className="family-section-heading">
              <div>
                <h2>
                  {(categoryId ? activeTopic?.label : category && topicLabel(category)) ||
                    "Chọn một câu chuyện hôm nay"}
                </h2>
                {!offline && !catalog.isError && !waitingForFilter && !missingTopic && <p role="status">
                  {loading
                    ? "Đang mở kệ truyện…"
                    : `${filtered.length} truyện${search ? ` cho “${search}”` : ""}`}
                </p>}
              </div>
              <div className="library-results-actions">
                {hasFilters && (
                  <button
                    className="library-reset"
                    onClick={() => resetFilters(true)}
                  >
                    Xóa bộ lọc <X size={14} aria-hidden="true" />
                  </button>
                )}
                <div
                  className="library-view-toggle"
                  role="group"
                  aria-label="Cách hiển thị truyện"
                >
                  <button
                    aria-label="Xem dạng lưới"
                    aria-pressed={view === "grid"}
                    onClick={() => update("view", "")}
                  >
                    <SquaresFour size={19} aria-hidden="true" />
                  </button>
                  <button
                    aria-label="Xem dạng danh sách"
                    aria-pressed={view === "list"}
                    onClick={() => update("view", "list")}
                  >
                    <ListBullets size={19} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
            {offline ? (
              <p role="alert">Mất kết nối mạng. Thư viện sẽ tự tải lại khi có mạng.</p>
            ) : loading ? (
              <LoadingState label="Đang mở kệ truyện" />
            ) : catalog.isError ? (
              <ErrorState
                message={catalog.error.message}
                onRetry={() => catalog.refetch()}
              />
            ) : waitingForFilter ? (
              themes.isError ? null : <LoadingState label="Đang tải chủ đề" />
            ) : missingTopic ? (
              <div className="family-panel family-empty">
                <p role="status">Chủ đề này không còn trong thư viện.</p>
                <button className="workspace-button" onClick={() => resetFilters(false)}>
                  Bỏ lọc chủ đề
                </button>
              </div>
            ) : filtered.length ? (
              <div className={`catalog-grid library-view-${view}`}>
                {filtered.map((story) => (
                  <article className="catalog-book" key={story.id}>
                    <div className="family-cover-wrap">
                      <button
                        className="catalog-cover"
                        {...storyButton(story, "cover")}
                        aria-label={`Xem trước ${story.title}`}
                      >
                        <BookVolume story={story} />
                        {(story.totalPageNumbers > 0 ||
                          story.pages?.length > 0) && (
                          <span>
                            {story.totalPageNumbers || story.pages.length} trang
                          </span>
                        )}
                      </button>
                    </div>
                    <div className="catalog-book-copy">
                      <p className="catalog-category">
                        {topicLabel(story.category)}
                      </p>
                      <h3>
                        <button {...storyButton(story, "title")}>
                          {story.title}
                        </button>
                      </h3>
                      <p>{story.description}</p>
                      <button
                        className="parent-text-link library-read-button"
                        {...storyButton(story, "read")}
                      >
                        Đọc truyện <ArrowRight size={18} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="family-panel family-empty">
                <BookOpen size={40} />
                <h2>
                  Chưa tìm thấy câu chuyện phù hợp
                </h2>
                <p>
                  Thử chủ đề khác hoặc thay đổi từ khóa tìm kiếm.
                </p>
                <button
                  className="workspace-button"
                  onClick={() => resetFilters(true)}
                >
                  Xem tất cả truyện
                </button>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
function StoryDetail({ story, owner, userId, returnTo, onBack, themeNames }) {
  const { turn, onStageReady } = useReaderFocus();
  const { initialPath, savePath, saveFailed } = useReadingPosition(story.id, owner);
  const [pageId, setPageId] = useState(initialPath[0] ?? null);
  useLayoutEffect(() => {
    if (pageId) savePath([pageId]);
  }, [pageId, savePath]);
  const detail = useQuery({
    queryKey: queryKeys.parentCatalogStory(userId, story.id, moduleApiModes.parentCatalog),
    queryFn: ({ signal }) =>
      childrenService.catalogStory({ storyId: story.id, signal }),
    enabled: moduleApiModes.parentCatalog === "real",
    staleTime: 60_000,
    refetchOnMount: "always",
  });
  const current = detail.data || story;
  const pages = current.pages ?? [];
  const pageIndex = pageId === null ? 0 : pages.findIndex(item => item.id === pageId);
  const page = pages[pageIndex];
  if (pageId === null && page?.id && !detail.isFetching && !detail.isPaused && !detail.isError) {
    setPageId(page.id);
  }
  return (
    <section className="catalog-detail">
      <button className="parent-text-link parent-reader-back library-back-button" onClick={onBack}>
        <ArrowLeft size={18} /> Về thư viện truyện
      </button>
      {detail.isPaused ? (
        <p role="alert">Mất kết nối mạng. Chi tiết truyện sẽ tự tải lại khi có mạng.</p>
      ) : detail.isFetching ? (
        <LoadingState label="Đang tải chi tiết truyện" />
      ) : detail.error?.code === "PARENT_STORY_NOT_PUBLISHED" ? (
        <UnavailableStory userId={userId} storyId={story.id} />
      ) : detail.isError ? (
        <ErrorState
          message={detail.error.message}
          onRetry={() => detail.refetch()}
        />
      ) : moduleApiModes.parentCatalog === "real" && !detail.isFetchedAfterMount ? (
        <LoadingState />
      ) : (
        <div className="catalog-detail-grid">
          <article className="catalog-reader">
            <div className="catalog-reader-heading">
              <p className="catalog-category">{topicLabel(themeNames?.get(current.categoryId) || current.category)}</p>
              <h2>{current.title}</h2>
              <p>{current.description}</p>
                  {current.pages?.length > 0 && (
                    <Link
                      className="workspace-button parent-reader-start"
                      to={`/parent/library/${encodeURIComponent(current.id)}/read`}
                      state={{ returnTo, fromStoryDetail: true }}
                    >
                      <BookOpen size={18} aria-hidden="true" /> Đọc truyện
                    </Link>
                  )}
            </div>
            {pageIndex < 0 && pages.length > 0 ? (
              <ReaderPositionLost onRestart={turn(() => setPageId(pages[0].id))} />
            ) : page ? (
              <>
                {saveFailed && <p role="status">{readingSaveWarning}</p>}
                <ParentReaderStage onStageReady={onStageReady} key={page.id} story={current} page={page} />
                <nav className="catalog-pagination" aria-label="Trang truyện">
                  <button
                    className="workspace-button workspace-button-quiet"
                    disabled={pageIndex === 0}
                    onClick={turn(() => setPageId(pages[pageIndex - 1].id))}
                  >
                    Trang trước
                  </button>
                  <span>
                    Trang {pageIndex + 1} / {current.pages.length}
                  </span>
                  <button
                    className="workspace-button workspace-button-quiet"
                    disabled={pageIndex === current.pages.length - 1}
                    onClick={turn(() => setPageId(pages[pageIndex + 1].id))}
                  >
                    Trang tiếp theo
                  </button>
                </nav>
              </>
            ) : (
              <div className="family-story-preview">
                <Cover story={current} />
                <p>Giới thiệu câu chuyện để bố mẹ chọn đọc cùng bé.</p>
              </div>
            )}
          </article>
        </div>
      )}
    </section>
  );
}
