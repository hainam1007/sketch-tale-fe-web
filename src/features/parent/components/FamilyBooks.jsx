import { Link } from "react-router-dom";
import { useState } from "react";
import { BookOpen } from "@phosphor-icons/react";
import { LoadingState } from "../../../components/feedback/States";
import "./family-books.css";

const statusLabels = { Draft: "Bản nháp", Active: "Đã xuất bản", Pending: "Đang chờ", Archived: "Đã lưu trữ" };
const normalize = text => text.trim().toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d");

function FamilyCover({ url }) {
  const [failed, setFailed] = useState(false);
  return url && !failed
    ? <img src={url} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
    : <span className="family-cover"><BookOpen size={32} aria-hidden="true" /></span>;
}

export default function FamilyBooks({ query, publishedOnly = false }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  if (query.isPending) return <LoadingState label="Đang tải truyện gia đình…" />;
  if (query.isError) return <div role="alert">
    <p>Chưa tải được truyện gia đình.</p>
    <button type="button" className="workspace-button workspace-button-quiet" disabled={query.isFetching} onClick={() => query.refetch()}>
      {publishedOnly ? "Tải lại truyện gia đình" : "Thử lại"}
    </button>
  </div>;
  const books = query.data;
  const term = normalize(search);
  const visible = books.filter(book => (!status || book.status === status) && normalize(book.title).includes(term));
  return <section className="family-books" aria-label={publishedOnly ? "Truyện gia đình đã xuất bản" : "Truyện gia đình"}>
    {!publishedOnly && books.length > 0 && <div className="family-book-filters">
      <label>Tên truyện gia đình
        <input type="search" placeholder="Tìm theo tên truyện…" value={search} onChange={event => setSearch(event.target.value)} />
      </label>
      <label>Trạng thái truyện
        <select value={status} onChange={event => setStatus(event.target.value)}>
          <option value="">Tất cả trạng thái</option>
          {Object.entries(statusLabels).map(([key, label]) =>
            <option key={key} value={key}>{label} ({books.filter(book => book.status === key).length})</option>)}
        </select>
      </label>
    </div>}
    <p role="status">{!books.length
      ? publishedOnly ? "Chưa có truyện gia đình nào được xuất bản." : "Chưa có truyện gia đình nào trong thư viện."
      : !visible.length ? "Không tìm thấy truyện phù hợp." : publishedOnly
        ? visible.length + " truyện bé có thể đọc cùng gia đình." : visible.length + " truyện"}</p>
    <div className="family-book-grid">
      {visible.map(book => <article key={book.id}>
        <FamilyCover key={book.coverImageUrl} url={book.coverImageUrl} />
        <div>
          {!publishedOnly && <span className="family-book-state" data-status={book.status}>{statusLabels[book.status]}</span>}
          <strong>{book.title}</strong>
          {!publishedOnly && <Link to={"/parent/custom-stories/" + encodeURIComponent(book.id) + "/preview"} aria-label={"Đọc thử " + book.title}>Đọc thử</Link>}
          {!publishedOnly && book.status === "Draft" && <Link to={"/parent/custom-stories/" + encodeURIComponent(book.id) + "/edit"} aria-label={"Chỉnh sửa " + book.title}>Chỉnh sửa</Link>}
          {!publishedOnly && ["Active","Draft"].includes(book.status) &&
            <Link to={"/parent/custom-stories/" + encodeURIComponent(book.id) + "/release" + (book.status === "Active" ? "?action=unpublish" : "")}>
              {book.status === "Active" ? "Gỡ xuất bản" : "Rà soát xuất bản"}
            </Link>}
          <small>{book.pages} trang{book.age && " · " + book.age}</small>
        </div>
      </article>)}
    </div>
  </section>;
}
