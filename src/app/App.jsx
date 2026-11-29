import { useEffect } from "react";
import { createBrowserRouter, createRoutesFromElements, Navigate, Outlet, Route, RouterProvider, useLocation, useParams } from "react-router-dom";
import PublicLayout from "../features/public/layouts/PublicLayout";
import HomePage from "../features/public/pages/HomePage";
import ContactPage from "../features/public/pages/ContactPage";
import {
  AboutPage,
  FaqPage,
  NotFoundPage,
  PolicyPage,
} from "../features/public/pages/InfoPages";
import AuthPage from "../features/auth/pages/AuthPage";
import ConfirmEmailPage from "../features/auth/pages/ConfirmEmailPage";
import ResetPasswordPage from "../features/auth/pages/ResetPasswordPage";
import ForbiddenPage from "../features/auth/pages/ForbiddenPage";
import AppProviders from "./providers/AppProviders";
import RequireAuth from "./router/RequireAuth";
import RequireRole from "./router/RequireRole";
import WorkspaceLayout from "./layouts/WorkspaceLayout";
import ParentOverviewPage from "../features/parent/pages/ParentOverviewPage";
import ParentAvailabilityGate from "../features/parent/layouts/ParentAvailabilityGate";
import ChildrenPage from "../features/parent/pages/ChildrenPage";
import NewChildPage from "../features/parent/pages/NewChildPage";
import ChildDetailPage from "../features/parent/pages/ChildDetailPage";
import LiveChildProfilePage from "../features/parent/pages/LiveChildProfilePage";
import ChildSettingsPage from "../features/parent/pages/ChildSettingsPage";
import ChildApprovalsPage from "../features/parent/pages/ChildApprovalsPage";
import ChildLibraryPage from "../features/parent/pages/ChildLibraryPage";
import ChildProgressPage from "../features/parent/pages/ChildProgressPage";
import ChildDashboardPage from "../features/parent/pages/ChildDashboardPage";
import ParentPlanPage from "../features/parent/pages/ParentPlanPage";
import ParentCheckoutPage from "../features/parent/pages/ParentCheckoutPage";
import ParentPaymentReturnPage from "../features/parent/pages/ParentPaymentReturnPage";
import ParentUnavailableFeature from "../features/parent/components/ParentUnavailableFeature";
import ChildWorkspaceLayout from "../features/parent/layouts/ChildWorkspaceLayout";
import ChildExportsPage from "../features/parent/pages/ChildExportsPage";
import ParentLibraryPage from "../features/parent/pages/ParentLibraryPage";
import ParentStoryReaderPage from "../features/parent/pages/ParentStoryReaderPage";
import ProfilePage from "../features/profile/pages/ProfilePage";
import AdminUsersPage from "../features/admin/pages/AdminUsersPage";
import AdminOverviewPage from "../features/admin/pages/AdminOverviewPage";
import AdminUserDetailPage from "../features/admin/pages/AdminUserDetailPage";
import AdminRestrictionsPage from "../features/admin/pages/AdminRestrictionsPage";
import ContentStoriesPage from "../features/content/pages/ContentStoriesPage";
import StoryEditorPage from "../features/content/pages/StoryEditorPage";
import StoryEditorLayout from "../features/content/layouts/StoryEditorLayout";
import StoryMetadataPage from "../features/content/pages/StoryMetadataPage";
import StoryPagesPage from "../features/content/pages/StoryPagesPage";
import StoryRolesPage from "../features/content/pages/StoryRolesPage";
import StoryVocabularyPage from "../features/content/pages/StoryVocabularyPage";
import StoryQuizPage from "../features/content/pages/StoryQuizPage";
import StoryPreviewPage from "../features/content/pages/StoryPreviewPage";
import AssetsPage from "../features/content/pages/AssetsPage";
import ContentStatisticsPage from "../features/content/pages/ContentStatisticsPage";
import ContentOverviewPage from "../features/content/pages/ContentOverviewPage";
import AdminAuditPage from "../features/admin/pages/AdminAuditPage";
import AdminCatalogPage from "../features/admin/pages/AdminCatalogPage";
import AdminModerationCatalogPage from "../features/admin/pages/AdminModerationCatalogPage";
import AdminContentReportsPage, { AdminContentReportDetailPage } from "../features/admin/pages/AdminContentReportsPage";
import ParentContentReportsPage from "../features/parent/pages/ParentContentReportsPage";
import AdminModerationQueuePage from "../features/admin/pages/AdminModerationQueuePage";
import ContentModerationPage from "../features/moderation/pages/ContentModerationPage";
import { ROLES } from "../lib/permissions/roles";
import { moduleApiModes } from "../lib/api/featureApi";

