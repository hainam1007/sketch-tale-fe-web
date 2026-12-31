import { lazy, Suspense, useEffect } from "react";
import { createBrowserRouter, createRoutesFromElements, Navigate, Outlet, Route, RouterProvider, useLocation, useParams } from "react-router-dom";
import PublicLayout from "../features/public/layouts/PublicLayout";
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
import RouteErrorPage from "./router/RouteErrorPage";
import RequireRole from "./router/RequireRole";
import ParentAvailabilityGate from "../features/parent/layouts/ParentAvailabilityGate";
import ParentUnavailableFeature from "../features/parent/components/ParentUnavailableFeature";
import { LoadingState } from "../components/feedback/States";
import { ROLES } from "../lib/permissions/roles";
import { moduleApiModes } from "../lib/api/featureApi";

const ParentOverviewPage = lazy(() => import("../features/parent/pages/ParentOverviewPage"));
const HomePage = lazy(() => import("../features/public/pages/HomePage"));
const WorkspaceLayout = lazy(() => import("./layouts/WorkspaceLayout"));
const ChildWorkspaceLayout = lazy(() => import("../features/parent/layouts/ChildWorkspaceLayout"));
const ChildrenPage = lazy(() => import("../features/parent/pages/ChildrenPage"));
const NewChildPage = lazy(() => import("../features/parent/pages/NewChildPage"));
const ChildDetailPage = lazy(() => import("../features/parent/pages/ChildDetailPage"));
const LiveChildProfilePage = lazy(() => import("../features/parent/pages/LiveChildProfilePage"));
const ChildSettingsPage = lazy(() => import("../features/parent/pages/ChildSettingsPage"));
const ChildApprovalsPage = lazy(() => import("../features/parent/pages/ChildApprovalsPage"));
const ChildLibraryPage = lazy(() => import("../features/parent/pages/ChildLibraryPage"));
const LiveChildProgressPage = lazy(() => import("../features/parent/pages/LiveChildProgressPage"));
const ChildDashboardPage = lazy(() => import("../features/parent/pages/ChildDashboardPage"));
const ParentPlanPage = lazy(() => import("../features/parent/pages/ParentPlanPage"));
const ParentPaymentReturnPage = lazy(() => import("../features/parent/pages/ParentPaymentReturnPage"));
const ChildExportsPage = lazy(() => import("../features/parent/pages/ChildExportsPage"));
const ParentLibraryPage = lazy(() => import("../features/parent/pages/ParentLibraryPage"));
const FamilyReleasePage = lazy(() => import("../features/parent/pages/FamilyReleasePage"));
const FamilyEditorPage = lazy(() => import("../features/parent/pages/FamilyEditorPage"));
const FamilyPreviewPage = lazy(() => import("../features/parent/pages/FamilyPreviewPage"));
const ParentStoryReaderPage = lazy(() => import("../features/parent/pages/ParentStoryReaderPage"));
const ParentContentReportsPage = lazy(() => import("../features/parent/pages/ParentContentReportsPage"));
const ProfilePage = lazy(() => import("../features/profile/pages/ProfilePage"));
const AdminUsersPage = lazy(() => import("../features/admin/pages/AdminUsersPage"));
const AdminOverviewPage = lazy(() => import("../features/admin/pages/AdminOverviewPage"));
const AdminUserDetailPage = lazy(() => import("../features/admin/pages/AdminUserDetailPage"));
const AdminContentRulesPage = lazy(() => import("../features/admin/pages/AdminContentRulesPage"));
const LegacyContentRulesRedirect = lazy(() => import("../features/admin/pages/AdminContentRulesPage").then((module) => ({ default: module.LegacyContentRulesRedirect })));
const AdminAuditPage = lazy(() => import("../features/admin/pages/AdminAuditPage"));
const AdminCatalogPage = lazy(() => import("../features/admin/pages/AdminCatalogPage"));
const AdminModerationCatalogPage = lazy(() => import("../features/admin/pages/AdminModerationCatalogPage"));
const AdminContentReportsPage = lazy(() => import("../features/admin/pages/AdminContentReportsPage"));
const AdminContentReportDetailPage = lazy(() => import("../features/admin/pages/AdminContentReportsPage").then((module) => ({ default: module.AdminContentReportDetailPage })));
const ContentStoriesPage = lazy(() => import("../features/content/pages/ContentStoriesPage"));
const StoryEditorPage = lazy(() => import("../features/content/pages/StoryEditorPage"));
const StoryEditorLayout = lazy(() => import("../features/content/layouts/StoryEditorLayout"));
const StoryMetadataPage = lazy(() => import("../features/content/pages/StoryMetadataPage"));
const StoryPagesPage = lazy(() => import("../features/content/pages/StoryPagesPage"));
const StoryRolesPage = lazy(() => import("../features/content/pages/StoryRolesPage"));
const StoryVocabularyPage = lazy(() => import("../features/content/pages/StoryVocabularyPage"));
const StoryQuizPage = lazy(() => import("../features/content/pages/StoryQuizPage"));
const StoryPreviewPage = lazy(() => import("../features/content/pages/StoryPreviewPage"));
const AssetsPage = lazy(() => import("../features/content/pages/AssetsPage"));
const ContentStatisticsPage = lazy(() => import("../features/content/pages/ContentStatisticsPage"));
const ContentOverviewPage = lazy(() => import("../features/content/pages/ContentOverviewPage"));
const ContentModerationPage = lazy(() => import("../features/moderation/pages/ContentModerationPage"));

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
  if (pathname === "/content/moderation") return "Nội dung cấm";
  if (pathname.startsWith("/content")) return "Content Manager";
  if (pathname === "/admin") return "Tổng quan Admin";
  if (pathname === "/admin/moderation") return "Nội dung cấm";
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
        // A form may already have received focus between navigation and this frame.
        const active = document.activeElement;
        if (active?.matches("input, textarea, select, [contenteditable=true], [data-library-control]") || active?.closest("dialog[open]")) return;
        window.scrollTo(0, 0);
        document.getElementById("main")?.focus({ preventScroll: true });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, hash]);
  return null;
}

