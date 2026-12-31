import { Check, Coins, Eye, Funnel, LockKey, LockKeyOpen, MagnifyingGlass, Plus, UserCircle, WarningCircle, X } from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../auth/useAuth";
import { adminService } from "../services/adminService";
import { createSessionGuard } from "../../../lib/api/sessionGuard";
import { queryKeys } from "../../../lib/api/queryKeys";
import { ErrorState, LoadingState } from "../../../components/feedback/States";
import StatusBadge from "../../../components/ui/StatusBadge";
import AdminRefreshButton from "../components/AdminRefreshButton";
import { ADMIN_PAGE_SIZE, adminRoleLabels, normalizeAdminListResponse, normalizePage } from "../models";

export default function AdminUsersPage() {
  const { user } = useAuth();
  return <UserManagement key={user.id} user={user} />;
}

function UserManagement({ user }) {
  const queryClient = useQueryClient();
  const [checkSession] = useState(() => createSessionGuard());
  const [searchParams, setSearchParams] = useSearchParams();
  const [createOpen, setCreateOpen] = useState(false);
  const [createDraft, setCreateDraft] = useState({ username: "", password: "", email: "", role: "parent" });
  const [pendingStatus, setPendingStatus] = useState(null);
  const [statusReason, setStatusReason] = useState("");

  const filters = useMemo(() => ({
    search: searchParams.get("search") || "",
    plan: searchParams.get("plan") || "all",
    role: searchParams.get("role") || "all",
    page: normalizePage(searchParams.get("page")),
    pageSize: ADMIN_PAGE_SIZE,
    sort: "name_asc",
  }), [searchParams]);

  const usersQuery = useQuery({
    queryKey: queryKeys.adminUsers(user.id, filters),
    queryFn: ({ signal }) => adminService.listUsers({ ...filters, signal }),
    select: normalizeAdminListResponse,
    placeholderData: (previous) => previous,
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async ({ userId, isLocked, reason }) => {
      checkSession();
      const result = await adminService.toggleUserStatus({ userId, isLocked, reason });
      checkSession();
      return result;
    },
    onSuccess: async (_data, variables) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.adminUser(user.id, variables.userId) });
      setPendingStatus(null);
      setStatusReason("");
      await queryClient.invalidateQueries({ queryKey: ["admin-users", user.id] });
      await queryClient.invalidateQueries({ queryKey: queryKeys.adminOverview(user.id) });
      await queryClient.invalidateQueries({ queryKey: ["admin-audit", user.id] });
    },
  });

  const createUserMutation = useMutation({
    mutationFn: async (payload) => {
      checkSession();
      const result = await adminService.createUser({ payload });
      checkSession();
      return result;
    },
    onSuccess: async () => {
      setCreateDraft({ username: "", password: "", email: "", role: "parent" });
      setCreateOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["admin-users", user.id] });
      await queryClient.invalidateQueries({ queryKey: queryKeys.adminOverview(user.id) });
      await queryClient.invalidateQueries({ queryKey: ["admin-audit", user.id] });
    },
  });

  function updateFilter(name, value) {
    const next = new URLSearchParams(searchParams);
    if (value && value !== "all") next.set(name, value);
    else next.delete(name);
    if (name !== "page") next.delete("page");
    setSearchParams(next);
  }

  function clearFilters() {
    setSearchParams({});
  }

  function handleToggleStatus(item) {
    setStatusReason("");
    toggleStatusMutation.reset();
    setPendingStatus({ userId: item.userId, isLocked: item.status !== "locked", name: item.name });
  }

  function confirmStatusChange() {
    if (!pendingStatus || toggleStatusMutation.isPending) return;
    toggleStatusMutation.mutate({ ...pendingStatus, reason: statusReason.trim() });
  }

  function submitCreateUser(event) {
    event.preventDefault();
    const username = createDraft.username.trim();
    const password = createDraft.password;
    if (createUserMutation.isPending || !username || password.length < 6 || !createDraft.role || createDraft.role === "child") return;
    const payload = { username, password, role: createDraft.role };
    if (createDraft.email.trim()) payload.email = createDraft.email.trim();
    createUserMutation.mutate(payload);
  }

  const data = usersQuery.data || { items: [], total: 0, page: 1, pageSize: ADMIN_PAGE_SIZE, totalPages: 1 };

  return (
    <>
    <div className="workspace-dashboard admin-users-page">
      <div className="workspace-page-heading">
        <div>
          <h1>Tài khoản Người dùng</h1>
        </div>
        <div className="admin-page-heading-actions">
        <AdminRefreshButton onClick={() => usersQuery.refetch()} isRefreshing={usersQuery.isFetching} />
        <button className="workspace-button" type="button" onClick={() => { setCreateOpen((value) => !value); createUserMutation.reset(); }}>
          {createOpen ? <X size={17} aria-hidden="true" /> : <Plus size={17} aria-hidden="true" />}
          {createOpen ? "Đóng" : "Tạo tài khoản"}
        </button>
        </div>
      </div>

      {createOpen && <section className="admin-filter-panel" aria-labelledby="admin-create-user-title">
        <div className="admin-filter-title"><Plus size={17} aria-hidden="true" /><strong id="admin-create-user-title">Tạo tài khoản</strong></div>
        <form className="admin-filter-fields" onSubmit={submitCreateUser}>
          <label><span>Tên đăng nhập *</span><input autoComplete="off" required minLength={1} value={createDraft.username} onChange={(event) => setCreateDraft((current) => ({ ...current, username: event.target.value }))} /></label>
          <label><span>Mật khẩu *</span><input type="password" autoComplete="new-password" required minLength={6} value={createDraft.password} onChange={(event) => setCreateDraft((current) => ({ ...current, password: event.target.value }))} /></label>
          <label><span>Email</span><input type="email" autoComplete="off" value={createDraft.email} onChange={(event) => setCreateDraft((current) => ({ ...current, email: event.target.value }))} /></label>
          <label><span>Vai trò *</span><select value={createDraft.role} onChange={(event) => setCreateDraft((current) => ({ ...current, role: event.target.value }))}><option value="parent">Phụ huynh</option><option value="child" disabled>Trẻ em — chờ liên kết Parent</option><option value="content_manager">Content Manager</option><option value="admin">Quản trị viên</option></select></label>
          <button className="workspace-button" type="submit" disabled={createUserMutation.isPending || !createDraft.username.trim() || createDraft.password.length < 6}>{createUserMutation.isPending ? "Đang tạo…" : <><Check size={16} aria-hidden="true" /> Tạo tài khoản</>}</button>
        </form>
        {createUserMutation.isError && <p className="admin-mutation-error" role="alert"><WarningCircle size={16} aria-hidden="true" /> {createUserMutation.error.message}</p>}
        {createUserMutation.isSuccess && <p className="workspace-inline-success" role="status">Đã tạo tài khoản.</p>}
      </section>}

      <section className="admin-filter-panel admin-users-filter-panel">
        <div className="admin-filter-title">
          <Funnel size={18} aria-hidden="true" />
          <strong>Bộ lọc hồ sơ</strong>
          {(filters.search || filters.role !== "all" || filters.plan !== "all") && (
            <button className="workspace-button workspace-button-quiet admin-clear-filter" type="button" onClick={clearFilters}>
              <X size={16} aria-hidden="true" /> Xóa lọc
            </button>
          )}
        </div>
        <div className="admin-users-filter-search">
          <label className="admin-search">
            <span className="sr-only">Tìm theo tên hoặc email</span>
            <MagnifyingGlass size={18} aria-hidden="true" />
            <input
              value={filters.search}
              onChange={(event) => updateFilter("search", event.target.value)}
              placeholder="Tìm kiếm theo tên người dùng hoặc email"
            />
          </label>
        </div>
        <div className="admin-users-filter-row">
          <label>
            <span className="sr-only">Lọc theo vai trò</span>
            <select value={filters.role} onChange={(event) => updateFilter("role", event.target.value)}>
              <option value="all">Tất cả vai trò</option>
              {Object.entries(adminRoleLabels).map(([role, label]) => <option value={role} key={role}>{label}</option>)}
            </select>
          </label>
          <label>
            <span className="sr-only">Lọc theo gói đăng ký</span>
            <select value={filters.plan} onChange={(event) => updateFilter("plan", event.target.value)}>
              <option value="all">Tất cả gói đăng ký</option>
              <option value="free">Gói Free</option>
              <option value="plus">Gói Plus</option>
              <option value="pro">Gói Pro</option>
            </select>
          </label>
        </div>
      </section>

      {usersQuery.isLoading ? (
        <LoadingState label="Đang tải danh sách người dùng" />
      ) : usersQuery.isError && !usersQuery.data ? (
        <ErrorState message={usersQuery.error.message} onRetry={() => usersQuery.refetch()} />
      ) : (
        <>
          <UserTable
            data={data}
            returnTo={`/admin/users?${searchParams.toString()}`}
            onPageChange={(page) => updateFilter("page", String(page))}
            onToggleStatus={handleToggleStatus}
            actorId={user.id}
            isToggling={toggleStatusMutation.isPending || usersQuery.isFetching || usersQuery.isError}
          />
          {data.warnings?.map((warning) => <p className="admin-refresh-note" role="status" key={warning}>{warning}</p>)}
          {usersQuery.isError && <p className="admin-refresh-note" role="status">Lần làm mới chưa thành công; đang hiển thị dữ liệu gần nhất.</p>}
        </>
      )}
    </div>
    {pendingStatus && <div className="admin-overlay" role="presentation"><section className="admin-editor-panel admin-delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="admin-user-status-confirm-title"><h2 id="admin-user-status-confirm-title">{pendingStatus.isLocked ? "Khóa tài khoản?" : "Mở khóa tài khoản?"}</h2><p><strong>{pendingStatus.name}</strong></p><label className="admin-catalog-field"><span>Lý do (chưa được lưu)</span><textarea rows={3} value={statusReason} onChange={(event) => setStatusReason(event.target.value)} /></label>{toggleStatusMutation.isError && <p className="admin-mutation-error" role="alert">{toggleStatusMutation.error.message}</p>}<div className="admin-dialog-actions"><button className="workspace-button workspace-button-quiet" type="button" disabled={toggleStatusMutation.isPending} onClick={() => setPendingStatus(null)}>Hủy</button><button className="workspace-button workspace-button-danger" type="button" disabled={toggleStatusMutation.isPending} onClick={confirmStatusChange}>{toggleStatusMutation.isPending ? "Đang lưu…" : pendingStatus.isLocked ? "Xác nhận khóa" : "Xác nhận mở khóa"}</button></div></section></div>}
    </>
  );
}