const titles = {
  "/": "Mỗi nét vẽ, một câu chuyện",
  "/faq": "Những điều bố mẹ muốn biết",
  "/contact": "Liên hệ",
  "/about": "Về SketchTale",
  "/privacy": "Quyền riêng tư - Bản nháp",
  "/terms": "Điều khoản - Bản nháp",
  "/payment/success": "Đang chờ xác nhận thanh toán",
  "/payment/cancel": "Quay lại từ PayOS",
  "/child-safety": "Đồng hành cùng bé",
  "/auth/login": "Đăng nhập minh họa",
  "/auth/register": "Đăng ký minh họa",
  "/auth/forgot-password": "Quên mật khẩu minh họa",
  "/auth/reset-password": "Đặt lại mật khẩu",
  "/confirm-email": "Xác nhận email",
  "/403": "Không đủ quyền",
};

function titleForPath(pathname) {
  if (titles[pathname]) return titles[pathname];
  if (pathname === "/parent") return "Tổng quan Parent";
  if (pathname === "/parent/library") return "Thư viện truyện";
  if (pathname.includes("/parent/children") && pathname.includes("/dashboard")) return "Tổng quan hồ sơ bé";
  if (pathname.includes("/parent/children")) return "Hồ sơ bé";
  if (pathname.startsWith("/parent")) return "Parent Portal";
  if (pathname === "/content") return "Tổng quan Content Manager";
  if (pathname === "/content/moderation") return "Kiểm duyệt";
  if (pathname.startsWith("/content")) return "Content Manager";
  if (pathname === "/admin") return "Tổng quan Admin";
  if (pathname === "/admin/moderation") return "Hàng chờ đề xuất";
  if (pathname === "/admin/subscription-plans") return "Gói sử dụng";
  if (pathname === "/admin/credit-costs") return "Chi phí credit";
  if (pathname === "/admin/education-themes") return "Chủ đề giáo dục";
  if (pathname === "/admin/char-types") return "Loại nhân vật";
  if (pathname === "/admin/prohibited-themes") return "Chủ đề cấm";
  if (pathname.startsWith("/admin")) return "Admin Control Room";
  if (pathname === "/profile") return "Hồ sơ tài khoản";
  return "Không tìm thấy trang";
}
function RouteEffects() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    document.title = `SketchTale — ${titleForPath(pathname)}`;
    const frame = requestAnimationFrame(() => {
      if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
      else {
        window.scrollTo(0, 0);
        document.getElementById("main")?.focus({ preventScroll: true });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, hash]);
  return null;
}

function AppRouterLayout() {
  return <><RouteEffects /><Outlet /></>;
}

function ChildProfileRoute() {
  const { childId } = useParams();
  return moduleApiModes.parentProfile === "real"
    ? <LiveChildProfilePage childId={childId} />
    : <ChildDetailPage />;
}

