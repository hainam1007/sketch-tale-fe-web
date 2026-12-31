import { matchesCopy, matchesTemplate } from "../services/familyClone";
import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { apiRequest } from "../../../lib/api/httpClient";
import { createParentSessionGuard, requireFamilyConnection } from "../services/parentSession";
import { familyStoriesQuery } from "../services/familyStoryService";
import { getFamilyBook, readCopiedPages } from "../services/familyPreview";

// BE-21: the clone changes native IDs but copies composition JSON verbatim.
function hasNativeReferences(page) {
  // Only persisted IDs are copied. Captions and generated reader tracks are unrelated.
  const stored = page.compositionData;
  const native = id => /^page-audio(?:-track)?:/i.test(id);
  return Object.keys(page.slotExtensions || {}).length > 0 ||
    Object.keys(page.quizExtensions || {}).length > 0 ||
    page.animationClips?.some(clip => !page.imageObjects?.some(image => image.id === clip.targetId)) ||
    stored?.assets?.some(asset => native(asset.id)) ||
    stored?.audioTracks?.some(track => native(track.id) || native(track.assetId));
}

export default function CloneFamilyBook({ story, userId }) {
  const client = useQueryClient();
  const mutationKey = ["clone-family", userId, story.id];
  const busy = useIsMutating({ mutationKey }) > 0;
  const clone = useMutation({
    mutationKey, retry: false, networkMode: "always",
    mutationFn: async () => {
      requireFamilyConnection();
      const guard = createParentSessionGuard();
      const mine = familyStoriesQuery(userId);
      // The template reader hides non-active pages, but the clone repository
      // may include them. Check the complete page list before the only POST.
      const raw = await apiRequest({
        path: "/storypage-template/pages/" + encodeURIComponent(story.id), forceReal: true,
      });
      const pages = Array.isArray(raw) ? raw : raw?.items;
      if (!matchesTemplate(story, pages)) throw new Error("Các trang truyện mẫu không khớp với bản đang đọc. Hãy tải lại truyện trước khi tạo bản riêng.");
      guard();
      requireFamilyConnection();
      let created;
      try {
        created = await apiRequest({
          path: "/story-custom/clone-from-template", method: "POST", forceReal: true,
          skipRefresh: true, responseType: "created", body: { storyTemplateId: story.id },
        });
      } catch (error) {
        if ([400, 401, 403, 404, 409].includes(error.status)) {
          if (/credit/i.test(error.serverMessage || "")) throw new Error("Không đủ credit để tạo bản riêng.");
          throw error;
        }
      }
      guard();
      await client.invalidateQueries({ queryKey: mine.queryKey, refetchType: "none" });
      try {
        if (typeof created?.id === "string" && created.id.trim()) {
          guard();
          const book = await getFamilyBook(userId, created.id);
          guard();
          if (book.status === "Draft" && book.pages === pages.length) {
            const copied = await readCopiedPages(book.id, guard);
            guard();
            if (matchesCopy(pages, copied)) return book;
          }
        }
      } catch {
        // A failed verification must never retry the POST.
      }
      guard();
      await client.fetchQuery({ ...mine, staleTime: 0, retry: false }).catch(() => undefined);
      return null;
    },
  });

  if (story.pages.some(hasNativeReferences)) return <span role="status">Chưa thể tạo bản riêng vì bố cục có thể bị sai sau khi sao chép.</span>;
  if (clone.isSuccess) return clone.data
    ? <Link className="workspace-button" to={"/parent/custom-stories/" + encodeURIComponent(clone.data.id) + "/preview"}>Đọc thử bản nháp</Link>
    : <span role="alert">Chưa xác nhận được bản sao. <Link to="/parent/library?shelf=family">Kiểm tra truyện gia đình</Link></span>;
  return <div>
    <button className="workspace-button workspace-button-quiet" type="button" disabled={busy || clone.isPending}
      onClick={() => clone.mutate()}>{busy ? "Đang tạo bản riêng…" : "Tạo bản riêng"}</button>
    {clone.isError && <p role="alert">{clone.error.message}</p>}
  </div>;
}
