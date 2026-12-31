import { Backpack, BookOpenText, Sparkle, UserCircle } from "@phosphor-icons/react";
import { Link, useNavigate } from "react-router-dom";
import { memo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { authService } from "../../auth/authService";
import { useAuth } from "../../auth/useAuth";
import { moduleApiModes } from "../../../lib/api/featureApi";
import "../parent.css";

import { getAgeGroup } from "../services/childAgeGroup";

const emptyCredentials = { username: "", password: "", nickName: "", birthYear: "", gender: "" };

const BirthYears = memo(function BirthYears({ currentYear }) {
  return Array.from({ length: currentYear }, (_, index) => {
    const year = currentYear - index;
    return <option key={year} value={year}>{year}</option>;
  });
});

export default function NewChildPage() {
  const currentYear = new Date().getFullYear();
  const { user, refreshUser } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [credentials, setCredentials] = useState(emptyCredentials);
  const [attempted, setAttempted] = useState(false);
  const invalidUsername = attempted && !credentials.username.trim();
  const invalidName = attempted && !credentials.nickName.trim();
  const accountMutation = useMutation({
    mutationFn: authService.registerChildAccount,
    retry: false,
    onSuccess: (_response, submitted) => {
      setCredentials((current) => ({ ...current, password: "" }));
      void refreshUser().catch(() => {});
      if (moduleApiModes.parentProfile === "real") {
        void queryClient.invalidateQueries({ queryKey: ["parent-live-profiles-v2", user.id] });
      }
      navigate("/parent", { replace: true, state: { childCreated: submitted.nickName.trim() } });
    },
  });
  const accountError = accountMutation.error;
  const isChildQuotaExceeded = accountError?.code === "CHILD_QUOTA_EXCEEDED";

  function submit(event) {
    event.preventDefault();
    if (accountMutation.isPending) return;
    setAttempted(true);
    if (!credentials.username.trim() || !credentials.nickName.trim()) {
      event.currentTarget.elements.namedItem(!credentials.username.trim() ? "child-account-username" : "child-account-nickname")?.focus();
      return;
    }
    const ageGroup = getAgeGroup(credentials.birthYear, currentYear);
    if (!ageGroup) {
      return;
    }
    accountMutation.mutate({
      username: credentials.username,
      password: credentials.password,
      nickName: credentials.nickName,
      ageGroup,
      gender: credentials.gender === "" ? null : credentials.gender === "true",
    });
  }

  return (
    <div className="parent-page">
      <div className="workspace-page-heading">
        <div>
          <p className="workspace-eyebrow">PHỤ HUYNH / HỒ SƠ BÉ</p>
          <h1>Tạo tài khoản cho bé</h1>
        </div>
      </div>

        <div className="parent-account-create-stage">
          <div className="parent-account-create-decor parent-account-create-decor--left" aria-hidden="true">
            <BookOpenText size={54} weight="duotone" />
            <Sparkle className="parent-account-sparkle" size={20} weight="fill" />
          </div>
          <div className="parent-account-create-decor parent-account-create-decor--right" aria-hidden="true">
            <Backpack size={58} weight="duotone" />
            <Sparkle className="parent-account-sparkle" size={18} weight="fill" />
          </div>
          <section className="parent-account-create-card" aria-labelledby="child-account-title">
          <div className="parent-form-section-heading">
            <span className="parent-form-icon"><UserCircle size={20} aria-hidden="true" /></span>
            <div>
              <h2 id="child-account-title">Thông tin đăng nhập</h2>
            </div>
          </div>
          <form className="parent-form" onSubmit={submit}>
            <div className="parent-form-grid">
              <div className="parent-form-main">
                <div className="parent-field">
                  <label htmlFor="child-account-username">Tên đăng nhập <span>*</span></label>
                  <input id="child-account-username" autoComplete="username" required aria-invalid={invalidUsername} aria-describedby={invalidUsername ? "username-error" : undefined} value={credentials.username} onChange={(event) => setCredentials((current) => ({ ...current, username: event.target.value }))} />
                  {invalidUsername && <p id="username-error" role="alert" className="parent-field-error">Nhập tên đăng nhập có ký tự khác khoảng trắng.</p>}
                </div>
                <div className="parent-field">
                  <label htmlFor="child-account-password">Mật khẩu <span>*</span></label>
                  <input id="child-account-password" type="password" autoComplete="new-password" required value={credentials.password} onChange={(event) => setCredentials((current) => ({ ...current, password: event.target.value }))} />
                </div>
                <div className="parent-field">
                  <label htmlFor="child-account-nickname">Tên hiển thị <span>*</span></label>
                  <input id="child-account-nickname" maxLength={60} required aria-invalid={invalidName} aria-describedby={invalidName ? "nickname-error" : undefined} value={credentials.nickName} onChange={(event) => setCredentials((current) => ({ ...current, nickName: event.target.value }))} />
                  {invalidName && <p id="nickname-error" role="alert" className="parent-field-error">Nhập tên hiển thị của bé.</p>}
                </div>
                <div className="parent-field">
                  <label htmlFor="child-account-birth-year">Năm sinh <span>*</span></label>
                  <select
                    id="child-account-birth-year"
                    required
                    value={credentials.birthYear}
                    onChange={(event) => setCredentials((current) => ({ ...current, birthYear: event.target.value }))}
                  >
                    <option value="" disabled>Chọn năm sinh</option>
                    <BirthYears currentYear={currentYear} />
                  </select>
                </div>
                <div className="parent-field">
                  <label htmlFor="child-account-gender">Giới tính</label>
                  <select
                    id="child-account-gender"
                    value={credentials.gender}
                    onPointerDown={(event) => {
                      if (credentials.gender !== '') {
                        event.preventDefault();
                        event.currentTarget.focus();
                        setCredentials((current) => ({ ...current, gender: '' }));
                      }
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Backspace' || event.key === 'Delete') {
                        event.preventDefault();
                        setCredentials((current) => ({ ...current, gender: '' }));
                      }
                    }}
                    onChange={(event) => setCredentials((current) => ({ ...current, gender: event.target.value }))}
                  >
                    <option value="" hidden disabled />
                    <option value="true">Nam</option>
                    <option value="false">Nữ</option>
                  </select>
                </div>
              </div>
              <aside className="parent-form-aside">
                <div className="parent-form-note">
                  <span>Gợi ý cho phụ huynh</span>
                  <p>Chọn tên đăng nhập bé dễ nhớ và giữ mật khẩu để hỗ trợ bé khi cần.</p>
                </div>
              </aside>
            </div>
            {accountMutation.isError && <div className="parent-form-alert" role="alert">
              <strong>{isChildQuotaExceeded ? "Đã đạt giới hạn hồ sơ bé" : "Chưa thể tạo tài khoản"}</strong>
              <p>{accountError?.message || "Kiểm tra lại thông tin và thử lại."}</p>
              {isChildQuotaExceeded && <Link className="workspace-button parent-quota-upgrade-link" to="/parent/plan">Nâng cấp gói và thanh toán</Link>}
            </div>}
            <div className="parent-form-actions">
              <Link className="workspace-button workspace-button-quiet" to="/parent/children">Hủy</Link>
              <button className="workspace-button" type="submit" disabled={accountMutation.isPending}>{accountMutation.isPending ? "Đang tạo tài khoản…" : "Tạo tài khoản bé"}</button>
            </div>
          </form>
          </section>
        </div>
    </div>
  );
}
