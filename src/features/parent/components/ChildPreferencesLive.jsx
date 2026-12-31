import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useAuth } from "../../auth/useAuth";
import { createParentSessionGuard } from "../services/parentSession";
import { childPreferencesService } from "../services/childPreferencesService";

function ChoicePanel({ title, options, selectedIds, getLabel, onSave }) {
  const [draft, setDraft] = useState(selectedIds);
  const [saved, setSaved] = useState(selectedIds);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [checkSession] = useState(createParentSessionGuard);
  const mutation = useMutation({
    mutationFn: changes => {
      checkSession();
      return onSave(changes);
    },
    retry: false,
  });
  const dirty = [...draft].sort().join("|") !== [...saved].sort().join("|");
  const optionIds = new Set(options.map((item) => item.id));
  const allOptions = [...options, ...saved.filter((id) => !optionIds.has(id)).map((id) => ({ id, unavailable: true }))];
  const labelFor = (item) => item.unavailable ? `Không còn trong danh mục (${item.id.slice(0, 8)})` : getLabel(item);
  const visible = allOptions.filter((item) => labelFor(item).toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi")));

  function toggle(id) {
    setDraft((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
    setMessage("");
    mutation.reset();
  }

  async function save() {
    try {
      const confirmed = await mutation.mutateAsync({ selectedIds: draft, baseline: saved });
      setDraft(confirmed);
      setSaved(confirmed);
      setMessage("Đã lưu và đọc lại từ máy chủ.");
    } catch {
      setMessage("");
    }
  }

  return <section className="parent-pending-panel child-preferences-panel" aria-label={title}>
    <div className="child-preferences-heading"><h2>{title}</h2><strong>{draft.length} đã chọn</strong></div>
    <label className="child-preferences-search">Tìm trong danh sách<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Tìm ${title.toLocaleLowerCase("vi")}`} /></label>
    {visible.length ? <div className="child-preferences-options">{visible.map((item) => <label key={item.id} className="child-preferences-option"><input type="checkbox" checked={draft.includes(item.id)} disabled={mutation.isPending} onChange={() => toggle(item.id)} /><span>{labelFor(item)}</span></label>)}</div> : <p>{search ? "Không tìm thấy mục phù hợp." : "Chưa có mục nào khả dụng."}</p>}
    {mutation.isError && <p className="parent-form-alert" role="alert">{mutation.error.message}</p>}
    {message && <p role="status">{message}</p>}
    <div className="parent-form-actions">{dirty && <span>Có thay đổi chưa lưu</span>}<button className="workspace-button workspace-button-quiet" type="button" disabled={!dirty || mutation.isPending} onClick={() => setDraft(saved)}>Hoàn tác</button><button className="workspace-button" type="button" disabled={!dirty || mutation.isPending} onClick={save}>{mutation.isPending ? "Đang lưu…" : "Lưu lựa chọn"}</button></div>
  </section>;
}

export default function ChildPreferencesLive({ childId }) {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ["parent-child-preferences", user.id, childId],
    queryFn: ({ signal }) => childPreferencesService.get({ childId, signal }),
    // A reconnect must not remount either draft. Save always reads the latest list.
    refetchOnReconnect: false,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });

  if (query.isPending) return <section className="parent-pending-panel" role="status">Đang tải chủ đề và truyện đề xuất…</section>;
  if (query.isError) return <section className="parent-pending-panel"><h2>Chủ đề và truyện đề xuất</h2><p role="alert">Không tải được lựa chọn của bé: {query.error.message}</p><button className="workspace-button workspace-button-quiet" type="button" onClick={() => query.refetch()}>Thử lại</button></section>;

  const data = query.data;
  return <div className="child-preferences-sections">
    <ChoicePanel key={`themes:${user.id}:${childId}`} title="Chủ đề bé được xem" options={data.themes} selectedIds={data.allowedThemeIds} getLabel={(item) => item.nameVi || item.nameEn || item.name || "Chủ đề"} onSave={(changes) => childPreferencesService.saveAllowedThemes({ childId, ...changes })} />
    <ChoicePanel key={`stories:${user.id}:${childId}`} title="Truyện đề xuất cho bé" options={data.stories} selectedIds={data.recommendedStoryIds} getLabel={(item) => item.title || "Truyện chưa có tên"} onSave={(changes) => childPreferencesService.saveRecommendedStories({ childId, ...changes })} />
  </div>;
}