function UserTable({ data, actorId, returnTo, onPageChange, onToggleStatus, isToggling }) {
  if (!data.items.length) {
    return (
      <div className="workspace-state workspace-state-empty">
        <UserCircle size={29} aria-hidden="true" />
        <strong>Không có hồ sơ phù hợp</strong>
        <p>Thử đổi từ khóa hoặc bộ lọc gói đăng ký.</p>
      </div>
    );
  }

  return (
    <div className="admin-users-table-wrap">
      <table className="admin-users-table">
        <caption className="sr-only">Danh sách tài khoản người dùng</caption>
        <thead>
          <tr>
            <th>Tài khoản</th>
            <th>Email</th>
            <th>Gói đăng ký</th>
            <th>Credit khả dụng</th>
            <th>Vai trò</th>
            <th>Trạng thái</th>
            <th className="admin-action-header">Hành động</th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((item) => {
            const isLocked = item.status === "locked";
            return (
              <tr key={item.id}>
                <td>
                  <div className="admin-user-cell">
                    <span className="admin-user-initial">
                      {item.name?.slice(0, 1)?.toUpperCase() || "U"}
                    </span>
                    <span>
                      <strong>{item.name}</strong>
                      <small>ID: {item.userId?.slice(0, 8) || item.id?.slice(0, 8)}</small>
                    </span>
                  </div>
                </td>
                <td>
                  <span className="admin-user-email">{item.email || "—"}</span>
                </td>
                <td>
                  {item.plan ? <StatusBadge
                    value={item.plan}
                    label={item.plan}
                    tone={item.plan?.toLowerCase().includes("pro") ? "success" : item.plan?.toLowerCase().includes("plus") ? "accent" : "neutral"}
                  /> : <span className="admin-user-email">—</span>}
                </td>
                <td>
                  <span className="admin-credit-display">
                    <Coins size={16} aria-hidden="true" />
                    <strong>{item.remainingMonthlyCredit ?? "—"}</strong> {item.remainingMonthlyCredit === null ? "" : "Credit"}
                  </span>
                </td>
                <td>
                  <span>{adminRoleLabels[item.role] || item.role || "Chưa có dữ liệu"}</span>
                </td>
                <td>
                  <StatusBadge
                    value={item.status || "unknown"}
                    label={isLocked ? "Đã khóa" : item.status === "active" ? "Hoạt động" : "Chưa có dữ liệu"}
                    tone={isLocked ? "danger" : item.status === "active" ? "success" : "neutral"}
                  />
                </td>
                <td>
                  <div className="admin-action-icons">
                    <Link
                      className="admin-icon-btn"
                      to={`/admin/users/${item.id}?returnTo=${encodeURIComponent(returnTo)}`}
                      title="Xem chi tiết & gán gói"
                      aria-label={`Xem chi tiết và gán gói cho ${item.name}`}
                    >
                      <Eye size={18} aria-hidden="true" />
                    </Link>

                    <button
                      type="button"
                      className={`admin-icon-btn ${isLocked ? "is-danger" : ""}`}
                      title={isLocked ? "Mở khóa tài khoản" : "Khóa tài khoản"}
                      aria-label={isLocked ? `Mở khóa tài khoản ${item.name}` : `Khóa tài khoản ${item.name}`}
                      onClick={() => onToggleStatus(item)}
                      disabled={isToggling || item.status === "unknown" || (item.id === actorId && !isLocked)}
                    >
                      {isLocked ? (
                        <LockKey size={18} aria-hidden="true" />
                      ) : (
                        <LockKeyOpen size={18} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="admin-table-footer">
        <p className="admin-table-footnote">
          {data.total ? `${(data.page - 1) * data.pageSize + 1}–${Math.min(data.page * data.pageSize, data.total)} / ${data.total}` : "0"} người dùng.
        </p>
        <Pagination page={data.page} totalPages={data.totalPages} onPageChange={onPageChange} />
      </div>
    </div>
  );
}

function Pagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;
  return (
    <nav className="admin-pagination" aria-label="Phân trang tài khoản">
      <button type="button" className="workspace-button workspace-button-quiet" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
        Trước
      </button>
      <span>Trang {page} / {totalPages}</span>
      <button type="button" className="workspace-button workspace-button-quiet" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
        Sau
      </button>
    </nav>
  );
}

