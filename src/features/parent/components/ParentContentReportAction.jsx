import { useState } from "react";
import { Flag, X } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../auth/useAuth";
import { moduleApiModes } from "../../../lib/api/featureApi";
import { parentContentReportService } from "../services/parentContentReportService";
import "../parent-content-reports.css";

const REPORT_REASON_MAX = 1000;
const EMPTY_SELECTION = {
  character: { enabled: false, id: "" },
  content: { enabled: false, id: "" },
  story: { enabled: false, id: "" },
};

export default function ParentContentReportAction({ story }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [submittedTarget, setSubmittedTarget] = useState("");
  const [selectedTargets, setSelectedTargets] = useState(EMPTY_SELECTION);
  const targetSections = [
    {
      key: "character",
      type: 0,
      label: "Nhân vật",
      placeholder: "Chọn nhân vật",
      options: (story?.roles || []).map((role) => ({ id: role.id, label: role.name || "Nhân vật" })),
    },
    {
      key: "content",
      type: 2,
      label: "Trang truyện",
      placeholder: "Chọn trang",
      options: (story?.pages || []).map((page) => ({ id: page.id, label: `Trang ${page.pageNumber}` })),
    },
    {
      key: "story",
      type: 1,
      label: "Truyện",
      placeholder: "Chọn truyện",
      options: story?.id ? [{ id: story.id, label: story.title || "Truyện đang xem" }] : [],
    },
  ];
  const mutation = useMutation({
    mutationFn: async ({ targetType, targetId, label, text }) => {
      await parentContentReportService.create({ targetType, targetId, reason: text });
      return label;
    },
    onSuccess: async (label) => {
      setSubmittedTarget(label);
      setSent(true);
      setError("");
      await queryClient.invalidateQueries({ queryKey: ["parent-content-reports", user?.id] });
    },
    onError: (requestError) => setError(requestError.message || "Không thể gửi báo cáo."),
  });
  const unknownOutcome = mutation.isError && (!mutation.error?.status || mutation.error.status >= 500);

  if (!story?.id || moduleApiModes.parentCatalog !== "real") return null;

  function submit(event) {
    event.preventDefault();
    if (unknownOutcome) return;
    const trimmed = reason.trim();
    if (!trimmed) {
      setError("Vui lòng nhập lý do báo cáo.");
      return;
    }
    if (trimmed.length > REPORT_REASON_MAX) {
      setError(`Lý do không được dài quá ${REPORT_REASON_MAX} ký tự.`);
      return;
    }

    const selectedSection = targetSections.find((section) => selectedTargets[section.key].enabled);
    if (!selectedSection) {
      setError("Vui lòng chọn một phần cần báo cáo.");
      return;
    }
    const targetId = selectedTargets[selectedSection.key].id;
    const option = selectedSection.options.find((item) => item.id === targetId);
    if (!option) {
      setError(`Vui lòng chọn ${selectedSection.label.toLowerCase()} cần báo cáo.`);
      return;
    }

    setError("");
    mutation.mutate({ targetType: selectedSection.type, targetId, label: option.label, text: trimmed });
  }

  function updateTargetSelection(sectionKey, checked) {
    setSelectedTargets((current) => Object.fromEntries(
      targetSections.map((section) => [
        section.key,
        section.key === sectionKey
          ? { enabled: checked, id: checked ? current[section.key].id : "" }
          : { enabled: false, id: "" },
      ]),
    ));
    setError("");
  }

  return (
    <>
      <button className="workspace-button workspace-button-quiet parent-report-trigger" type="button" disabled={moduleApiModes.parentContentReports !== "real"} title={moduleApiModes.parentContentReports !== "real" ? "Báo cáo nội dung chưa được bật cho môi trường này." : undefined} onClick={() => { if (sent) { setSent(false); setSubmittedTarget(""); setSelectedTargets(EMPTY_SELECTION); setReason(""); mutation.reset(); } setOpen(true); setError(""); }}>
        <Flag size={17} aria-hidden="true" /> Báo cáo nội dung
      </button>
      {open && (
        <div className="parent-report-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !mutation.isPending) setOpen(false); }}>
          <section className="parent-report-dialog" role="dialog" aria-modal="true" aria-labelledby="parent-report-title">
            <button className="parent-report-close" type="button" aria-label="Đóng" disabled={mutation.isPending} onClick={() => setOpen(false)}><X size={20} /></button>
            {sent ? (
              <div className="parent-report-result">
                <p className="workspace-eyebrow">ĐÃ TIẾP NHẬN</p>
                <h2 id="parent-report-title">Cảm ơn bạn đã báo cáo</h2>
                <p>Đã gửi báo cáo về {submittedTarget}.</p>
                <div className="parent-report-result-actions">
                  <Link className="workspace-button" to="/parent/content-reports">Xem báo cáo</Link>
                  <button className="workspace-button workspace-button-quiet" type="button" onClick={() => setOpen(false)}>Đóng</button>
                </div>
              </div>
            ) : (
              <form onSubmit={submit}>
                <p className="workspace-eyebrow">BÁO CÁO NỘI DUNG</p>
                <h2 id="parent-report-title">Báo cáo nội dung</h2>
                <p className="parent-report-target">{story.title || "Truyện đang xem"} · Mỗi lần chọn một phần cần báo cáo.</p>
                <fieldset className="parent-report-targets" disabled={mutation.isPending || unknownOutcome}>
                  <legend>Bạn muốn báo cáo phần nào?</legend>
                  {targetSections.map((section) => {
                    const selection = selectedTargets[section.key];
                    return (
                      <div className="parent-report-target-option" key={section.key}>
                        <label className="parent-report-target-check">
                          <input
                            type="checkbox"
                            checked={selection.enabled}
                            disabled={!section.options.length}
                            onChange={(event) => updateTargetSelection(section.key, event.target.checked)}
                          />
                          <span>{section.label}</span>
                        </label>
                        {selection.enabled && (
                          <div className="parent-report-target-select-wrap">
                            <label className="sr-only" htmlFor={`parent-report-target-${section.key}`}>{section.label} cần báo cáo</label>
                            <select
                              id={`parent-report-target-${section.key}`}
                              value={selection.id}
                              onChange={(event) => {
                                setSelectedTargets((current) => ({ ...current, [section.key]: { ...current[section.key], id: event.target.value } }));
                                setError("");
                              }}
                            >
                              <option value="">{section.placeholder}</option>
                              {section.options.map((option) => <option value={option.id} key={option.id}>{option.label}</option>)}
                            </select>
                          </div>
                        )}
                        {!section.options.length && <small className="parent-report-target-unavailable">Không có mục nào để chọn.</small>}
                      </div>
                    );
                  })}
                </fieldset>
                <label htmlFor="parent-report-reason">Vì sao nội dung này không phù hợp?</label>
                <textarea
                  id="parent-report-reason"
                  autoFocus
                  rows={5}
                  maxLength={REPORT_REASON_MAX}
                  value={reason}
                  onChange={(event) => { setReason(event.target.value); setError(""); }}
                  placeholder="Mô tả nội dung bạn muốn quản trị viên xem xét..."
                  aria-invalid={Boolean(error && !reason.trim())}
                  aria-describedby={error ? "parent-report-error" : "parent-report-count"}
                />
                {error && <p className="parent-report-error" id="parent-report-error" role="alert">{error}{unknownOutcome ? <> Kết quả gửi chưa xác định; hãy <Link to="/parent/content-reports">đối chiếu báo cáo của tôi</Link> trước khi gửi lại.</> : mutation.error?.status === 409 ? <> <Link to="/parent/content-reports">Xem báo cáo đang xử lý</Link>.</> : ""}</p>}
                <small id="parent-report-count">{reason.trim().length}/{REPORT_REASON_MAX} ký tự</small>
                <div className="parent-report-dialog-actions">
                  <button className="workspace-button workspace-button-quiet" type="button" disabled={mutation.isPending} onClick={() => setOpen(false)}>Hủy</button>
                  <button className="workspace-button" type="submit" disabled={mutation.isPending || unknownOutcome || moduleApiModes.parentContentReports !== "real"}>
                    {mutation.isPending ? "Đang gửi…" : "Gửi báo cáo"}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </>
  );
}