function AppRouterLayout() {
  return <><RouteEffects /><Suspense fallback={<main id="main" className="route-loading-screen" tabIndex={-1}><LoadingState label="Đang mở trang…" /></main>}><Outlet /></Suspense></>;
}

function ChildProfileRoute() {
  const { childId } = useParams();
  return moduleApiModes.parentProfile === "real"
    ? <LiveChildProfilePage childId={childId} />
    : <ChildDetailPage />;
}

const router = createBrowserRouter(createRoutesFromElements(
  <Route element={<AppRouterLayout />} errorElement={<RouteErrorPage />}>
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
            <Route path="progress" element={<LiveChildProgressPage />} />
            <Route path="exports" element={<ChildExportsPage />} />
          </Route>
          <Route path="parent/plan" element={<ParentPlanPage />} />
          <Route path="parent/checkout" element={<Navigate to="/parent/plan" replace />} />
          <Route path="parent/exports" element={<ParentUnavailableFeature title="Xuất truyện" />} />
          <Route path="parent/custom-stories/:storyId/release" element={<FamilyReleasePage />} />
          <Route path="parent/custom-stories/:storyId/edit" element={<FamilyEditorPage />} />
          <Route path="parent/custom-stories/:storyId/preview" element={<FamilyPreviewPage />} />
          <Route path="parent/library" element={<ParentLibraryPage />} />
          <Route path="parent/library/:storyId/read" element={<ParentStoryReaderPage />} />
          <Route path="parent/content-reports" element={<ParentContentReportsPage />} />
          <Route path="parent/reports" element={<ParentUnavailableFeature title="Báo cáo gia đình" />} />
          </Route>
        </Route>
        <Route element={<RequireRole roles={[ROLES.CONTENT, ROLES.ADMIN]} />}>
          <Route path="content/stories" element={<ContentStoriesPage />} />
        </Route>
        <Route element={<RequireRole roles={[ROLES.CONTENT]} />}>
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
          <Route path="admin/stories/:storyId/read" element={<ParentStoryReaderPage />} />
          <Route path="admin/users" element={<AdminUsersPage />} />
          <Route path="admin/users/:userId" element={<AdminUserDetailPage />} />
          <Route path="admin/reports" element={<AdminContentReportsPage />} />
          <Route path="admin/reports/:reportId" element={<AdminContentReportDetailPage />} />
          <Route path="admin/moderation" element={<AdminContentRulesPage />} />
          <Route path="admin/restrictions" element={<LegacyContentRulesRedirect section="keywords" />} />
          <Route path="admin/subscription-plans" element={<AdminCatalogPage key="plans" kind="plans" />} />
          <Route path="admin/credit-costs" element={<AdminCatalogPage key="credits" kind="credits" />} />
          <Route path="admin/education-themes" element={<AdminCatalogPage key="themes" kind="themes" />} />
          <Route path="admin/char-types" element={<AdminModerationCatalogPage key="charTypes" kind="charTypes" />} />
          <Route path="admin/prohibited-themes" element={<LegacyContentRulesRedirect section="themes" />} />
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
