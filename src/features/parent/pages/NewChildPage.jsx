import { Backpack, BookOpenText, CheckCircle, Plus, Sparkle, UserCircle } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { authService } from "../../auth/authService";
import { useAuth } from "../../auth/useAuth";
import { parentProfileService } from "../services/parentProfileService";
import { moduleApiModes } from "../../../lib/api/featureApi";
import "../parent.css";

const emptyCredentials = { username: "", password: "", nickName: "", birthYear: "", gender: "" };

function getAgeGroup(birthYear, currentYear = new Date().getFullYear()) {
  const year = Number(birthYear);
  if (!Number.isInteger(year)) return "";

  const age = currentYear - year;
  if (age <= 7) return "Ag6to7";
  if (age <= 10) return "Age8to10";
  return "Age11to12";
}

export default function NewChildPage() {
  const currentYear = new Date().getFullYear();
  const birthYearOptions = Array.from({ length: currentYear }, (_, index) => currentYear - index);
  const { user, refreshUser } = useAuth();
  const queryClient = useQueryClient();
  const [syncWarning, setSyncWarning] = useState("");
  const [isSyncing, setIsSyncing] = useState(false);
  async function syncFamily() {
    setIsSyncing(true);
    setSyncWarning("");
    const results = await Promise.allSettled([
      refreshUser(),
      ...(moduleApiModes.parentProfile === "real"
        ? [queryClient.invalidateQueries({ queryKey: ["parent-live-profiles-v2", user.id], refetchType: "none" }).then(() => queryClient.fetchQuery({
          queryKey: ["parent-live-profiles-v2", user.id],
          queryFn: ({ signal }) => parentProfileService.list({ user, signal }),
          retry: false,
          staleTime: 0,
        }))]
        : []),
    ]);
    if (results.some((result) => result.status === "rejected")) {
      setSyncWarning("Tài khoản bé đã được tạo. Chưa cập nhật được hồ sơ gia đình hoặc hạn mức; hãy tải lại dữ liệu, không cần tạo lại tài khoản.");
    }
    setIsSyncing(false);
  }
  const [credentials, setCredentials] = useState(emptyCredentials);
  const [createdAccount, setCreatedAccount] = useState(null);
  const accountMutation = useMutation({
    mutationFn: authService.registerChildAccount,
    retry: false,
    onSuccess: async (response, submitted) => {
      const childProfileId = response?.childProfileId ?? response?.ChildProfileId ?? null;
      setCreatedAccount({
        displayName: submitted.nickName.trim(),
        username: submitted.username.trim(),
        childProfileId: typeof childProfileId === "string" ? childProfileId : null,
      });
      setCredentials((current) => ({ ...current, password: "" }));
      await syncFamily();
    },
  });
  const accountError = accountMutation.error;
  const isChildQuotaExceeded = accountError?.code === "CHILD_QUOTA_EXCEEDED"
    || /đạt giới hạn tối đa hồ sơ trẻ em của gói hiện tại/i.test(accountError?.message || "");

  function submit(event) {
    event.preventDefault();
    if (createdAccount || accountMutation.isPending) return;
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

  function startAnotherAccount() {
    setCreatedAccount(null);
    setCredentials(emptyCredentials);
    accountMutation.reset();
    setSyncWarning("");
  }

  return (
    <div className="parent-page">
      <div className="workspace-page-heading">
        <div>
          <p className="workspace-eyebrow">PHỤ HUYNH / HỒ SƠ BÉ</p>
          <h1>Tạo tài khoản cho bé</h1>
        </div>
      </div>

      {createdAccount ? (
        <section className="parent-account-success" role="status" aria-labelledby="child-account-success-title">
          <div className="parent-account-success-heading">
            <CheckCircle size={23} weight="fill" aria-hidden="true" />
            <div>
              <h2 id="child-account-success-title">Tài khoản của {createdAccount.displayName} đã sẵn sàng</h2>
              <p>Bé có thể đăng nhập bằng tên tài khoản bên dưới.</p>
            </div>
          </div>
          <div className="parent-account-username"><span>Tên đăng nhập</span><strong>{createdAccount.username}</strong></div>
          <div className="parent-form-actions">
            {createdAccount.childProfileId && moduleApiModes.parentProfile === "real" && <Link className="workspace-button" to={`/parent/children/${encodeURIComponent(createdAccount.childProfileId)}`}>Mở hồ sơ bé</Link>}
            <Link className="workspace-button workspace-button-quiet" to="/parent">Về tổng quan</Link>
            <button className="workspace-button" type="button" disabled={isSyncing} onClick={startAnotherAccount}><Plus size={17} aria-hidden="true" /> Thêm tài khoản bé khác</button>
          </div>
          {isSyncing && <p role="status">Đang cập nhật hồ sơ gia đình và hạn mức…</p>}
          {syncWarning && <div role="status"><p>{syncWarning}</p><button className="workspace-button" type="button" disabled={isSyncing} onClick={syncFamily}>Tải lại dữ liệu gia đình</button></div>}
          {!createdAccount.childProfileId && <p>Tài khoản đã được tạo. Mở danh sách hồ sơ để tìm bé vừa thêm.</p>}
        </section>
      ) : (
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
                  <input id="child-account-username" autoComplete="username" required value={credentials.username} onChange={(event) => setCredentials((current) => ({ ...current, username: event.target.value }))} />
                </div>
                <div className="parent-field">
                  <label htmlFor="child-account-password">Mật khẩu <span>*</span></label>
                  <input id="child-account-password" type="password" autoComplete="new-password" required value={credentials.password} onChange={(event) => setCredentials((current) => ({ ...current, password: event.target.value }))} />
                </div>
                <div className="parent-field">
                  <label htmlFor="child-account-nickname">Tên hiển thị <span>*</span></label>
                  <input id="child-account-nickname" maxLength={60} required value={credentials.nickName} onChange={(event) => setCredentials((current) => ({ ...current, nickName: event.target.value }))} />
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
                    {birthYearOptions.map((year) => <option key={year} value={year}>{year}</option>)}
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
              <strong>Chưa thể tạo tài khoản</strong>
              <p>{accountError?.message || "Kiểm tra lại thông tin và thử lại."}</p>
              {isChildQuotaExceeded && <Link className="workspace-button parent-quota-upgrade-link" to="/parent/plan">Chọn gói và đăng ký</Link>}
            </div>}
            <div className="parent-form-actions">
              <Link className="workspace-button workspace-button-quiet" to="/parent/children">Hủy</Link>
              <button className="workspace-button" type="submit" disabled={accountMutation.isPending}>{accountMutation.isPending ? "Đang tạo tài khoản…" : "Tạo tài khoản bé"}</button>
            </div>
          </form>
          </section>
        </div>
      )}
    </div>
  );
}
