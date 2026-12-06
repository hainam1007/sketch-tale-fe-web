import { ArrowLeft, ShieldWarning } from "@phosphor-icons/react";
import { Link } from "react-router-dom";

export default function ForbiddenPage() {
  return <div className="container not-found"><ShieldWarning size={54} aria-hidden="true" /><p className="eyebrow">KHÔNG THỂ TRUY CẬP</p><h1>Tài khoản của bạn chưa có quyền xem trang này.</h1><p>Vui lòng kiểm tra tài khoản đang đăng nhập hoặc quay về trang chủ.</p><Link className="button" to="/"><ArrowLeft size={18} aria-hidden="true" /> Về trang chủ</Link></div>;
}
