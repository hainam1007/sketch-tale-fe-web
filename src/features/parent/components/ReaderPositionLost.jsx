export default function ReaderPositionLost({ onRestart }) {
  return (
    <section className="workspace-state workspace-state-error">
      <p role="alert">Truyện đã thay đổi. Trang hoặc nhánh đang đọc không còn khả dụng.</p>
      <button type="button" className="workspace-button" onClick={onRestart}>
        Đọc lại từ đầu
      </button>
    </section>
  );
}
