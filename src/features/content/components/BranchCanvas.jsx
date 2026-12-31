import {
  memo,
  useState,
  useMemo,
  useRef,
  useLayoutEffect,
  useEffectEvent,
} from "react";
import {
  Flag,
  FlagCheckered,
  TreeStructure,
  WarningCircle,
  CheckCircle,
  Plus,
  Minus,
  ArrowsOut,
  Feather,
  Waves,
  MagicWand,
  BookOpen,
} from "@phosphor-icons/react";
import { W, H, arrange, routes, describe } from "../services/branchMap";

export function Thumb({ p, media }) {
  const { story, Thumbnail, assets } = media;
  return (
    <span className="story-page-thumbnail bm-thumb" aria-hidden="true">
      {p.backgroundUrl ||
      p.backgroundAssetId ||
      p.imageObjects?.length ||
      story.roles.some((r) => r.slots?.some((s) => s.pageId === p.id)) ? (
        <Thumbnail page={p} story={story} assets={assets} />
      ) : (
        <>
          <BookOpen size={28} /> {p.pageNumber}
        </>
      )}
    </span>
  );
}
function readPositions(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}
const limit = (z) => Math.min(2, Math.max(0.025, z));
const BranchCanvas = memo(function BranchCanvas({
  model,
  media,
  storageKey,
  selected,
  focus,
  edge,
  trail,
  list,
  locked,
  onPick,
  onEdit,
  onLink,
  onMenu,
  onContent,
}) {
  const ref = useRef(null),
    drag = useRef(null),
    skip = useRef(false);
  const [manual, setManual] = useState(() => readPositions(storageKey));
  const [layoutVersion, setLayoutVersion] = useState(0);
  const [view, setView] = useState({ x: 0, y: 0, z: 1 });
  const [wire, setWire] = useState(null);
  const [hover, setHover] = useState(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const positions = useMemo(() => {
    const auto = arrange(model);
    for (const [id, pos] of Object.entries(manual))
      if (auto[id] && Number.isFinite(pos?.x) && Number.isFinite(pos?.y))
        auto[id] = pos;
    return auto;
  }, [model, manual]);
  const links = useMemo(() => routes(model, positions), [model, positions]);
  const points = Object.values(positions);
  const left = Math.min(...points.map((p) => p.x)) - 36,
    top = Math.min(...points.map((p) => p.y), ...links.map((e) => e.ly)) - 36;
  const width = Math.max(...points.map((p) => p.x)) + W + 36 - left,
    height = Math.max(...points.map((p) => p.y)) + H + 36 - top;
  const fit = () => {
    const z = Math.min(1.12, size.w / width, (size.h - 54) / height);
    return {
      z,
      x: (size.w - width * z) / 2 - left * z,
      y: (size.h - 54 - height * z) / 2 - top * z,
    };
  };
  function center(id, z = Math.max(0.84, view.z)) {
    const p = positions[id];
    if (p)
      setView({
        x: size.w / 2 - (p.x + W / 2) * z,
        y: (size.h - 54) / 2 - (p.y + H / 2) * z,
        z,
      });
  }
  useLayoutEffect(() => {
    const obs = new ResizeObserver(([entry]) =>
      setSize({ w: entry.contentRect.width, h: entry.contentRect.height }),
    );
    obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  const frameMap = useEffectEvent(() => {
    if (!size.w || list) return;
    if (fit().z < 0.58) center(selected || model.pages[0].id, 0.9);
    else setView(fit());
  });
  useLayoutEffect(() => {
    const frame = requestAnimationFrame(() => frameMap());
    return () => cancelAnimationFrame(frame);
  }, [size, list, model.depths, layoutVersion]);
  const reveal = useEffectEvent(() => {
    if (list) {
      ref.current.querySelector('.bm-list-row[data-selected="true"]')
        ?.scrollIntoView({ block: "nearest" });
    } else if (focus?.id && focus.id === selected) {
      center(selected);
    }
  });
  useLayoutEffect(() => {
    const frame = requestAnimationFrame(() => reveal());
    return () => cancelAnimationFrame(frame);
  }, [focus, list]);
  function zoom(scale, x = size.w / 2, y = size.h / 2) {
    const z = limit(view.z * scale);
    setView({
      z,
      x: x - ((x - view.x) * z) / view.z,
      y: y - ((y - view.y) * z) / view.z,
    });
  }
  function save(value) {
    setManual(value);
    try {
      localStorage.setItem(storageKey, JSON.stringify(value));
    } catch {
      /* Session only */
    }
  }
  function down(e) {
    skip.current = false;
    const route = e.target.closest(".bm-label,.bm-line");
    if (route && e.button === 0) {
      route.setPointerCapture(e.pointerId);
      return;
    }
    if (e.button !== 0 || e.target.closest(".bm-controls,.bm-mini")) return;
    const card = e.target.closest("[data-page]");
    const id = card?.dataset.page;
    const bounds = card?.getBoundingClientRect();
    const link =
      !locked &&
      !!bounds &&
      (e.target.closest(".bm-port") ||
        Math.hypot(
          e.clientX - bounds.right,
          e.clientY - bounds.top - bounds.height / 2,
        ) <
          18 * view.z);
    drag.current = {
      id,
      link,
      x: e.clientX,
      y: e.clientY,
      origin: positions[id] || view,
    };
  }
  function move(e) {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x,
      dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 4) return;
    d.moved = true;
    ref.current.setPointerCapture(e.pointerId);
    if (!d.id) setView({ ...view, x: d.origin.x + dx, y: d.origin.y + dy });
    else if (d.link) {
      const box = ref.current.getBoundingClientRect();
      setWire({
        id: d.id,
        x: (e.clientX - box.left - view.x) / view.z,
        y: (e.clientY - box.top - view.y) / view.z,
      });
    } else {
      d.next = {
        ...manual,
        [d.id]: { x: d.origin.x + dx / view.z, y: d.origin.y + dy / view.z },
      };
      setManual(d.next);
    }
  }
  function up(e) {
    const d = drag.current;
    drag.current = null;
    setWire(null);
    if (!d) return;
    if (!d.moved) {
      if (!d.id) onPick(null);
      else if (d.link && !e.target.closest(".bm-port")) {
        skip.current = true;
        onMenu(d.id);
      }
      return;
    }
    skip.current = true;
    if (d.link) {
      const target = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest("[data-page]")?.dataset.page;
      if (target) onLink(d.id, target);
    } else if (d.next) save(d.next);
  }
  const active = hover || edge;
  const warning = (p) =>
    model.issues.some((i) => i.pageId === p.id) ||
    model.warnings.some((i) => i.pageId === p.id);
  const status = (p) => (
    <span className="bm-state">
      {p.isStartPage && (
        <span>
          <Flag weight="fill" /> Bắt đầu
        </span>
      )}
      {p.isEndingPage ? (
        <span>
          <FlagCheckered /> Kết thúc
        </span>
      ) : (
        <span>
          <TreeStructure /> {p.outgoingChoices.length} lựa chọn
        </span>
      )}
      {warning(p) ? (
        <WarningCircle size={17} color="#bc392c" aria-label="Cần sửa" />
      ) : (
        <CheckCircle size={17} color="#118461" aria-label="Hợp lệ" />
      )}
    </span>
  );
  const port = (p) => (
    <button
      className="bm-port"
      aria-label={"Thao tác trang " + p.pageNumber}
      title="Kéo để nối hoặc nhấn để mở thao tác"
      disabled={locked}
      onClick={() => onMenu(p.id)}
    >
      <Plus weight="bold" size={16} />
    </button>
  );
  if (list)
    return (
      <div ref={ref} className="bm-list">
        {model.pages.map((p) => (
          <div
            key={p.id}
            className="bm-list-row"
            data-selected={selected === p.id}
          >
            <button onClick={() => onPick(p.id)}>
              <Thumb p={p} media={media} />
              <span>
                Trang {p.pageNumber} · {describe(p)}
                {status(p)}
              </span>
            </button>
            {port(p)}
            {p.outgoingChoices.map((c) => (
              <button
                key={c.id}
                aria-pressed={
                  edge?.id === c.id || !!trail?.some((t) => t.choice === c.id)
                }
                onClick={() => onEdit(p.id, c)}
              >
                {c.choiceText} → Trang{" "}
                {model.byId.get(c.targetPageId)?.pageNumber || "?"}
              </button>
            ))}
          </div>
        ))}
      </div>
    );
  return (
    <div
      ref={ref}
      className="bm-stage"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => {
        drag.current = null;
        setWire(null);
      }}
      onPointerLeave={() => {
        if (!drag.current?.moved) drag.current = null;
      }}
      onClickCapture={(e) => {
        if (skip.current && e.detail) {
          skip.current = false;
          e.stopPropagation();
        }
      }}
      onWheel={(e) => {
        const box = ref.current.getBoundingClientRect();
        zoom(
          e.deltaY > 0 ? 0.88 : 1.14,
          e.clientX - box.left,
          e.clientY - box.top,
        );
      }}
    >
      <div
        className="bm-world"
        style={{
          transform: `translate(${view.x}px,${view.y}px) scale(${view.z})`,
        }}
      >
        <svg width="1" height="1" overflow="visible">
          <defs>
            <marker
              id="bm-tip"
              markerWidth="6"
              markerHeight="6"
              refX="5"
              refY="3"
              orient="auto"
            >
              <path d="M0 0 L6 3 L0 6Z" fill="#485d78" />
            </marker>
          </defs>
          {links.map(({ from, to, choice, path }) => (
            <path
              key={choice.id}
              d={path}
              className="bm-line"
              data-active={
                active
                  ? active.id === choice.id
                  : trail
                    ? trail.some((t) => t.choice === choice.id)
                    : selected === from || selected === to
              }
              markerEnd="url(#bm-tip)"
              onMouseEnter={() => setHover(choice)}
              onMouseLeave={() => setHover(null)}
              onClick={() => onEdit(from, choice)}
            />
          ))}
          {wire && (
            <path
              pointerEvents="none"
              stroke="#bb7700"
              strokeWidth="3"
              strokeDasharray="6 4"
              d={`M${positions[wire.id].x + W} ${positions[wire.id].y + H / 2} L${wire.x} ${wire.y}`}
            />
          )}
        </svg>
        {links.map(({ from, choice: c, lx, ly }) => (
          <button
            key={c.id}
            className="bm-label"
            style={{ left: lx, top: ly }}
            title={c.choiceText}
            data-active={
              active?.id === c.id || trail?.some((t) => t.choice === c.id)
            }
            onMouseEnter={() => setHover(c)}
            onMouseLeave={() => setHover(null)}
            onClick={() => onEdit(from, c)}
          >
            {c.requiredCanFly && <Feather />}
            {c.requiredCanSwim && <Waves />}
            <span>
              {c.displayOrder}. {c.choiceText}
            </span>
          </button>
        ))}
        {model.pages.map((p) => (
          <div
            key={p.id}
            data-page={p.id}
            style={{
              left: positions[p.id].x,
              top: positions[p.id].y,
              width: W,
              height: H,
            }}
            className={[
              "bm-card",
              p.isStartPage && "start",
              warning(p) && "problem",
              model.isolated.includes(p) && "isolated",
              selected === p.id && "selected",
              ((active &&
                (active.sourcePageId === p.id ||
                  active.targetPageId === p.id)) ||
                trail?.some((t) => t.id === p.id)) &&
                "visited",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <button
              className="bm-face"
              aria-label={"Chọn trang " + p.pageNumber + " · " + describe(p)}
              onClick={() => onPick(p.id)}
              onDoubleClick={() => onContent(p.id)}
            >
              <Thumb p={p} media={media} />
              <b>Trang {p.pageNumber}</b>
              <span className="bm-caption">{describe(p)}</span>
              {status(p)}
            </button>
            {port(p)}
          </div>
        ))}
      </div>
      <div className="bm-controls">
        <button title="Thu nhỏ" onClick={() => zoom(0.8)}>
          <Minus />
        </button>
        {Math.round(view.z * 100)}%
        <button title="Phóng to" onClick={() => zoom(1.25)}>
          <Plus />
        </button>
        <button title="Vừa màn hình" onClick={() => setView(fit())}>
          <ArrowsOut />
        </button>
        <button
          title="Tự sắp xếp"
          onClick={() => {
            save({});
            setLayoutVersion((v) => v + 1);
          }}
        >
          <MagicWand /> Sắp xếp
        </button>
      </div>
      {points.length >= 8 && (
        <svg
          className="bm-mini"
          viewBox={`${left} ${top} ${width} ${height}`}
          preserveAspectRatio="none"
          onClick={(e) => {
            const b = e.currentTarget.getBoundingClientRect();
            setView({
              ...view,
              x:
                size.w / 2 -
                (left + ((e.clientX - b.left) * width) / b.width) * view.z,
              y:
                size.h / 2 -
                (top + ((e.clientY - b.top) * height) / b.height) * view.z,
            });
          }}
        >
          {model.pages.map((p) => (
            <rect
              key={p.id}
              {...positions[p.id]}
              width={W}
              height={H}
              fill={selected === p.id ? "#ffbb1d" : "#7b8ba1"}
            />
          ))}
          <rect
            x={-view.x / view.z}
            y={-view.y / view.z}
            width={size.w / view.z}
            height={size.h / view.z}
            fill="#ffc33030"
            stroke="#102647"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}
    </div>
  );
});
export default BranchCanvas;
