import { ArrowLeft, ArrowRight } from "@phosphor-icons/react";
import ReaderActivityAudio from "./ReaderActivityAudio";
import "./reader-navigation.css";

export default function ReaderNavigation({ navigation, turn = action => action }) {
  const { page, index, total, legacy, ending, choices, canBack, back, go, restart, trapped } = navigation;
  const previous = <button className="workspace-button workspace-button-quiet" type="button" disabled={!canBack} onClick={turn(back)}><ArrowLeft size={18} aria-hidden="true" /> Trang trước</button>;
  if (legacy) return <nav className="catalog-pagination parent-reader-pagination" aria-label="Điều hướng trang truyện">
    {previous}
    <span aria-live="polite">{index + 1} / {total}</span>
    <button className="workspace-button" type="button" disabled={ending} onClick={turn(() => go())}>Trang tiếp theo <ArrowRight size={18} aria-hidden="true" /></button>
  </nav>;
  return <nav className="reader-branches" aria-label="Điều hướng trang truyện">
    <div className="reader-branch-header">
      {previous}
      <strong aria-live="polite">{ending ? "Hết truyện" : page.choicePromptText || "Bạn chọn hướng nào?"}</strong>
      <button type="button" className="workspace-button workspace-button-quiet" onClick={turn(restart)}>Đọc lại từ đầu</button>
    </div>
    {!ending && page.choicePromptAudioUrl && <ReaderActivityAudio
      key={page.choicePromptAudioUrl}
      src={page.choicePromptAudioUrl}
      label="Nghe lời dẫn"
      errorMessage="Không phát được lời dẫn."
      retryLabel="Thử phát lại lời dẫn"
    />}
    {trapped && <p role="status">Từ trang này chưa có đường tới kết thúc.</p>}
    {!ending && !choices.length && <p role="status">Chưa có lựa chọn để đi tiếp.</p>}
    {!!choices.length && <div className="reader-branch-options">{choices.map(({ target, text, icon, audio, needs, reason }, i) =>
      <div key={i}>
        <button type="button" disabled={!!reason} onClick={turn(() => go(target))}>
          {icon && <img src={icon} alt="" />}
          <span>{text}{needs && <small>Cần biết {needs}</small>}{reason && <small>{reason}</small>}</span>
        </button>
        {audio && <ReaderActivityAudio
          key={JSON.stringify([target, text, audio])}
          src={audio}
          label={"Nghe lựa chọn " + text}
          errorMessage={"Không phát được âm thanh cho lựa chọn “" + text + "”."}
          retryLabel={"Thử phát lại lựa chọn " + text}
        />}
      </div>)}</div>}
  </nav>;
}