const router = createBrowserRouter(createRoutesFromElements(
  <Route element={<AppRouterLayout />}>
    <Route element={<PublicLayout />}>
      <Route index element={<HomePage />} />
      <Route path="faq" element={<FaqPage />} />
      <Route path="about" element={<AboutPage />} />
      <Route path="contact" element={<ContactPage />} />
      <Route path="403" element={<ForbiddenPage />} />
      <Route path="confirm-email" element={<ConfirmEmailPage />} />
      <Route path="payment/success" element={<ParentPaymentReturnPage />} />
      <Route path="payment/cancel" element={<ParentPaymentReturnPage />} />
      <Route path="auth/reset-password" element={<ResetPasswordPage />} />
      {["privacy", "terms", "child-safety"].map((path) => <Route key={path} path={path} element={<PolicyPage path={`/${path}`} />} />)}
      {["login", "register", "forgot-password"].map((mode) => <Route key={mode} path={`auth/${mode}`} element={<AuthPage key={mode} mode={mode} />} />)}
      <Route path="*" element={<NotFoundPage />} />
    </Route>

    <Route element={<RequireAuth />}>
      <Route element={<WorkspaceLayout />}>
        <Route path="profile" element={<ProfilePage />} />
        <Route element={<RequireRole roles={[ROLES.PARENT]} />}>
          <Route element={<ParentAvailabilityGate />}>
          <Route path="parent" element={<ParentOverviewPage />} />
          <Route path="parent/children" element={<ChildrenPage />} />
          <Route path="parent/children/new" element={<NewChildPage />} />
          <Route path="parent/children/:childId" element={<ChildWorkspaceLayout />}>
          <Route path="profile" element={<ChildProfileRoute />} />
            <Route index element={<ChildProfileRoute />} />
            <Route path="dashboard" element={<ChildDashboardPage />} />
            <Route path="settings" element={<ChildSettingsPage />} />
            <Route path="approvals" element={<ChildApprovalsPage />} />
            <Route path="library" element={<ChildLibraryPage />} />
            <Route path="progress" element={<ChildProgressPage />} />
            <Route path="exports" element={<ChildExportsPage />} />
          </Route>
          <Route path="parent/plan" element={<ParentPlanPage />} />
          <Route path="parent/checkout" element={<ParentCheckoutPage />} />
          <Route path="parent/exports" element={<ParentUnavailableFeature title="Xuất truyện" />} />
          <Route path="parent/library" element={<ParentLibraryPage />} />
          <Route path="parent/library/:storyId/read" element={<ParentStoryReaderPage />} />
          <Route path="parent/content-reports" element={<ParentContentReportsPage />} />
          <Route path="parent/reports" element={<ParentUnavailableFeature title="Báo cáo gia đình" />} />
          </Route>
        </Route>
        <Route element={<RequireRole roles={[ROLES.CONTENT, ROLES.ADMIN]} />}>
          <Route path="content/stories" element={<ContentStoriesPage />} />
          <Route path="content/stories/new" element={<StoryEditorPage mode="new" />} />
          <Route path="content/stories/:storyId" element={<StoryEditorLayout />}>
            <Route index element={<StoryMetadataPage />} />
            <Route path="pages" element={<StoryPagesPage />} />
            <Route path="roles" element={<StoryRolesPage />} />
            <Route path="vocabulary" element={<StoryVocabularyPage />} />
            <Route path="quizzes" element={<StoryQuizPage />} />
            <Route path="preview" element={<StoryPreviewPage />} />
          </Route>
        </Route>
        <Route element={<RequireRole roles={[ROLES.CONTENT]} />}>
          <Route path="content" element={<ContentOverviewPage />} />
          <Route path="content/assets" element={<AssetsPage />} />
          <Route path="content/moderation" element={<ContentModerationPage />} />
          <Route path="content/statistics" element={<ContentStatisticsPage />} />
        </Route>
        <Route element={<RequireRole roles={[ROLES.ADMIN]} />}>
          <Route path="admin" element={<AdminOverviewPage />} />
          <Route path="admin/users" element={<AdminUsersPage />} />
          <Route path="admin/users/:userId" element={<AdminUserDetailPage />} />
          <Route path="admin/reports" element={<AdminContentReportsPage />} />
          <Route path="admin/reports/:reportId" element={<AdminContentReportDetailPage />} />
          <Route path="admin/moderation" element={<AdminModerationQueuePage />} />
          <Route path="admin/restrictions" element={<AdminRestrictionsPage />} />
          <Route path="admin/subscription-plans" element={<AdminCatalogPage key="plans" kind="plans" />} />
          <Route path="admin/credit-costs" element={<AdminCatalogPage key="credits" kind="credits" />} />
          <Route path="admin/education-themes" element={<AdminCatalogPage key="themes" kind="themes" />} />
          <Route path="admin/char-types" element={<AdminModerationCatalogPage key="charTypes" kind="charTypes" />} />
          <Route path="admin/prohibited-themes" element={<AdminModerationCatalogPage key="prohibitedThemes" kind="prohibitedThemes" />} />
          <Route path="admin/audit" element={<AdminAuditPage />} />
          <Route path="admin/permissions" element={<Navigate to="/admin" replace />} />
          <Route path="admin/system-limits" element={<Navigate to="/admin" replace />} />
          <Route path="admin/monitoring" element={<Navigate to="/admin" replace />} />
          <Route path="admin/statistics" element={<Navigate to="/admin" replace />} />
        </Route>
      </Route>
    </Route>
  </Route>,
));

export default function App() {
  return <AppProviders><RouterProvider router={router} /></AppProviders>;
}
