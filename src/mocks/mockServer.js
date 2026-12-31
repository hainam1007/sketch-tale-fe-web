import { compareNames } from "../lib/sort";
import { ApiError } from "../lib/api/errors";
import { multiRoleStoryFixture } from "../features/content/data/contentFixtures";
import { bobbyAssetFixtures, bobbyStoryFixture } from "../features/content/data/bobbyStoryFixture";
import { gardenGiftAudio, gardenGiftStoryFixture } from "../features/content/data/gardenGiftStoryFixture";
import { vocabularyAppearsInRawText, vocabularyWordsEqualIgnoreCase } from "../features/content/services/vocabularyContract";

const DATABASE_KEY = "sketchtale.mock.database.v1";
const SESSION_KEY = "sketchtale.session.v1";

const seedDatabase = {
  users: [
    {
      id: "user-parent-01",
      email: "parent@example.com",
      name: "Linh Nguyễn",
      role: "parent",
      plan: "Free",
      status: "active",
    },
    {
      id: "user-parent-02",
      email: "parent.pro@example.com",
      name: "Minh Trần",
      role: "parent",
      plan: "Pro",
      status: "active",
    },
    {
      id: "user-parent-03",
      email: "family@example.com",
      name: "Thảo Lê",
      role: "parent",
      plan: "Family",
      status: "active",
    },
    {
      id: "user-content-01",
      email: "content@example.com",
      name: "An Phạm",
      role: "content_manager",
      plan: "Internal",
      status: "active",
    },
    {
      id: "user-admin-01",
      email: "admin@example.com",
      name: "Quản trị SketchTale",
      role: "admin",
      plan: "Internal",
      status: "active",
    },
  ],
  passwords: {
    "parent@example.com": "parent123",
    "parent.pro@example.com": "parent123",
    "family@example.com": "family123",
    "content@example.com": "content123",
    "admin@example.com": "admin123",
  },
  children: {
    "user-parent-01": [],
    "user-parent-02": [
      {
        id: "child-minh-01",
        displayName: "Mây",
        birthDate: "2021-05-14",
        avatar: "seed",
        linkStatus: "active",
        createdAt: "2026-09-01T08:00:00.000Z",
      },
      {
        id: "child-minh-02",
        displayName: "Nắng",
        birthDate: "2020-11-02",
        avatar: "rabbit",
        linkStatus: "active",
        createdAt: "2026-09-02T08:00:00.000Z",
      },
    ],
    "user-parent-03": [
      {
        id: "child-family-01",
        displayName: "Bông",
        birthDate: "2022-03-18",
        avatar: "rabbit",
        linkStatus: "active",
        createdAt: "2026-09-03T08:00:00.000Z",
      },
    ],
  },
  entitlements: {
    "user-parent-01": {
      plan: "Free",
      childProfileLimit: 1,
      usedChildProfiles: 0,
      resetAt: null,
      timezone: "Asia/Ho_Chi_Minh",
    },
    "user-parent-02": {
      plan: "Pro",
      subscriptionStatus: "active",
      startedAt: "2026-10-01T00:00:00.000+07:00",
      expiresAt: "2026-10-31T23:59:59.000+07:00",
      childProfileLimit: 3,
      usedChildProfiles: 2,
      resetAt: "2026-10-01T00:00:00.000+07:00",
      timezone: "Asia/Ho_Chi_Minh",
    },
    "user-parent-03": {
      plan: "Family",
      subscriptionStatus: "active",
      startedAt: "2026-09-15T00:00:00.000+07:00",
      expiresAt: "2026-10-14T23:59:59.000+07:00",
      childProfileLimit: 5,
      usedChildProfiles: 1,
      resetAt: null,
      timezone: "Asia/Ho_Chi_Minh",
    },
  },
  categories: ["Thiên nhiên", "Gia đình", "Khám phá", "Cảm xúc"],
  childSettings: {
    "child-minh-01": { readingTimeLimitMinutes: 30, allowedCategories: ["Thiên nhiên", "Khám phá"], revision: 1, updatedAt: "2026-09-03T08:00:00.000Z" },
    "child-minh-02": { readingTimeLimitMinutes: null, allowedCategories: [], revision: 1, updatedAt: "2026-09-03T08:00:00.000Z" },
  },
  approvals: {
    "child-minh-01": [
      { id: "approval-character-01", kind: "character", name: "Mầm xanh", status: "pending", version: 3, revision: 3, sensitive: false, originalAssetUrl: "/images/seed.webp", proposedAssetUrl: "/images/hero.webp", description: "Phiên bản màu mới cho nhân vật chính.", updatedAt: "2026-09-12T08:00:00.000Z" },
      { id: "approval-role-01", kind: "sensitive_role", name: "Bạn đêm", status: "pending", version: 2, revision: 2, sensitive: true, permissionGranted: false, originalAssetUrl: "/images/hero.webp", proposedAssetUrl: "/images/seed.webp", description: "Vai nhạy cảm cần quyền riêng theo nhân vật.", updatedAt: "2026-09-13T08:00:00.000Z" },
    ],
    "child-minh-02": [],
  },
  library: {
    "child-minh-01": [
      { id: "library-story-01", sourceId: "story-first-spark", type: "story", title: "Hạt mầm đầu tiên", description: "Một chuyến đi nhỏ bắt đầu từ nét vẽ xanh non.", imageUrl: "/images/hero.webp", favorite: true, hidden: false, status: "ready", updatedAt: "2026-09-10T08:00:00.000Z" },
      { id: "library-character-01", type: "character", title: "Mầm xanh", description: "Nhân vật đã được duyệt để đồng hành cùng bé.", imageUrl: "/images/seed.webp", favorite: false, hidden: false, status: "approved", updatedAt: "2026-09-11T08:00:00.000Z" },
    ],
    "child-minh-02": [],
    "child-family-01": [
      { id: "library-family-story-01", sourceId: "story-first-spark", type: "story", title: "Hạt mầm đầu tiên", description: "Một chuyến đi nhỏ bắt đầu từ nét vẽ xanh non.", imageUrl: "/images/hero.webp", favorite: true, hidden: false, status: "ready", updatedAt: "2026-09-10T08:00:00.000Z" },
    ],
  },
  progress: {
    "child-minh-01": {
      ranges: {
        "7d": {
          label: "7 ngày gần đây",
          hasData: true,
          summary: { readingMinutes: 78, storiesCompleted: 3, vocabularyReviewed: 14, quizAccuracy: 86 },
          days: [
            { date: "2026-09-12", label: "12/09", readingMinutes: 12, storiesCompleted: 0, vocabularyReviewed: 2, quizAccuracy: 80 },
            { date: "2026-09-13", label: "13/09", readingMinutes: 18, storiesCompleted: 1, vocabularyReviewed: 4, quizAccuracy: 100 },
            { date: "2026-09-14", label: "14/09", readingMinutes: 0, storiesCompleted: 0, vocabularyReviewed: 0, quizAccuracy: null },
            { date: "2026-09-15", label: "15/09", readingMinutes: 9, storiesCompleted: 0, vocabularyReviewed: 1, quizAccuracy: 67 },
            { date: "2026-09-16", label: "16/09", readingMinutes: 16, storiesCompleted: 1, vocabularyReviewed: 3, quizAccuracy: 80 },
            { date: "2026-09-17", label: "17/09", readingMinutes: 23, storiesCompleted: 1, vocabularyReviewed: 4, quizAccuracy: 100 },
            { date: "2026-09-18", label: "18/09", readingMinutes: 0, storiesCompleted: 0, vocabularyReviewed: 0, quizAccuracy: null },
          ],
          latestActivity: { title: "Hạt mầm đầu tiên", type: "Đọc truyện", date: "2026-09-17T19:25:00.000Z" },
        },
        "30d": {
          label: "30 ngày gần đây",
          hasData: true,
          summary: { readingMinutes: 246, storiesCompleted: 8, vocabularyReviewed: 39, quizAccuracy: 84 },
          days: [
            { date: "2026-08-20", label: "20/08", readingMinutes: 21, storiesCompleted: 1, vocabularyReviewed: 5, quizAccuracy: 80 },
            { date: "2026-08-27", label: "27/08", readingMinutes: 38, storiesCompleted: 1, vocabularyReviewed: 7, quizAccuracy: 86 },
            { date: "2026-09-03", label: "03/09", readingMinutes: 32, storiesCompleted: 1, vocabularyReviewed: 6, quizAccuracy: 75 },
            { date: "2026-09-10", label: "10/09", readingMinutes: 54, storiesCompleted: 2, vocabularyReviewed: 8, quizAccuracy: 88 },
            { date: "2026-09-17", label: "17/09", readingMinutes: 23, storiesCompleted: 1, vocabularyReviewed: 4, quizAccuracy: 100 },
          ],
          latestActivity: { title: "Hạt mầm đầu tiên", type: "Đọc truyện", date: "2026-09-17T19:25:00.000Z" },
        },
      },
    },
    "child-minh-02": {
      ranges: {
        "7d": { label: "7 ngày gần đây", hasData: false, summary: { readingMinutes: 0, storiesCompleted: 0, vocabularyReviewed: 0, quizAccuracy: null }, days: [], latestActivity: null },
        "30d": { label: "30 ngày gần đây", hasData: false, summary: { readingMinutes: 0, storiesCompleted: 0, vocabularyReviewed: 0, quizAccuracy: null }, days: [], latestActivity: null },
      },
    },
  },
  parentDashboards: {
    "user-parent-01": {
      ranges: {
        "7d": { summary: { readingMinutes: 0, storiesCompleted: 0, vocabularyReviewed: 0, pendingApprovals: 0 }, childHighlights: [], recentActivities: [], errors: [] },
        "30d": { summary: { readingMinutes: 0, storiesCompleted: 0, vocabularyReviewed: 0, pendingApprovals: 0 }, childHighlights: [], recentActivities: [], errors: [] },
      },
    },
    "user-parent-02": {
      ranges: {
        "7d": {
          summary: { readingMinutes: 78, storiesCompleted: 3, vocabularyReviewed: 14, pendingApprovals: 2 },
          childHighlights: [{ childId: "child-minh-01", displayName: "Mây", readingMinutes: 78, storiesCompleted: 3, lastReadAt: "2026-09-17T19:25:00.000Z" }, { childId: "child-minh-02", displayName: "Nắng", readingMinutes: 0, storiesCompleted: 0, lastReadAt: null }],
          recentActivities: [{ id: "activity-01", type: "reading", title: "Mây vừa đọc Hạt mầm đầu tiên", detail: "23 phút đọc", createdAt: "2026-09-17T19:25:00.000Z" }, { id: "activity-02", type: "approval", title: "Có 2 phiên bản đang chờ duyệt", detail: "Góc của bố mẹ", createdAt: "2026-09-17T18:10:00.000Z" }],
          errors: [],
        },
        "30d": {
          summary: { readingMinutes: 246, storiesCompleted: 8, vocabularyReviewed: 39, pendingApprovals: 2 },
          childHighlights: [{ childId: "child-minh-01", displayName: "Mây", readingMinutes: 246, storiesCompleted: 8, lastReadAt: "2026-09-17T19:25:00.000Z" }, { childId: "child-minh-02", displayName: "Nắng", readingMinutes: 0, storiesCompleted: 0, lastReadAt: null }],
          recentActivities: [{ id: "activity-01", type: "reading", title: "Mây vừa đọc Hạt mầm đầu tiên", detail: "23 phút đọc", createdAt: "2026-09-17T19:25:00.000Z" }, { id: "activity-03", type: "reading", title: "Mây đã hoàn thành 8 truyện", detail: "Trong 30 ngày gần đây", createdAt: "2026-09-17T17:00:00.000Z" }],
          errors: [],
        },
      },
    },
  },
  exports: {
    "user-parent-01": [],
    "user-parent-02": [
      {
        id: "export-pro-completed",
        childId: "child-minh-01",
        storyId: "story-first-spark",
        storyTitle: "Hạt mầm đầu tiên",
        format: "video",
        status: "completed",
        progress: 100,
        fileName: "hat-mam-dau-tien.mp4",
        downloadUrl: "/mock-downloads/hat-mam-dau-tien.mp4",
        downloadExpiresAt: "2026-10-10T00:00:00.000Z",
        error: null,
        retryable: false,
        revision: 1,
        createdAt: "2026-09-16T09:20:00.000Z",
        updatedAt: "2026-09-16T09:42:00.000Z",
      },
      {
        id: "export-pro-processing",
        childId: "child-minh-01",
        storyId: "story-first-spark",
        storyTitle: "Hạt mầm đầu tiên",
        format: "video",
        status: "processing",
        progress: 68,
        fileName: "hat-mam-dau-tien-processing.mp4",
        downloadUrl: null,
        downloadExpiresAt: null,
        error: null,
        retryable: false,
        revision: 1,
        createdAt: "2026-09-18T08:20:00.000Z",
        updatedAt: "2026-09-18T08:28:00.000Z",
      },
      {
        id: "export-pro-expired",
        childId: "child-minh-01",
        storyId: "story-first-spark",
        storyTitle: "Hạt mầm đầu tiên",
        format: "pdf",
        status: "completed",
        progress: 100,
        fileName: "hat-mam-dau-tien.pdf",
        downloadUrl: "/mock-downloads/hat-mam-dau-tien.pdf",
        downloadExpiresAt: "2026-09-01T00:00:00.000Z",
        error: null,
        retryable: true,
        revision: 2,
        createdAt: "2026-08-28T09:20:00.000Z",
        updatedAt: "2026-08-28T09:42:00.000Z",
      },
      {
        id: "export-pro-failed",
        childId: "child-minh-02",
        storyId: "story-first-spark",
        storyTitle: "Hạt mầm đầu tiên",
        format: "video",
        status: "failed",
        progress: null,
        fileName: "hat-mam-dau-tien-video.mp4",
        downloadUrl: null,
        downloadExpiresAt: null,
        error: "Provider video tạm thời không phản hồi.",
        retryable: true,
        revision: 1,
        createdAt: "2026-09-17T13:20:00.000Z",
        updatedAt: "2026-09-17T13:24:00.000Z",
      },
    ],
    "user-parent-03": [],
  },
  exportUsage: {
    "user-parent-01": { used: 0 },
    "user-parent-02": { used: 4 },
    "user-parent-03": { used: 0 },
  },
  familyReports: {
    "user-parent-01": { available: false, status: "unavailable", reason: "Báo cáo học tập Family chỉ dành cho gói Family.", settings: null, lastReport: null, deliveryStatus: "not_configured" },
    "user-parent-02": { available: false, status: "unavailable", reason: "Báo cáo học tập Family chỉ dành cho gói Family.", settings: null, lastReport: null, deliveryStatus: "not_configured" },
    "user-parent-03": {
      available: true,
      status: "ready",
      reason: null,
      settings: { enabled: true, schedule: "monthly", timezone: "Asia/Ho_Chi_Minh", revision: 1 },
      lastReport: { period: "2026-08", status: "ready", generatedAt: "2026-09-01T08:00:00.000Z", expiresAt: "2026-10-01T00:00:00.000Z", fileName: "bao-cao-gia-dinh-2026-08.pdf" },
      deliveryStatus: "backend_owned",
    },
  },
  contentStatistics: {
    ranges: {
      "7d": { summary: { publishedStories: 1, draftStories: 1, totalReads: 42, completionRate: 68, activeReaders: 12 }, topStories: [{ id: "story-first-spark", title: "Hạt mầm đầu tiên", reads: 42, completionRate: 68, status: "published" }], trend: [{ label: "12/09", reads: 4 }, { label: "14/09", reads: 7 }, { label: "16/09", reads: 13 }, { label: "18/09", reads: 18 }], errors: [] },
      "30d": { summary: { publishedStories: 1, draftStories: 2, totalReads: 126, completionRate: 71, activeReaders: 29 }, topStories: [{ id: "story-first-spark", title: "Hạt mầm đầu tiên", reads: 126, completionRate: 71, status: "published" }], trend: [{ label: "20/08", reads: 18 }, { label: "27/08", reads: 29 }, { label: "03/09", reads: 35 }, { label: "10/09", reads: 44 }], errors: [] },
    },
  },
  adminStatistics: {
    ranges: {
      "7d": { summary: { activeUsers: 4, lockedUsers: 0, characters: 12, readingMinutes: 324 }, trend: [{ label: "12/09", users: 2, characters: 1, readingMinutes: 38 }, { label: "14/09", users: 3, characters: 2, readingMinutes: 61 }, { label: "16/09", users: 4, characters: 4, readingMinutes: 98 }, { label: "18/09", users: 4, characters: 5, readingMinutes: 127 }], errors: [] },
      "30d": { summary: { activeUsers: 4, lockedUsers: 0, characters: 37, readingMinutes: 1086 }, trend: [{ label: "20/08", users: 2, characters: 5, readingMinutes: 166 }, { label: "27/08", users: 3, characters: 8, readingMinutes: 231 }, { label: "03/09", users: 4, characters: 11, readingMinutes: 305 }, { label: "10/09", users: 4, characters: 13, readingMinutes: 384 }], errors: [] },
    },
  },
  auditEvents: [
    { id: "audit-01", actor: "admin@example.com", actorName: "Quản trị SketchTale", action: "report.resolved", targetType: "report", target: "Hạt mầm đầu tiên", status: "success", createdAt: "2026-09-18T08:30:00.000Z" },
    { id: "audit-02", actor: "admin@example.com", actorName: "Quản trị SketchTale", action: "permission.updated", targetType: "user", target: "An Phạm", status: "success", createdAt: "2026-09-17T10:10:00.000Z" },
    { id: "audit-03", actor: "admin@example.com", actorName: "Quản trị SketchTale", action: "monitoring.retry", targetType: "job", target: "asset-upload-previous", status: "success", createdAt: "2026-09-16T14:00:00.000Z" },
    { id: "audit-04", actor: "content@example.com", actorName: "An Phạm", action: "story.published", targetType: "story", target: "Hạt mầm đầu tiên", status: "success", createdAt: "2026-09-14T16:20:00.000Z" },
  ],
  reports: [
    { id: "report-01", status: "open", targetType: "story", targetId: "story-first-spark", targetTitle: "Hạt mầm đầu tiên", reason: "Hình ảnh chưa khớp với nội dung page.", evidence: "Page 2 có background khác với mô tả.", reporter: "parent.pro@example.com", assignee: null, notes: [], revision: 1, createdAt: "2026-09-14T08:00:00.000Z", updatedAt: "2026-09-14T08:00:00.000Z" },
    { id: "report-02", status: "under_review", targetType: "story", targetId: "story-first-spark", targetTitle: "Hạt mầm đầu tiên", reason: "Cần xem lại narration.", evidence: "Narration ở page 1 quá ngắn.", reporter: "parent@example.com", assignee: "admin@example.com", notes: [{ text: "Đã chuyển Content Manager kiểm tra.", author: "admin@example.com", createdAt: "2026-09-15T08:00:00.000Z" }], revision: 2, createdAt: "2026-09-13T08:00:00.000Z", updatedAt: "2026-09-15T08:00:00.000Z" },
  ],
  systemLimits: { maxAssetSizeMb: 5, maxStoryPages: 12, maxSlotsPerRole: 8, aiGenerationsPerMinute: 10, parentChildProfileLimit: 5, revision: 1, updatedAt: "2026-09-10T08:00:00.000Z" },
  restrictions: [
    { id: "restriction-01", type: "keyword", value: "bạo lực", scope: "story", status: "active", reason: "Không phù hợp độ tuổi 6–10", updatedAt: "2026-09-10T08:00:00.000Z" },
    { id: "restriction-02", type: "topic", value: "nội dung kinh dị", scope: "story", status: "active", reason: "Cần kiểm duyệt thủ công", updatedAt: "2026-09-10T08:00:00.000Z" },
  ],
  monitoring: [
    { id: "job-ai-01", type: "AI generation", status: "processing", progress: 68, target: "story-first-spark / page-2", usage: "3.2s", error: null, updatedAt: "2026-09-18T08:20:00.000Z" },
    { id: "job-ai-02", type: "Asset processing", status: "failed", progress: null, target: "asset-upload-previous", usage: "—", error: "Provider timeout", updatedAt: "2026-09-18T08:15:00.000Z" },
    { id: "job-ai-03", type: "AI generation", status: "completed", progress: 100, target: "story-first-spark / page-1", usage: "2.4s", error: null, updatedAt: "2026-09-17T08:20:00.000Z" },
  ],
  adminCatalogs: {
    prohibitedThemes: [
      { id: "demo-prohibited-1", name: "Chủ đề mô phỏng", description: "Dữ liệu minh họa tại máy.", action: 0, status: 2 },
    ],
    plans: [
      { id: "plan-free", code: "FREE", name: "Free", price: 0, childProfileLimit: 1, monthlyCreditLimit: 5, accessFullStories: false, canExportStory: false, durationDays: null, freeTrialDays: 0, isActive: true },
      { id: "plan-pro", code: "PRO", name: "Pro", price: 35000, childProfileLimit: 3, monthlyCreditLimit: 30, accessFullStories: true, canExportStory: true, durationDays: 30, freeTrialDays: 7, isActive: true },
      { id: "plan-family", code: "FAMILY", name: "Family", price: 89000, childProfileLimit: 5, monthlyCreditLimit: 100, accessFullStories: true, canExportStory: true, durationDays: 30, freeTrialDays: 0, isActive: true },
    ],
    credits: [
      { id: "credit-story-generation", featureKey: "story_generation", cost: 1, featureNameVi: "Tạo truyện", featureNameEn: "Story generation", isActive: true },
      { id: "credit-image-generation", featureKey: "image_generation", cost: 2, featureNameVi: "Tạo hình minh họa", featureNameEn: "Image generation", isActive: true },
      { id: "credit-story-export", featureKey: "story_export", cost: 3, featureNameVi: "Xuất truyện", featureNameEn: "Story export", isActive: true },
    ],
    themes: [
      { id: "theme-nature", name: "Thiên nhiên", description: "Cây cối, động vật và môi trường xung quanh.", status: "Active" },
      { id: "theme-family", name: "Gia đình", description: "Tình thân và những hoạt động cùng nhau.", status: "Active" },
      { id: "theme-discovery", name: "Khám phá", description: "Tò mò, học hỏi và trải nghiệm điều mới.", status: "Active" },
      { id: "theme-emotions", name: "Cảm xúc", description: "Nhận biết và chia sẻ cảm xúc.", status: "Active" },
    ],
  },
  assets: [
    {
      id: "asset-cover-meo",
      name: "meo-tren-trang-sach.webp",
      kind: "image",
      size: 248000,
      url: "/images/hero.webp",
      createdAt: "2026-09-05T08:00:00.000Z",
    },
    {
      id: "asset-seed-character",
      name: "nhan-vat-mam-xanh.webp",
      kind: "image",
      size: 182000,
      url: "/images/seed.webp",
      createdAt: "2026-09-06T08:00:00.000Z",
    },
    ...bobbyAssetFixtures,
    gardenGiftAudio,
  ],
  stories: [
    {
      id: "story-first-spark",
      title: "Hạt mầm đầu tiên",
      description: "Một chuyến đi nhỏ bắt đầu từ nét vẽ xanh non.",
      category: "Thiên nhiên",
      status: "published",
      coverAssetId: "asset-seed-character",
      pagesCount: 4,
      updatedAt: "2026-09-10T08:00:00.000Z",
      revision: 3,
      publishedVersionId: "version-seed-1",
      draftDirty: false,
      pages: [
        {
          id: "page-seed-1",
          order: 1,
          title: "Bắt đầu từ một hạt mầm",
          text: "Mầm xanh nằm im trong lòng đất, chờ một câu chuyện bắt đầu.",
          backgroundAssetId: "asset-seed-character",
          narration: "Mầm xanh nằm im trong lòng đất.",
        },
        {
          id: "page-seed-2",
          order: 2,
          title: "Khu vườn thức giấc",
          text: "Một giọt mưa chạm xuống. Cả khu vườn khẽ mở mắt.",
          backgroundAssetId: "asset-cover-meo",
          narration: "Một giọt mưa chạm xuống.",
        },
      ],
      roles: [
        {
          id: "role-seed",
          name: "Mầm xanh",
          custom: true,
          sensitive: false,
          defaultAssetId: "asset-seed-character",
          slots: [{ id: "slot-seed-1", pageId: "page-seed-1", x: 50, y: 55, scale: 1, flip: false, layer: 1 }],
        },
      ],
      vocabulary: [
        { id: "vocab-seed-1", pageId: "page-seed-1", word: "hạt mầm", meaning: "một hạt nhỏ có thể lớn thành cây", audioUrl: "" },
      ],
      quizzes: [
        { id: "quiz-seed-1", pageId: "page-seed-2", question: "Điều gì chạm xuống khu vườn?", options: ["Một giọt mưa", "Một chiếc lá", "Một ngôi sao"], correctIndex: 0, feedback: "Đúng rồi, một giọt mưa đã đánh thức khu vườn." },
      ],
      versions: [{ id: "version-seed-1", version: 1, publishedAt: "2026-09-10T08:00:00.000Z", revision: 2 }],
    },
    bobbyStoryFixture,
    gardenGiftStoryFixture,
    multiRoleStoryFixture,
  ],
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function readDatabase() {
  try {
    const storage = import.meta.env.VITE_LOCAL_STORY_LIBRARY === "true" ? localStorage : sessionStorage;
    const stored = storage.getItem(DATABASE_KEY);
    if (stored) return JSON.parse(stored);
  } catch {
    // Storage can be disabled in privacy mode; the in-memory seed is enough.
  }
  return clone(seedDatabase);
}

function writeDatabase(database) {
  try {
    const storage = import.meta.env.VITE_LOCAL_STORY_LIBRARY === "true" ? localStorage : sessionStorage;
    storage.setItem(DATABASE_KEY, JSON.stringify(database));
  } catch {
    // Keep the mock usable when storage is unavailable.
  }
}

function currentUser(database) {
  try {
    const stored = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    if (!stored) return null;
    const session = JSON.parse(stored);
    return database.users.find((user) => user.id === session.userId) ||
      (session.user?.id === session.userId ? session.user : null);
  } catch {
    return null;
  }
}

function requireUser(database) {
  const user = currentUser(database);
  if (!user) {
    throw new ApiError({
      status: 401,
      code: "SESSION_REQUIRED",
      message: "Phiên làm việc đã hết. Vui lòng đăng nhập lại.",
    });
  }
  if (user.status === "locked") {
    throw new ApiError({
      status: 423,
      code: "ACCOUNT_LOCKED",
      message: "Tài khoản đang bị khóa. Liên hệ quản trị viên để được hỗ trợ.",
    });
  }
  return user;
}

function requireParent(user) {
  if (user.role !== "parent") {
    throw new ApiError({
      status: 403,
      code: "FORBIDDEN",
      message: "Tài khoản này không có quyền truy cập khu vực Parent.",
    });
  }
}

function ensureParentEntitlement(database, user) {
  database.entitlements ||= {};
  const current = database.entitlements[user.id] || {};
  const plan = current.plan || user.plan || "Free";
  const defaultChildProfileLimit = { Free: 1, Pro: 3, Family: 5 }[plan] ?? 1;
  const entitlement = {
    ...current,
    plan,
    childProfileLimit: current.childProfileLimit === undefined ? defaultChildProfileLimit : current.childProfileLimit,
    usedChildProfiles: (database.children?.[user.id] || []).length,
    resetAt: current.resetAt ?? null,
    timezone: current.timezone || "Asia/Ho_Chi_Minh",
  };
  database.entitlements[user.id] = entitlement;
  return entitlement;
}

function requireRole(user, role, message) {
  if (user.role !== role) {
    throw new ApiError({ status: 403, code: "FORBIDDEN", message });
  }
}

function publicUser(user, actor) {
  const { id, email, name, role, plan, status, updatedAt } = user;
  const isSelf = actor?.id === id;
  const allowedActions = isSelf
    ? status === "locked" ? ["view", "unlock"] : ["view"]
    : ["view", "lock", "unlock", "change_role"];
  return { id, email, name, role, plan, status, updatedAt, revision: user.revision || 1, allowedActions };
}

function appendAuditEvent(database, { actor, action, targetType, target, status = "success", reason }) {
  database.auditEvents.unshift({
    id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    actor: actor.email,
    actorName: actor.name,
    action,
    targetType,
    target,
    status,
    ...(reason ? { reason } : {}),
    createdAt: new Date().toISOString(),
  });
}

function ensureContentCollections(database) {
  database.users.forEach((user) => {
    user.status ||= "active";
    user.revision ||= 1;
  });
  database.assets ||= clone(seedDatabase.assets);
  database.stories ||= clone(seedDatabase.stories);
  database.categories ||= clone(seedDatabase.categories);
  database.childSettings ||= clone(seedDatabase.childSettings);
  database.approvals ||= clone(seedDatabase.approvals);
  database.library ||= clone(seedDatabase.library);
  database.progress ||= clone(seedDatabase.progress);
  database.parentDashboards ||= clone(seedDatabase.parentDashboards);
  database.exports ||= clone(seedDatabase.exports);
  database.exportUsage ||= clone(seedDatabase.exportUsage);
  database.familyReports ||= clone(seedDatabase.familyReports);
  database.contentStatistics ||= clone(seedDatabase.contentStatistics);
  database.adminStatistics ||= clone(seedDatabase.adminStatistics);
  database.auditEvents ||= clone(seedDatabase.auditEvents);
  database.reports ||= clone(seedDatabase.reports);
  database.systemLimits ||= clone(seedDatabase.systemLimits);
  database.restrictions ||= clone(seedDatabase.restrictions);
  database.monitoring ||= clone(seedDatabase.monitoring);
  database.adminCatalogs ||= clone(seedDatabase.adminCatalogs);
  database.adminCatalogs.prohibitedThemes ||= clone(seedDatabase.adminCatalogs.prohibitedThemes);
  if (!database.stories.some((story) => story.id === multiRoleStoryFixture.id)) {
    database.stories.push(clone(multiRoleStoryFixture));
  }
  [...bobbyAssetFixtures, gardenGiftAudio].forEach((asset) => {
    if (!database.assets.some((item) => item.id === asset.id)) database.assets.push(clone(asset));
  });
  if (!database.stories.some((story) => story.id === bobbyStoryFixture.id)) {
    database.stories.push(clone(bobbyStoryFixture));
  }
  if (!database.stories.some((story) => story.id === gardenGiftStoryFixture.id)) {
    database.stories.push(clone(gardenGiftStoryFixture));
  }
  Object.values(database.children).flat().forEach((child) => {
    database.childSettings[child.id] ||= { readingTimeLimitMinutes: null, allowedCategories: [], revision: 1, updatedAt: new Date().toISOString() };
    database.approvals[child.id] ||= [];
    database.library[child.id] ||= [];
  });
  Object.values(database.approvals).flat().forEach((approval) => {
    if (!approval.sensitive) return;
    approval.permissionGranted ??= false;
    approval.permissionRevision ||= 1;
  });
}

function ownedChild(database, user, childId) {
  requireParent(user);
  const children = database.children[user.id] || [];
  const child = children.find((item) => item.id === childId);
  if (child) {
    if (child.linkStatus && child.linkStatus !== "active") {
      throw new ApiError({ status: 403, code: "RELATIONSHIP_INACTIVE", message: "Hồ sơ này chưa có quan hệ quản lý đang hoạt động." });
    }
    return child;
  }
  const belongsToAnotherAccount = Object.values(database.children).some((list) => list.some((item) => item.id === childId));
  throw new ApiError({ status: belongsToAnotherAccount ? 403 : 404, code: belongsToAnotherAccount ? "FORBIDDEN" : "NOT_FOUND", message: belongsToAnotherAccount ? "Hồ sơ này không thuộc tài khoản của bạn." : "Không tìm thấy hồ sơ bé." });
}

function validateChildSettings(body, categories) {
  const errors = {};
  const minutes = body?.readingTimeLimitMinutes;
  if (minutes !== null && (!Number.isInteger(minutes) || minutes < 0 || minutes > 180)) errors.readingTimeLimitMinutes = "Chọn số phút từ 0 đến 180 hoặc Không giới hạn.";
  if (!Array.isArray(body?.allowedCategories) || body.allowedCategories.some((category) => !categories.includes(category))) errors.allowedCategories = "Category không hợp lệ.";
  if (Object.keys(errors).length) fieldError("Cài đặt chưa hợp lệ.", errors);
}

function validateAsset(body) {
  const errors = {};
  const kind = body?.kind || "image";
  const allowed = kind === "audio"
    ? ["audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav", "audio/ogg", "audio/webm", "audio/mp4", "audio/aac"]
    : ["image/png", "image/jpeg", "image/webp", "image/gif"];
  const maxSize = kind === "audio" ? 25 * 1024 * 1024 : 5 * 1024 * 1024;
  if (!body?.name) errors.name = kind === "audio" ? "Chọn một file âm thanh." : "Chọn một file ảnh.";
  if (body?.mimeType && !allowed.includes(body.mimeType)) errors.mimeType = kind === "audio" ? "Định dạng âm thanh chưa được hỗ trợ." : "Chỉ hỗ trợ PNG, JPG, WEBP hoặc GIF.";
  if (!Number.isFinite(Number(body?.size)) || Number(body.size) <= 0) errors.size = "Kích thước asset chưa hợp lệ.";
  if (Number(body?.size) > maxSize) errors.size = kind === "audio" ? "File âm thanh tối đa 25MB." : "File ảnh tối đa 5MB.";
  if (Object.keys(errors).length) fieldError("Asset chưa hợp lệ.", errors);
}

function validateStory(body) {
  const errors = {};
  if (!body?.title?.trim()) errors.title = "Nhập tên truyện.";
  else if (body.title.trim().length > 80) errors.title = "Tên truyện tối đa 80 ký tự.";
  if (!body?.category?.trim()) errors.category = "Chọn một category.";
  if (Object.keys(errors).length) fieldError("Story chưa đủ thông tin.", errors);
}

function ensureStoryShape(story) {
  story.pages ||= [];
  story.roles ||= [];
  story.vocabulary ||= [];
  story.quizzes ||= [];
  story.versions ||= [];
  story.revision ||= 1;
  if (story.status === "published" && story.versions.length && !story.publishedVersionId) {
    story.publishedVersionId = story.versions.at(-1).id;
  }
  story.versions = story.versions.map((version) => version.snapshot ? version : { ...version, snapshot: storySnapshot(story) });
  story.draftDirty ||= false;
  story.pagesCount = story.pages.length;
  return story;
}

function storyResponse(story) {
  return clone(ensureStoryShape(story));
}

function findStory(database, storyId) {
  const index = database.stories.findIndex((story) => story.id === storyId);
  if (index < 0) throw new ApiError({ status: 404, code: "NOT_FOUND", message: "Không tìm thấy story." });
  return { story: ensureStoryShape(database.stories[index]), index };
}

function mutationPayload(body = {}) {
  const { revision: _revision, ...payload } = body || {};
  return payload;
}

function assertStoryRevision(story, expectedRevision) {
  if (expectedRevision === undefined || expectedRevision === null || expectedRevision === "") {
    fieldError("Thiếu phiên bản truyện.", { revision: "Tải lại truyện trước khi lưu thay đổi." });
  }
  if (Number(expectedRevision) !== Number(story.revision)) {
    throw new ApiError({ status: 409, code: "REVISION_CONFLICT", message: "Story đã có thay đổi mới. Tải lại bản mới nhất trước khi lưu." });
  }
}

function storyMutation(story, { expectedRevision, publishing = false, trackDraft = true } = {}) {
  assertStoryRevision(story, expectedRevision);
  story.revision = (story.revision || 1) + 1;
  story.updatedAt = new Date().toISOString();
  story.pagesCount = story.pages?.length || 0;
  if (trackDraft && story.publishedVersionId && !publishing) story.draftDirty = true;
}

function storySnapshot(story) {
  return clone({
    title: story.title,
    description: story.description,
    category: story.category,
    coverAssetId: story.coverAssetId,
    pages: story.pages,
    roles: story.roles,
    vocabulary: story.vocabulary,
    quizzes: story.quizzes,
    revision: story.revision,
  });
}

function removeSlotReferences(story, slotIds) {
  const removed = new Set(slotIds);
  story.pages.forEach((page) => {
    page.sequence = (page.sequence || []).filter((action) => !removed.has(action.slotId));
    page.animationClips = (page.animationClips || []).filter((clip) => !removed.has(clip.targetId));
  });
}

function validatePage(body) {
  const errors = {};
  (body?.audioTracks || []).forEach((track, index) => {
    if (!track?.assetId) errors[`audioTracks.${index}.assetId`] = "Chọn tệp âm thanh.";
    if (!Number.isFinite(Number(track?.startMs || 0)) || Number(track?.startMs || 0) < 0) errors[`audioTracks.${index}.startMs`] = "Thời điểm bắt đầu phải từ 0 trở lên.";
    if (track?.durationMs !== undefined && (!Number.isFinite(Number(track.durationMs)) || Number(track.durationMs) <= 0)) errors[`audioTracks.${index}.durationMs`] = "Thời lượng phải lớn hơn 0.";
    if (track?.volume !== undefined && (!Number.isFinite(Number(track.volume)) || Number(track.volume) < 0 || Number(track.volume) > 1)) errors[`audioTracks.${index}.volume`] = "Âm lượng phải từ 0 đến 1.";
  });
  (body?.animationClips || []).forEach((clip, index) => {
    if (!clip?.id || !clip.targetId) errors[`animationClips.${index}.targetId`] = "Clip cần có ID và đối tượng đích.";
    if (!["preset", "keyframes", "path"].includes(clip.kind)) errors[`animationClips.${index}.kind`] = "Loại chuyển động chưa được hỗ trợ.";
    if (!Number.isFinite(Number(clip.startMs)) || Number(clip.startMs) < 0 || !Number.isFinite(Number(clip.durationMs)) || Number(clip.durationMs) <= 0) errors[`animationClips.${index}.timing`] = "Thời điểm và thời lượng chuyển động chưa hợp lệ.";
  });
  if (Object.keys(errors).length) fieldError("Trang chưa đủ thông tin.", errors);
}

const ANIMATION_PRESETS = new Set(["appear", "move", "jump", "spin", "walk"]);
const PRESET_PROPERTIES = { appear: ["opacity", "scale"], move: ["x"], jump: ["y"], spin: ["rotation"], walk: ["y"] };

function animationClipIntervals(clip) {
  const start = Number(clip.startMs || 0);
  const end = start + Number(clip.durationMs || 0);
  if (clip.kind === "path") return [["x", start, end], ["y", start, end]];
  if (clip.kind === "preset") return (PRESET_PROPERTIES[clip.preset] || []).map((property) => [property, start, end]);
  if (clip.kind !== "keyframes") return [];
  return ["x", "y", "scale", "rotation", "opacity"].flatMap((property) => {
    const times = (clip.keyframes || []).filter((frame) => frame[property] !== undefined).map((frame) => Number(frame.timeMs)).filter(Number.isFinite).sort((left, right) => left - right);
    return times.length ? [[property, start + times[0], end]] : [];
  });
}

function validateRole(body) {
  if (!body?.name?.trim()) fieldError("Vai chưa đủ thông tin.", { name: "Nhập tên vai." });
}

function validateVocabulary(body, story, existingVocabulary = null) {
  const errors = {};
  if (typeof body?.word !== "string" || !body.word.trim()) errors.word = "Nhập từ vựng.";
  if (typeof body?.meaning !== "string" || !body.meaning.trim()) errors.meaning = "Nhập nghĩa của từ.";
  if (!body?.pageId) errors.pageId = "Chọn trang chứa từ vựng.";
  else if (story && !story.pages.some((page) => page.id === body.pageId)) errors.pageId = "Trang đã chọn không còn trong truyện. Hãy chọn lại trang.";
  else if (story && typeof body?.word === "string" && body.word.trim()) {
    const page = story.pages.find((item) => item.id === body.pageId);
    const wordChanged = !existingVocabulary
      || existingVocabulary.pageId !== body.pageId
      || !vocabularyWordsEqualIgnoreCase(body.word, existingVocabulary.word);
    if (wordChanged) {
      const rawText = page?.rawText ?? page?.RawText ?? page?.text ?? "";
      if (typeof rawText !== "string" || !rawText.trim()) errors.word = "Trang chưa có nội dung văn bản (RawText), không thể lưu từ vựng.";
      else if (!vocabularyAppearsInRawText(body.word, rawText)) errors.word = `Từ vựng '${body.word.trim()}' phải xuất hiện trong nội dung văn bản của trang truyện.`;
    }
  }
  if (Object.keys(errors).length) fieldError("Từ vựng chưa đủ thông tin.", errors);
}

function validateQuiz(body, story) {
  const errors = {};
  if (!body?.question?.trim()) errors.question = "Nhập câu hỏi.";
  if (!Array.isArray(body?.options) || body.options.length < 2 || body.options.some((option) => !option?.trim())) errors.options = "Cần ít nhất hai đáp án không rỗng.";
  if (!Number.isInteger(body?.correctIndex) || body.correctIndex < 0 || body.correctIndex >= (body?.options?.length || 0)) errors.correctIndex = "Chọn đúng một đáp án.";
  if (!body?.pageId) errors.pageId = "Chọn trang chứa quiz.";
  else if (story && !story.pages.some((page) => page.id === body.pageId)) errors.pageId = "Trang đã chọn không còn trong truyện. Hãy chọn lại trang.";
  if (Object.keys(errors).length) fieldError("Quiz chưa đủ thông tin.", errors);
}

function validateForPublish(story, database) {
  const errors = {};
  if (!story.title?.trim()) errors.title = "Story cần có tên.";
  if (!story.category?.trim()) errors.category = "Story cần có category.";
  if (!story.pages?.length) errors.pages = "Story cần ít nhất một trang.";
  story.pages?.forEach((page, index) => {
    if (!page.text?.trim()) errors[`pages.${index}.text`] = `Trang ${index + 1} chưa có nội dung.`;
    page.audioTracks?.forEach((track, trackIndex) => {
      const asset = database.assets.find((item) => item.id === track.assetId && item.kind === "audio");
      if (!asset) errors[`pages.${index}.audioTracks.${trackIndex}.assetId`] = `Trang ${index + 1} có audio không còn trong thư viện.`;
      if (!Number.isFinite(Number(track.startMs || 0)) || Number(track.startMs || 0) < 0 || (track.durationMs !== undefined && (!Number.isFinite(Number(track.durationMs)) || Number(track.durationMs) <= 0)) || (track.volume !== undefined && (!Number.isFinite(Number(track.volume)) || Number(track.volume) < 0 || Number(track.volume) > 1))) errors[`pages.${index}.audioTracks.${trackIndex}`] = `Trang ${index + 1} có audio với thời điểm, thời lượng hoặc âm lượng không hợp lệ.`;
      if (asset?.duration > 0 && Number(track.durationMs) > asset.duration * 1000 + 1) errors[`pages.${index}.audioTracks.${trackIndex}.durationMs`] = `Trang ${index + 1} có đoạn âm thanh vượt quá thời lượng tệp.`;
    });
    const pageSlots = story.roles?.flatMap((role) => (role.slots || []).filter((slot) => slot.pageId === page.id)) || [];
    const slotIds = new Set(pageSlots.map((slot) => slot.id));
    const clips = page.animationClips || [];
    const seenClipIds = new Set();
    clips.forEach((clip, clipIndex) => {
      const path = `pages.${index}.animationClips.${clipIndex}`;
      if (!slotIds.has(clip.targetId)) errors[`${path}.targetId`] = `Trang ${index + 1} có chuyển động gắn với nhân vật không còn trên trang.`;
      if (seenClipIds.has(clip.id)) errors[`${path}.id`] = `Trang ${index + 1} có ID chuyển động bị lặp.`;
      seenClipIds.add(clip.id);
      if (!Number.isFinite(Number(clip.startMs)) || Number(clip.startMs) < 0 || !Number.isFinite(Number(clip.durationMs)) || Number(clip.durationMs) <= 0) errors[`${path}.timing`] = `Trang ${index + 1} có thời điểm hoặc thời lượng chuyển động không hợp lệ.`;
      if (clip.kind === "preset" && !ANIMATION_PRESETS.has(clip.preset)) errors[`${path}.preset`] = `Trang ${index + 1} có preset chuyển động không được hỗ trợ.`;
      if (clip.easing !== undefined && !["linear", "ease-in", "ease-out", "ease-in-out"].includes(clip.easing)) errors[`${path}.easing`] = `Trang ${index + 1} có easing không hợp lệ.`;
      if (clip.kind === "path" && ((clip.points || []).length < 2 || clip.points.some((point) => !Number.isFinite(Number(point.x)) || !Number.isFinite(Number(point.y)) || Number(point.x) < 0 || Number(point.x) > 100 || Number(point.y) < 0 || Number(point.y) > 100))) errors[`${path}.points`] = `Trang ${index + 1} có đường đi không hợp lệ.`;
      if (clip.kind === "keyframes") {
        const frames = clip.keyframes || [];
        const frameTimes = new Set();
        frames.forEach((frame, frameIndex) => {
          const time = Number(frame.timeMs);
          if (!Number.isFinite(time) || time < 0 || time > Number(clip.durationMs) || frameTimes.has(time)) errors[`${path}.keyframes.${frameIndex}.timeMs`] = `Trang ${index + 1} có keyframe trùng hoặc nằm ngoài clip.`;
          frameTimes.add(time);
          for (const property of ["x", "y", "scale", "rotation", "opacity"]) {
            if (frame[property] === undefined) continue;
            const value = Number(frame[property]);
            const invalid = !Number.isFinite(value) || ((property === "x" || property === "y") && (value < 0 || value > 100)) || (property === "scale" && (value <= 0 || value > 5)) || (property === "rotation" && Math.abs(value) > 3600) || (property === "opacity" && (value < 0 || value > 1));
            if (invalid) errors[`${path}.keyframes.${frameIndex}.${property}`] = `Trang ${index + 1} có giá trị ${property} không hợp lệ.`;
          }
        });
      }
    });
    for (let leftIndex = 0; leftIndex < clips.length; leftIndex += 1) {
      for (let rightIndex = leftIndex + 1; rightIndex < clips.length; rightIndex += 1) {
        const left = clips[leftIndex]; const right = clips[rightIndex];
        if (left.targetId !== right.targetId) continue;
        const conflict = animationClipIntervals(left).some(([leftProperty, leftStart, leftEnd]) => animationClipIntervals(right).some(([rightProperty, rightStart, rightEnd]) => leftProperty === rightProperty && leftStart < rightEnd && rightStart < leftEnd));
        if (conflict) errors[`pages.${index}.animationClips.${rightIndex}`] = `Trang ${index + 1} có hai clip chồng nhau trên cùng thuộc tính.`;
      }
    }
  });
  story.roles?.forEach((role, index) => {
    const slotPages = new Set();
    role.slots?.forEach((slot, slotIndex) => {
      if (!story.pages.some((page) => page.id === slot.pageId)) errors[`roles.${index}.slots.${slotIndex}.pageId`] = "Vị trí nhân vật trỏ tới trang không còn trong truyện.";
      if (slotPages.has(slot.pageId)) errors[`roles.${index}.slots.${slotIndex}.pageId`] = "Một nhân vật chỉ được đặt một lần trên cùng trang.";
      slotPages.add(slot.pageId);
      if (slot.x < 0 || slot.x > 100 || slot.y < 0 || slot.y > 100 || !Number.isFinite(Number(slot.scale || 1)) || Number(slot.scale || 1) <= 0 || Number(slot.scale || 1) > 5 || !Number.isFinite(Number(slot.rotation || 0)) || Math.abs(Number(slot.rotation || 0)) > 3600) errors[`roles.${index}.slots.${slotIndex}`] = "Tọa độ, kích thước hoặc góc xoay của slot chưa hợp lệ.";
    });
  });
  story.pages?.forEach((page, pageIndex) => page.sequence?.forEach((action, actionIndex) => {
    const hasSlot = story.roles?.some((role) => role.slots?.some((slot) => slot.id === action.slotId && slot.pageId === page.id));
    if (!hasSlot) errors[`pages.${pageIndex}.sequence.${actionIndex}.slotId`] = `Trang ${pageIndex + 1} có hoạt động thiếu nhân vật.`;
  }));
  story.quizzes?.forEach((quiz, index) => {
    if (!Number.isInteger(quiz.correctIndex)) errors[`quizzes.${index}.correctIndex`] = "Quiz cần có một đáp án đúng.";
  });
  return errors;
}

function validateProhibitedTheme(item) {
  const errors = {};
  if (typeof item?.name !== "string" || !item.name.trim()) errors.name = "Nhập tên chủ đề.";
  if (item?.description != null && typeof item.description !== "string") errors.description = "Mô tả phải là văn bản.";
  if (![0, 1].includes(item?.action)) errors.action = "Chọn hành động xử lý.";
  if (![0, 1, 2, 3, 4].includes(item?.status)) errors.status = "Chọn trạng thái hợp lệ.";
  if (Object.keys(errors).length) fieldError("Chủ đề cấm không hợp lệ.", errors);
}

function fieldError(message, fieldErrors) {
  throw new ApiError({
    status: 422,
    code: "VALIDATION_ERROR",
    message,
    fieldErrors,
  });
}

function validateChild(body) {
  if (!body?.displayName?.trim()) {
    fieldError("Hồ sơ chưa đủ thông tin.", {
      displayName: "Nhập tên hiển thị cho bé.",
    });
  }
  if (body.displayName.trim().length > 40) {
    fieldError("Tên hiển thị quá dài.", {
      displayName: "Tên bé tối đa 40 ký tự.",
    });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(body.birthDate || "")) {
    fieldError("Ngày sinh chưa đúng.", {
      birthDate: "Chọn ngày sinh hợp lệ.",
    });
  }
}

function delay(signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, 160);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new DOMException("Request aborted", "AbortError"));
      },
      { once: true },
    );
  });
}

function childResponse(child) {
  return { ...child, linkStatus: child.linkStatus || "active" };
}

function exportQuota(database, user) {
  const entitlement = database.entitlements[user.id] || { plan: user.plan };
  const timezone = entitlement.timezone || "Asia/Ho_Chi_Minh";
  let year;
  let month;
  try {
    const parts = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "2-digit", timeZone: timezone }).formatToParts(new Date());
    year = parts.find((part) => part.type === "year")?.value;
    month = parts.find((part) => part.type === "month")?.value;
  } catch {
    const parts = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "2-digit", timeZone: "Asia/Ho_Chi_Minh" }).formatToParts(new Date());
    year = parts.find((part) => part.type === "year")?.value;
    month = parts.find((part) => part.type === "month")?.value;
  }
  const usage = database.exportUsage[user.id] ||= { used: 0 };
  const periodKey = `${year}-${month}`;
  const periodChanged = !usage.periodKey || usage.periodKey !== periodKey;
  if (usage.periodKey && usage.periodKey !== periodKey) usage.used = 0;
  usage.periodKey = periodKey;
  if (periodChanged) writeDatabase(database);
  const used = usage.used || 0;
  const limit = entitlement.plan === "Family" ? null : entitlement.plan === "Pro" ? 5 : 0;
  return {
    plan: entitlement.plan,
    used,
    limit,
    remaining: limit === null ? null : Math.max(0, limit - used),
    resetAt: entitlement.resetAt || null,
    timezone,
  };
}

function ownedExport(database, user, exportId) {
  requireParent(user);
  const items = database.exports[user.id] || [];
  const item = items.find((candidate) => candidate.id === exportId);
  if (!item) throw new ApiError({ status: 404, code: "NOT_FOUND", message: "Không tìm thấy yêu cầu export." });
  return item;
}

function exportIsExpired(item) {
  return Boolean(item.downloadExpiresAt && new Date(item.downloadExpiresAt).getTime() <= Date.now());
}

export async function mockRequest({ path, method = "GET", body, signal }) {
  await delay(signal);
  const database = readDatabase();

  if (path === "/auth/login" && method === "POST") {
    const email = body?.email?.trim().toLowerCase();
    const user = database.users.find((candidate) => candidate.email === email);
    if (!user || database.passwords[email] !== body?.password) {
      throw new ApiError({
        status: 401,
        code: "INVALID_CREDENTIALS",
        message: "Email hoặc mật khẩu chưa đúng.",
      });
    }
    if (user.status === "locked") {
      throw new ApiError({
        status: 423,
        code: "ACCOUNT_LOCKED",
        message: "Tài khoản đang bị khóa. Liên hệ quản trị viên để được hỗ trợ.",
      });
    }
    return { user: clone(user), token: `mock-${user.id}` };
  }

  if (path === "/auth/me" && method === "GET") {
    const user = requireUser(database);
    return { user: clone(user) };
  }

  if (path === "/auth/logout" && method === "POST") return { ok: true };

  const user = requireUser(database);
  ensureContentCollections(database);

  const queryString = path.includes("?") ? path.slice(path.indexOf("?") + 1) : "";
  const pathname = path.split("?", 1)[0];

  const catalogRoute = [
    { path: "/prohibited-themes", key: "prohibitedThemes", label: "chủ đề cấm", required: ["name", "action", "status"] },
    { path: "/subscription-plans", key: "plans", label: "gói sử dụng", required: ["name", "code", "price", "childProfileLimit", "monthlyCreditLimit", "accessFullStories", "canExportStory", "isActive"] },
    { path: "/credit-costs", key: "credits", label: "chi phí credit", required: ["featureKey", "cost", "featureNameVi", "featureNameEn", "isActive"] },
    { path: "/education-themes", key: "themes", label: "chủ đề giáo dục", required: ["name"] },
  ].find((item) => pathname === item.path || pathname.startsWith(`${item.path}/`));
  if (catalogRoute) {
    requireRole(user, "admin", "Chỉ quản trị viên mới có thể quản lý danh mục hệ thống.");
    const entries = database.adminCatalogs[catalogRoute.key];
    const id = pathname === catalogRoute.path ? null : decodeURIComponent(pathname.slice(catalogRoute.path.length + 1));
    if (!id && method === "GET") return clone(entries);
    if (!id && method === "POST") {
      const errors = {};
      if (catalogRoute.key === "prohibitedThemes") validateProhibitedTheme(body);
      catalogRoute.required.forEach((key) => {
        if (body?.[key] === undefined || body[key] === null || body[key] === "") errors[key] = "Trường này không được để trống.";
      });
      if (catalogRoute.key === "plans" && (!Number.isFinite(body?.price) || body.price < 0)) errors.price = "Giá phải là số không âm.";
      if (catalogRoute.key === "plans" && (![body?.childProfileLimit, body?.monthlyCreditLimit].every((value) => Number.isInteger(value) && value >= 0))) errors.childProfileLimit = "Giới hạn phải là số nguyên không âm.";
      if (catalogRoute.key === "credits" && (!Number.isInteger(body?.cost) || body.cost < 0)) errors.cost = "Chi phí phải là số nguyên không âm.";
      const uniqueKey = catalogRoute.key === "plans" ? "code" : catalogRoute.key === "credits" ? "featureKey" : "name";
      const value = String(body?.[uniqueKey] || "").trim().toLocaleLowerCase("vi");
      if (value && entries.some((entry) => String(entry[uniqueKey] || "").trim().toLocaleLowerCase("vi") === value)) errors[uniqueKey] = "Giá trị này đã tồn tại.";
      if (Object.keys(errors).length) fieldError(`Không thể tạo ${catalogRoute.label}.`, errors);
      const item = { ...clone(body), id: `${catalogRoute.key}-${Date.now()}`, createdAt: new Date().toISOString() };
      entries.unshift(item);
      if (catalogRoute.key === "themes") database.categories = entries.filter((entry) => String(entry.status).toLowerCase() !== "inactive").map((entry) => entry.name);
      appendAuditEvent(database, { actor: user, action: `${catalogRoute.key}.created`, targetType: catalogRoute.key, target: body.name || body.featureNameVi || body.code || body.featureKey });
      writeDatabase(database);
      return clone(item);
    }
    const index = entries.findIndex((entry) => entry.id === id);
    if (index < 0) throw new ApiError({ status: 404, code: "NOT_FOUND", message: `Không tìm thấy ${catalogRoute.label}.` });
    if (method === "GET") return clone(entries[index]);
    if (method === "PATCH") {
      const next = { ...entries[index], ...clone(body), id };
      if (catalogRoute.key === "prohibitedThemes") validateProhibitedTheme(next);
      const previousName = entries[index].name;
      const uniqueKey = catalogRoute.key === "plans" ? "code" : catalogRoute.key === "credits" ? "featureKey" : "name";
      const value = String(next[uniqueKey] || "").trim().toLocaleLowerCase("vi");
      if (value && entries.some((entry, entryIndex) => entryIndex !== index && String(entry[uniqueKey] || "").trim().toLocaleLowerCase("vi") === value)) fieldError("Giá trị này đã tồn tại.", { [uniqueKey]: "Nhập một giá trị duy nhất." });
      if (catalogRoute.key === "plans" && (!Number.isFinite(next.price) || next.price < 0)) fieldError("Giá chưa hợp lệ.", { price: "Giá phải là số không âm." });
      if (catalogRoute.key === "credits" && (!Number.isInteger(next.cost) || next.cost < 0)) fieldError("Chi phí chưa hợp lệ.", { cost: "Chi phí phải là số nguyên không âm." });
      entries[index] = { ...next, updatedAt: new Date().toISOString() };
      if (catalogRoute.key === "themes") {
        database.categories = entries.filter((entry) => String(entry.status).toLowerCase() !== "inactive").map((entry) => entry.name);
        if (previousName && previousName !== entries[index].name) database.stories.forEach((story) => { if (story.category === previousName) story.category = entries[index].name; });
      }
      appendAuditEvent(database, { actor: user, action: `${catalogRoute.key}.updated`, targetType: catalogRoute.key, target: entries[index].name || entries[index].featureNameVi || entries[index].code || entries[index].featureKey });
      writeDatabase(database);
      return clone(entries[index]);
    }
    if (method === "DELETE") {
      if (catalogRoute.key === "plans" && database.users.some((candidate) => candidate.plan === entries[index].name || candidate.plan === entries[index].code)) throw new ApiError({ status: 409, code: "RESOURCE_IN_USE", message: "Không thể xóa gói đang được tài khoản sử dụng." });
      if (catalogRoute.key === "themes" && database.stories.some((story) => story.category === entries[index].name)) throw new ApiError({ status: 409, code: "RESOURCE_IN_USE", message: "Không thể xóa chủ đề đang được truyện sử dụng." });
      if (catalogRoute.key === "prohibitedThemes") {
        entries[index] = { ...entries[index], status: 3, updatedAt: new Date().toISOString() };
        appendAuditEvent(database, { actor: user, action: "prohibitedThemes.deleted", targetType: catalogRoute.key, target: entries[index].name });
        writeDatabase(database);
        return { ok: true };
      }
      const [removed] = entries.splice(index, 1);
      if (catalogRoute.key === "themes") database.categories = entries.filter((entry) => String(entry.status).toLowerCase() !== "inactive").map((entry) => entry.name);
      appendAuditEvent(database, { actor: user, action: `${catalogRoute.key}.deleted`, targetType: catalogRoute.key, target: removed.name || removed.featureNameVi || removed.code || removed.featureKey });
      writeDatabase(database);
      return { ok: true };
    }
  }
  if (pathname === "/admin/users" && method === "GET") {
    requireRole(user, "admin", "Chỉ quản trị viên mới có thể xem tài khoản.");
    const params = new URLSearchParams(queryString);
    const search = params.get("search")?.toLowerCase() || "";
    const role = params.get("role") || "all";
    const status = params.get("status") || "all";
    const page = Math.max(1, Number(params.get("page") || 1));
    const pageSize = Math.min(50, Math.max(1, Number(params.get("pageSize") || 10)));
    const sort = params.get("sort") || "name_asc";
    const items = database.users
      .filter((candidate) => !search || `${candidate.name} ${candidate.email}`.toLowerCase().includes(search))
      .filter((candidate) => role === "all" || candidate.role === role)
      .filter((candidate) => status === "all" || candidate.status === status)
      .sort((left, right) => sort === "email_asc" ? left.email.localeCompare(right.email) : compareNames(left.name, right.name) || compareNames(left.id, right.id));
    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    return { items: items.slice((page - 1) * pageSize, page * pageSize).map((item) => publicUser(item, user)), total, page, pageSize, totalPages };
  }

  const adminUserMatch = pathname.match(/^\/admin\/users\/([^/]+)$/);
  if (adminUserMatch) {
    requireRole(user, "admin", "Chỉ quản trị viên mới có thể quản lý tài khoản.");
    const targetIndex = database.users.findIndex((candidate) => candidate.id === adminUserMatch[1]);
    if (targetIndex < 0) throw new ApiError({ status: 404, code: "NOT_FOUND", message: "Không tìm thấy tài khoản." });
    if (method === "GET") return publicUser(database.users[targetIndex], user);
    if (method === "PATCH") {
      if (database.users[targetIndex].id === user.id && body?.status === "locked") {
        throw new ApiError({ status: 409, code: "SELF_LOCK_NOT_ALLOWED", message: "Không thể tự khóa tài khoản quản trị đang đăng nhập." });
      }
      if (!["active", "locked"].includes(body?.status)) {
        fieldError("Trạng thái tài khoản chưa hợp lệ.", { status: "Chọn trạng thái active hoặc locked." });
      }
      const target = database.users[targetIndex];
      if (body?.revision === undefined) fieldError("Thiếu phiên bản tài khoản.", { revision: "Tải lại tài khoản trước khi thao tác." });
      if (body.revision !== target.revision) {
        throw new ApiError({ status: 409, code: "REVISION_CONFLICT", message: "Tài khoản đã được cập nhật. Hãy tải lại trước khi thao tác." });
      }
      if (body.status === "locked" && target.role === "admin" && target.status === "active" && database.users.filter((candidate) => candidate.role === "admin" && candidate.status === "active").length <= 1) {
        throw new ApiError({ status: 409, code: "LAST_ADMIN_NOT_ALLOWED", message: "Không thể khóa admin đang hoạt động cuối cùng." });
      }
      database.users[targetIndex] = { ...target, status: body.status, revision: (target.revision || 1) + 1, updatedAt: new Date().toISOString() };
      appendAuditEvent(database, { actor: user, action: body.status === "locked" ? "user.locked" : "user.unlocked", targetType: "user", target: target.email, reason: body.reason });
      writeDatabase(database);
      return publicUser(database.users[targetIndex], user);
    }
  }

  if (pathname === "/admin/reports" && method === "GET") {
    requireRole(user, "admin", "Chỉ quản trị viên mới có thể xem báo cáo.");
    const params = new URLSearchParams(queryString);
    const status = params.get("status") || "all";
    const search = params.get("search")?.toLowerCase() || "";
    const sort = params.get("sort") || "updated_desc";
    const page = Math.max(1, Number(params.get("page") || 1));
    const pageSize = Math.min(50, Math.max(1, Number(params.get("pageSize") || 10)));
    const items = database.reports
      .filter((report) => (status === "all" || report.status === status) && (!search || `${report.targetTitle} ${report.reason} ${report.reporter}`.toLowerCase().includes(search)))
      .sort((left, right) => {
        if (sort === "created_asc") return new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime();
        const priority = { open: 0, under_review: 1, rejected: 2, resolved: 3 };
        return (priority[left.status] ?? 9) - (priority[right.status] ?? 9) || new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime();
      });
    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    return { items: items.slice((page - 1) * pageSize, page * pageSize).map(clone), total, page, pageSize, totalPages };
  }

  const reportMatch = pathname.match(/^\/admin\/reports\/([^/]+)$/);
  if (reportMatch) {
    requireRole(user, "admin", "Chỉ quản trị viên mới có thể xử lý báo cáo.");
    const reportIndex = database.reports.findIndex((report) => report.id === reportMatch[1]);
    if (reportIndex < 0) throw new ApiError({ status: 404, code: "NOT_FOUND", message: "Không tìm thấy báo cáo." });
    if (method === "GET") {
      const report = database.reports[reportIndex];
      const allowedActions = { open: ["start_review"], under_review: ["resolve", "reject"], resolved: ["reopen"], rejected: ["reopen"] }[report.status] || [];
      return { ...clone(report), allowedActions };
    }
    if (method === "PATCH") {
      const report = database.reports[reportIndex];
      if (body?.revision === undefined) fieldError("Thiếu phiên bản báo cáo.", { revision: "Tải lại báo cáo trước khi xử lý." });
      if (body.revision !== report.revision) throw new ApiError({ status: 409, code: "REVISION_CONFLICT", message: "Báo cáo đã được cập nhật. Hãy tải lại trước khi xử lý." });
      const nextStatus = { start_review: "under_review", resolve: "resolved", reject: "rejected", reopen: "open" }[body?.action];
      if (!nextStatus) fieldError("Thao tác báo cáo chưa hợp lệ.", { action: "Chọn thao tác được phép." });
      const allowedActions = {
        open: ["start_review"],
        under_review: ["resolve", "reject"],
        resolved: ["reopen"],
        rejected: ["reopen"],
      }[report.status] || [];
      if (!allowedActions.includes(body.action)) {
        throw new ApiError({ status: 422, code: "INVALID_REPORT_TRANSITION", message: "Trạng thái hiện tại không cho phép thao tác này." });
      }
      report.status = nextStatus;
      report.assignee = user.email;
      if (body.note?.trim()) report.notes = [...(report.notes || []), { text: body.note.trim(), author: user.email, createdAt: new Date().toISOString() }];
      report.revision += 1;
      report.updatedAt = new Date().toISOString();
      appendAuditEvent(database, { actor: user, action: `report.${nextStatus}`, targetType: "report", target: report.targetTitle, reason: body.note });
      writeDatabase(database);
      return clone(report);
    }
  }

  if (pathname === "/admin/permissions" && method === "GET") {
    requireRole(user, "admin", "Chỉ quản trị viên mới có thể xem permission.");
    return { users: database.users.map((item) => publicUser(item, user)), roles: ["parent", "content_manager", "admin"], roleCatalog: ["parent", "content_manager", "admin"] };
  }

  const permissionMatch = pathname.match(/^\/admin\/permissions\/([^/]+)$/);
  if (permissionMatch && method === "PATCH") {
    requireRole(user, "admin", "Chỉ quản trị viên mới có thể sửa permission.");
    const index = database.users.findIndex((candidate) => candidate.id === permissionMatch[1]);
    if (index < 0) throw new ApiError({ status: 404, code: "NOT_FOUND", message: "Không tìm thấy tài khoản." });
    if (database.users[index].id === user.id) throw new ApiError({ status: 409, code: "SELF_ROLE_CHANGE_NOT_ALLOWED", message: "Không thể tự đổi role của tài khoản đang đăng nhập." });
    if (!["parent", "child", "content_manager", "admin"].includes(body?.role)) fieldError("Role chưa hợp lệ.", { role: "Chọn role được server hỗ trợ." });
    if (database.users[index].role === "admin" && database.users[index].status === "active" && body.role !== "admin" && database.users.filter((candidate) => candidate.role === "admin" && candidate.status === "active").length <= 1) throw new ApiError({ status: 409, code: "LAST_ADMIN_NOT_ALLOWED", message: "Không thể hạ role của admin đang hoạt động cuối cùng." });
    const target = database.users[index];
    if (body?.revision === undefined) fieldError("Thiếu phiên bản quyền.", { revision: "Tải lại quyền trước khi lưu." });
    if (body.revision !== target.revision) {
      throw new ApiError({ status: 409, code: "REVISION_CONFLICT", message: "Role đã được cập nhật. Hãy tải lại trước khi lưu." });
    }
    database.users[index] = { ...target, role: body.role, revision: (target.revision || 1) + 1, updatedAt: new Date().toISOString() };
    appendAuditEvent(database, { actor: user, action: "permission.updated", targetType: "user", target: target.name, reason: body.reason });
    writeDatabase(database);
    return publicUser(database.users[index], user);
  }

  if (pathname === "/admin/system-limits" && method === "GET") {
    requireRole(user, "admin", "Chỉ quản trị viên mới có thể xem giới hạn hệ thống.");
    return clone(database.systemLimits);
  }
  if (pathname === "/admin/system-limits" && method === "PATCH") {
    requireRole(user, "admin", "Chỉ quản trị viên mới có thể sửa giới hạn hệ thống.");
    const numericFields = ["maxAssetSizeMb", "maxStoryPages", "maxSlotsPerRole", "aiGenerationsPerMinute", "parentChildProfileLimit"];
    const errors = {};
    numericFields.forEach((field) => { if (!Number.isInteger(body?.[field]) || body[field] <= 0) errors[field] = "Giá trị phải là số nguyên dương."; });
    if (Object.keys(errors).length) fieldError("Giới hạn chưa hợp lệ.", errors);
    if (body?.revision === undefined) fieldError("Thiếu phiên bản giới hạn.", { revision: "Tải lại giới hạn trước khi lưu." });
    if (body.revision !== database.systemLimits.revision) throw new ApiError({ status: 409, code: "REVISION_CONFLICT", message: "Giới hạn hệ thống đã thay đổi. Hãy tải lại trước khi lưu." });
    database.systemLimits = { ...database.systemLimits, ...Object.fromEntries(numericFields.map((field) => [field, body[field]])), revision: database.systemLimits.revision + 1, updatedAt: new Date().toISOString() };
    appendAuditEvent(database, { actor: user, action: "system_limits.updated", targetType: "system_limits", target: "Giới hạn hệ thống" });
    writeDatabase(database);
    return clone(database.systemLimits);
  }

  if (pathname === "/admin/restrictions" && method === "GET") {
    requireRole(user, "admin", "Chỉ quản trị viên mới có thể xem restrictions.");
    return { items: clone(database.restrictions).map((item) => ({ ...item, revision: item.revision || 1, allowedActions: ["toggle"] })) };
  }
  const restrictionMatch = pathname.match(/^\/admin\/restrictions\/([^/]+)$/);
  if (restrictionMatch && method === "PATCH") {
    requireRole(user, "admin", "Chỉ quản trị viên mới có thể sửa restrictions.");
    const index = database.restrictions.findIndex((item) => item.id === restrictionMatch[1]);
    if (index < 0) throw new ApiError({ status: 404, code: "NOT_FOUND", message: "Không tìm thấy restriction." });
    if (!["active", "disabled"].includes(body?.status)) fieldError("Trạng thái restriction chưa hợp lệ.", { status: "Chọn active hoặc disabled." });
    const previous = database.restrictions[index];
    if (body?.revision === undefined) fieldError("Thiếu phiên bản rule.", { revision: "Tải lại rule trước khi thao tác." });
    if (body.revision !== (previous.revision || 1)) throw new ApiError({ status: 409, code: "REVISION_CONFLICT", message: "Rule đã được cập nhật. Hãy tải lại trước khi thao tác." });
    database.restrictions[index] = { ...previous, status: body.status, revision: (previous.revision || 1) + 1, updatedAt: new Date().toISOString() };
    appendAuditEvent(database, { actor: user, action: `restriction.${body.status}`, targetType: "restriction", target: previous.value });
    writeDatabase(database);
    return clone(database.restrictions[index]);
  }

  if (pathname === "/admin/monitoring" && method === "GET") {
    requireRole(user, "admin", "Chỉ quản trị viên mới có thể xem monitoring.");
    return { items: clone(database.monitoring).map((item) => ({ ...item, revision: item.revision || 1, allowedActions: item.status === "failed" ? ["retry"] : item.status === "processing" ? ["cancel"] : [] })) };
  }
  const monitoringMatch = pathname.match(/^\/admin\/monitoring\/([^/]+)$/);
  if (monitoringMatch && method === "PATCH") {
    requireRole(user, "admin", "Chỉ quản trị viên mới có thể thao tác monitoring.");
    const index = database.monitoring.findIndex((item) => item.id === monitoringMatch[1]);
    if (index < 0) throw new ApiError({ status: 404, code: "NOT_FOUND", message: "Không tìm thấy tác vụ monitoring." });
    const job = database.monitoring[index];
    if (body?.revision === undefined) fieldError("Thiếu phiên bản tác vụ.", { revision: "Tải lại tác vụ trước khi thao tác." });
    if (body.revision !== (job.revision || 1)) throw new ApiError({ status: 409, code: "REVISION_CONFLICT", message: "Tác vụ đã đổi trạng thái. Hãy tải lại trước khi xác nhận." });
    if (body?.action === "retry" && job.status === "failed") Object.assign(job, { status: "processing", progress: 0, error: null });
    else if (body?.action === "cancel" && job.status === "processing") Object.assign(job, { status: "cancelled", error: null });
    else fieldError("Thao tác monitoring chưa hợp lệ.", { action: "Chỉ retry tác vụ failed hoặc cancel tác vụ processing." });
    job.updatedAt = new Date().toISOString();
    job.revision = (job.revision || 1) + 1;
    appendAuditEvent(database, { actor: user, action: `monitoring.${body.action}`, targetType: "job", target: job.target });
    writeDatabase(database);
    return clone(job);
  }

  if (pathname === "/admin/overview" && method === "GET") {
    requireRole(user, "admin", "Chỉ quản trị viên mới có thể xem tổng quan.");
    const reports = database.reports || [];
    const jobs = database.monitoring || [];
    const queue = [
      ...reports.filter((item) => ["open", "under_review"].includes(item.status)).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 4).map((item) => ({
        id: item.id,
        kind: "report",
        kindLabel: "Báo cáo nội dung",
        title: item.targetTitle,
        status: item.status,
        meta: `${item.reason} · ${item.assignee || "Chưa phân công"}`,
        to: `/admin/reports/${item.id}`,
      })),
      ...jobs.filter((item) => ["failed", "processing"].includes(item.status)).slice(0, 3).map((item) => ({
        id: item.id,
        kind: "job",
        kindLabel: "Tác vụ vận hành",
        title: item.target,
        status: item.status,
        meta: item.error || `${item.type} · ${item.progress ?? "Chưa có"}%`,
        to: `/admin/monitoring?status=${encodeURIComponent(item.status)}`,
      })),
    ].slice(0, 5);
    return {
      counts: {
        reportsOpen: reports.filter((item) => item.status === "open").length,
        reportsUnderReview: reports.filter((item) => item.status === "under_review").length,
        jobsFailed: jobs.filter((item) => item.status === "failed").length,
        jobsProcessing: jobs.filter((item) => item.status === "processing").length,
      },
      queue,
      recentAudit: clone((database.auditEvents || []).slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5)),
      generatedAt: new Date().toISOString(),
    };
  }

  if (pathname === "/admin/statistics" && method === "GET") {
    requireRole(user, "admin", "Chỉ quản trị viên mới có thể xem statistics.");
    const range = new URLSearchParams(queryString).get("range") || "7d";
    const source = database.adminStatistics.ranges[range] || database.adminStatistics.ranges["7d"];
    return clone({ range, ...source });
  }

  if (pathname === "/admin/audit" && method === "GET") {
    requireRole(user, "admin", "Chỉ quản trị viên mới có thể xem audit.");
    const params = new URLSearchParams(queryString);
    const actor = params.get("actor") || "all";
    const action = params.get("action") || "all";
    const search = params.get("search")?.toLowerCase() || "";
    const range = params.get("range") || "30d";
    const page = Math.max(1, Number(params.get("page") || 1));
    const pageSize = Math.min(50, Math.max(1, Number(params.get("pageSize") || 10)));
    const days = range === "7d" ? 7 : range === "30d" ? 30 : null;
    const cutoff = days ? Date.now() - days * 24 * 60 * 60 * 1000 : null;
    const items = database.auditEvents.filter((item) => (!cutoff || new Date(item.createdAt).getTime() >= cutoff) && (actor === "all" || item.actor === actor) && (action === "all" || item.action === action) && (!search || `${item.actorName} ${item.action} ${item.target}`.toLowerCase().includes(search)));
    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    return { range, items: clone(items.slice((page - 1) * pageSize, page * pageSize)), total, page, pageSize, totalPages, filters: { actors: [...new Set(database.auditEvents.map((item) => item.actor))], actions: [...new Set(database.auditEvents.map((item) => item.action))] } };
  }

  if (pathname === "/content/stories" && method === "GET") {
    if (user.role !== "admin") requireRole(user, "content_manager", "Bạn không có quyền xem kho truyện.");
    const params = new URLSearchParams(queryString);
    const search = params.get("search")?.toLowerCase() || "";
    const status = params.get("status") || "all";
    const category = params.get("category") || "all";
    const sort = params.get("sort") || "title_asc";
    const page = Math.max(1, Number(params.get("page") || 1));
    const pageSize = Math.min(50, Math.max(1, Number(params.get("pageSize") || 10)));
    const items = database.stories
      .filter((story) => !search || `${story.title} ${story.description}`.toLowerCase().includes(search))
      .filter((story) => status === "all" || story.status === status)
      .filter((story) => category === "all" || story.category === category || story.categoryId === category)
      .sort((left, right) => {
        if (sort === "title_asc") return compareNames(left.title, right.title) || compareNames(left.id, right.id);
        if (sort === "title_desc") return compareNames(right.title, left.title) || compareNames(left.id, right.id);
        if (sort === "status_asc") return left.status.localeCompare(right.status);
        return new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime();
      });
    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    return { items: items.slice((page - 1) * pageSize, page * pageSize).map(clone), total, page, pageSize, totalPages };
  }

  if (pathname === "/content/catalog/categories" && method === "GET") {
    requireRole(user, "content_manager", "Chi Content Manager moi co the xem category story.");
    return { items: clone(database.categories).map((category) => typeof category === "string" ? { id: category, label: category } : category) };
  }

  if (pathname === "/content/assets" && method === "GET") {
    if (user.role !== "admin") requireRole(user, "content_manager", "Bạn không có quyền xem tư liệu.");
    const items = database.assets.filter((asset) => !asset.ownerId || asset.ownerId === user.id);
    return { items: clone(items), total: items.length };
  }

  const assetDetailMatch = pathname.match(/^\/content\/assets\/([^/]+)$/);
  if (assetDetailMatch && method === "DELETE") {
    requireRole(user, "content_manager", "Chỉ Content Manager mới có thể xóa asset.");
    const assetIndex = database.assets.findIndex((asset) => asset.id === assetDetailMatch[1]);
    if (assetIndex < 0) throw new ApiError({ status: 404, code: "NOT_FOUND", message: "Không tìm thấy asset." });
    if (database.assets[assetIndex].ownerId && database.assets[assetIndex].ownerId !== user.id) throw new ApiError({ status: 404, code: "NOT_FOUND", message: "Không tìm thấy asset." });
    const referenced = database.stories.some((story) => story.coverAssetId === assetDetailMatch[1] || story.pages?.some((page) => page.backgroundAssetId === assetDetailMatch[1] || page.imageObjects?.some((image) => image.assetId === assetDetailMatch[1]) || page.audioTracks?.some((track) => track.assetId === assetDetailMatch[1])) || story.roles?.some((role) => role.defaultAssetId === assetDetailMatch[1] || role.slots?.some((slot) => slot.assetId === assetDetailMatch[1])));
    if (referenced) throw new ApiError({ status: 409, code: "ASSET_IN_USE", message: "Tư liệu đang được dùng trong truyện. Hãy gỡ khỏi truyện trước khi xóa." });
    const [removed] = database.assets.splice(assetIndex, 1);
    writeDatabase(database);
    return clone(removed);
  }

  if (pathname === "/content/statistics" && method === "GET") {
    requireRole(user, "content_manager", "Chỉ Content Manager mới có thể xem statistics.");
    const range = new URLSearchParams(queryString).get("range") || "7d";
    const source = database.contentStatistics.ranges[range] || database.contentStatistics.ranges["7d"];
    return clone({ range, ...source });
  }

  if (pathname === "/content/assets" && method === "POST") {
    requireRole(user, "content_manager", "Chỉ Content Manager mới có thể tải asset.");
    const uploadPayload = body instanceof FormData ? {
      name: body.get("name"),
      kind: body.get("kind"),
      mimeType: body.get("mimeType"),
      size: Number(body.get("size")),
      category: body.get("category") || "background",
    } : body;
    validateAsset(uploadPayload);
    const asset = {
      id: `asset-upload-${Date.now()}`,
      name: uploadPayload.name,
      kind: uploadPayload.kind || "image",
      category: uploadPayload.category || "background",
      size: uploadPayload.size || 0,
      mimeType: uploadPayload.mimeType || "image/webp",
      url: "/images/hero.webp",
      ownerId: user.id,
      createdAt: new Date().toISOString(),
    };
    database.assets.unshift(asset);
    writeDatabase(database);
    return clone(asset);
  }

  const visibilityMatch = pathname.match(/^\/content\/stories\/([^/]+)\/visibility$/);
  if (visibilityMatch && method === "PUT") {
    requireRole(user, "admin", "Chỉ quản trị viên mới được đổi trạng thái hiển thị.");
    const { story } = findStory(database, visibilityMatch[1]);
    assertStoryRevision(story, body?.revision);
    if (story.status !== (body.visible ? "hidden" : "published")) {
      throw new ApiError({ status: 409, message: "Trạng thái truyện đã thay đổi." });
    }
    story.status = body.visible ? "published" : "hidden";
    storyMutation(story, { expectedRevision: body.revision, trackDraft: false });
    writeDatabase(database);
    return storyResponse(story);
  }

  const storyActionMatch = pathname.match(/^\/content\/stories\/([^/]+)\/(preview|validate|publish|hide)$/);
  if (storyActionMatch) {
    const adminPreview = user.role === "admin" && method === "GET" && storyActionMatch[2] === "preview";
    if (!adminPreview) requireRole(user, "content_manager", "Chỉ Content Manager mới có thể thao tác story.");
    const { story } = findStory(database, storyActionMatch[1]);
    const action = storyActionMatch[2];
    if (action === "preview" && method === "GET") return storyResponse(story);
    if (action === "validate" && method === "POST") {
      assertStoryRevision(story, body?.revision);
      const errors = validateForPublish(story, database);
      if (Object.keys(errors).length) throw new ApiError({ status: 422, code: "PUBLISH_VALIDATION_FAILED", message: "Story chưa đủ điều kiện publish.", fieldErrors: errors });
      return { valid: true, revision: story.revision, message: "Story đã vượt qua kiểm tra publish." };
    }
    if (action === "publish" && method === "POST") {
      assertStoryRevision(story, body?.revision);
      const errors = validateForPublish(story, database);
      if (Object.keys(errors).length) throw new ApiError({ status: 422, code: "PUBLISH_VALIDATION_FAILED", message: "Story chưa đủ điều kiện publish.", fieldErrors: errors });
      story.status = "published";
      storyMutation(story, { expectedRevision: body?.revision, publishing: true });
      const version = { id: `version-${Date.now()}`, version: story.versions.length + 1, publishedAt: new Date().toISOString(), revision: story.revision, snapshot: storySnapshot(story) };
      story.versions.push(version);
      story.publishedVersionId = version.id;
      story.draftDirty = false;
      writeDatabase(database);
      return storyResponse(story);
    }
    if (action === "hide" && method === "POST") {
      assertStoryRevision(story, body?.revision);
      story.status = "hidden";
      storyMutation(story, { expectedRevision: body?.revision, trackDraft: false });
      writeDatabase(database);
      return storyResponse(story);
    }
  }

  const reorderPagesMatch = pathname.match(/^\/content\/stories\/([^/]+)\/pages\/reorder$/);
  if (reorderPagesMatch && method === "PATCH") {
    requireRole(user, "content_manager", "Chỉ Content Manager mới có thể sắp xếp page.");
    const { story } = findStory(database, reorderPagesMatch[1]);
    assertStoryRevision(story, body?.revision);
    const pageById = new Map(story.pages.map((page) => [page.id, page]));
    if (!Array.isArray(body?.pageIds) || body.pageIds.length !== story.pages.length || new Set(body.pageIds).size !== story.pages.length || body.pageIds.some((id) => !pageById.has(id))) fieldError("Thứ tự page chưa hợp lệ.", { pageIds: "Mỗi page của story phải xuất hiện đúng một lần trong danh sách." });
    story.pages = body.pageIds.map((id, index) => ({ ...pageById.get(id), order: index + 1 }));
    storyMutation(story, { expectedRevision: body?.revision });
    writeDatabase(database);
    return storyResponse(story);
  }

  const slotMatch = pathname.match(/^\/content\/stories\/([^/]+)\/roles\/([^/]+)\/slots(?:\/([^/]+))?$/);
  if (slotMatch) {
    requireRole(user, "content_manager", "Chỉ Content Manager mới có thể quản lý slot.");
    const { story } = findStory(database, slotMatch[1]);
    const role = story.roles.find((candidate) => candidate.id === slotMatch[2]);
    if (!role) throw new ApiError({ status: 404, code: "NOT_FOUND", message: "Không tìm thấy vai." });
    role.slots ||= [];
    if (method === "POST" && !slotMatch[3]) {
      assertStoryRevision(story, body?.revision);
      const page = story.pages.find((candidate) => candidate.id === body?.pageId);
      if (!page) fieldError("Slot chưa đủ thông tin.", { pageId: "Chọn một page có trong story." });
      if (role.slots.some(slot => slot.pageId === page.id)) fieldError("Nhân vật này đã có mặt trên trang.", { pageId: "Mỗi vai chỉ được đặt một lần trên trang." });
      const x = Number(body.x); const y = Number(body.y); const scale = Number(body.scale || 1); const rotation = Number(body.rotation || 0);
      if ([x, y, scale, rotation].some((value) => !Number.isFinite(value)) || x < 0 || x > 100 || y < 0 || y > 100 || scale <= 0 || scale > 5 || Math.abs(rotation) > 3600) fieldError("Tọa độ slot chưa hợp lệ.", { coordinates: "X/Y trong khoảng 0–100, scale từ 0,1–5, góc xoay trong ±3600°." });
      role.slots.push({ id: `slot-${Date.now()}`, pageId: body.pageId, x, y, scale, rotation, flip: Boolean(body.flip), layer: Number(body.layer || 1) });
      storyMutation(story, { expectedRevision: body?.revision }); writeDatabase(database); return storyResponse(story);
    }
    if (method === "PATCH" && slotMatch[3]) {
      assertStoryRevision(story, body?.revision);
      const slotIndex = role.slots.findIndex((slot) => slot.id === slotMatch[3]);
      if (slotIndex < 0) throw new ApiError({ status: 404, code: "NOT_FOUND", message: "Không tìm thấy slot." });
      const next = { ...role.slots[slotIndex], ...mutationPayload(body) };
      const x = Number(next.x); const y = Number(next.y); const scale = Number(next.scale); const rotation = Number(next.rotation || 0);
      if ([x, y, scale, rotation].some((value) => !Number.isFinite(value)) || x < 0 || x > 100 || y < 0 || y > 100 || scale <= 0 || scale > 5 || Math.abs(rotation) > 3600) fieldError("Tọa độ slot chưa hợp lệ.", { coordinates: "X/Y trong khoảng 0–100, scale từ 0,1–5, góc xoay trong ±3600°." });
      if (!story.pages.some((page) => page.id === next.pageId)) fieldError("Slot chưa hợp lệ.", { pageId: "Chọn một page có trong story." });
      role.slots[slotIndex] = { ...next, x, y, scale, rotation, flip: Boolean(next.flip), layer: Number(next.layer || 1) };
      storyMutation(story, { expectedRevision: body?.revision }); writeDatabase(database); return storyResponse(story);
    }
    if (method === "DELETE" && slotMatch[3]) {
      assertStoryRevision(story, body?.revision);
      role.slots = role.slots.filter((slot) => slot.id !== slotMatch[3]);
      removeSlotReferences(story, [slotMatch[3]]);
      storyMutation(story, { expectedRevision: body?.revision }); writeDatabase(database); return storyResponse(story);
    }
  }

  const pageDetailMatch = pathname.match(/^\/content\/stories\/([^/]+)\/pages\/([^/]+)$/);
  if (pageDetailMatch) {
    requireRole(user, "content_manager", "Chỉ Content Manager mới có thể sửa page.");
    const { story } = findStory(database, pageDetailMatch[1]);
    const pageIndex = story.pages.findIndex((page) => page.id === pageDetailMatch[2]);
    if (pageIndex < 0) throw new ApiError({ status: 404, code: "NOT_FOUND", message: "Không tìm thấy page." });
    if (method === "PATCH") { assertStoryRevision(story, body?.revision); validatePage(body); story.pages[pageIndex] = { ...story.pages[pageIndex], ...mutationPayload(body), text: body.text.trim() }; storyMutation(story, { expectedRevision: body?.revision }); writeDatabase(database); return storyResponse(story); }
    if (method === "DELETE") {
      assertStoryRevision(story, body?.revision);
      const deletedPageId = pageDetailMatch[2];
      story.pages.splice(pageIndex, 1);
      story.pages.forEach((page, index) => { page.order = index + 1; });
      story.roles.forEach((role) => { role.slots = (role.slots || []).filter((slot) => slot.pageId !== deletedPageId); });
      story.vocabulary = (story.vocabulary || []).filter((item) => item.pageId !== deletedPageId);
      story.quizzes = (story.quizzes || []).filter((item) => item.pageId !== deletedPageId);
      storyMutation(story, { expectedRevision: body?.revision });
      writeDatabase(database);
      return storyResponse(story);
    }
  }

  const roleDetailMatch = pathname.match(/^\/content\/stories\/([^/]+)\/roles\/([^/]+)$/);
  if (roleDetailMatch) {
    requireRole(user, "content_manager", "Chỉ Content Manager mới có thể sửa vai.");
    const { story } = findStory(database, roleDetailMatch[1]);
    const roleIndex = story.roles.findIndex((role) => role.id === roleDetailMatch[2]);
    if (roleIndex < 0) throw new ApiError({ status: 404, code: "NOT_FOUND", message: "Không tìm thấy vai." });
    if (method === "PATCH") { assertStoryRevision(story, body?.revision); validateRole(body); story.roles[roleIndex] = { ...story.roles[roleIndex], ...mutationPayload(body), name: body.name.trim() }; storyMutation(story, { expectedRevision: body?.revision }); writeDatabase(database); return storyResponse(story); }
    if (method === "DELETE") { assertStoryRevision(story, body?.revision); removeSlotReferences(story, (story.roles[roleIndex].slots || []).map((slot) => slot.id)); story.roles.splice(roleIndex, 1); storyMutation(story, { expectedRevision: body?.revision }); writeDatabase(database); return storyResponse(story); }
  }

  const vocabularyDetailMatch = pathname.match(/^\/content\/stories\/([^/]+)\/vocabulary\/([^/]+)$/);
  if (vocabularyDetailMatch && (method === "PATCH" || method === "DELETE")) {
    requireRole(user, "content_manager", "Chỉ Content Manager mới có thể xóa từ vựng.");
    const { story } = findStory(database, vocabularyDetailMatch[1]);
    assertStoryRevision(story, body?.revision);
    const vocabularyIndex = story.vocabulary.findIndex((item) => item.id === vocabularyDetailMatch[2]);
    if (vocabularyIndex < 0) throw new ApiError({ status: 404, code: "NOT_FOUND", message: "Không tìm thấy từ vựng." });
    if (method === "PATCH") {
      validateVocabulary(body, story, story.vocabulary[vocabularyIndex]);
      story.vocabulary[vocabularyIndex] = { ...story.vocabulary[vocabularyIndex], ...mutationPayload(body), word: body.word.trim(), meaning: body.meaning.trim(), audioUrl: body.audioUrl?.trim() || "" };
    } else {
      story.vocabulary.splice(vocabularyIndex, 1);
    }
    storyMutation(story, { expectedRevision: body?.revision }); writeDatabase(database); return storyResponse(story);
  }

  const quizDetailMatch = pathname.match(/^\/content\/stories\/([^/]+)\/quizzes\/([^/]+)$/);
  if (quizDetailMatch && (method === "PATCH" || method === "DELETE")) {
    requireRole(user, "content_manager", "Chỉ Content Manager mới có thể xóa quiz.");
    const { story } = findStory(database, quizDetailMatch[1]);
    assertStoryRevision(story, body?.revision);
    const quizIndex = story.quizzes.findIndex((item) => item.id === quizDetailMatch[2]);
    if (quizIndex < 0) throw new ApiError({ status: 404, code: "NOT_FOUND", message: "Không tìm thấy quiz." });
    if (method === "PATCH") {
      validateQuiz(body, story);
      if (story.quizzes[quizIndex].pageId !== body.pageId) fieldError("Câu hỏi đã lưu không thể chuyển trang.", { pageId: "Giữ nguyên trang ban đầu." });
      story.quizzes[quizIndex] = { ...story.quizzes[quizIndex], ...mutationPayload(body), pageId: body.pageId, question: body.question.trim(), options: body.options.map((option) => option.trim()), correctIndex: body.correctIndex, feedback: body.feedback?.trim() || "", audioUrl: body.audioUrl?.trim() || "" };
    } else {
      story.quizzes.splice(quizIndex, 1);
    }
    storyMutation(story, { expectedRevision: body?.revision }); writeDatabase(database); return storyResponse(story);
  }

  const storyCollectionMatch = pathname.match(/^\/content\/stories\/([^/]+)\/(pages|roles|vocabulary|quizzes)$/);
  if (storyCollectionMatch) {
    requireRole(user, "content_manager", "Chỉ Content Manager mới có thể quản lý nội dung story.");
    const { story } = findStory(database, storyCollectionMatch[1]);
    const collection = storyCollectionMatch[2];
    if (method === "GET") return { items: clone(story[collection]) };
    if (method === "POST") {
      assertStoryRevision(story, body?.revision);
      let item;
      if (collection === "pages") { validatePage(body); item = { ...mutationPayload(body), id: `page-${Date.now()}`, order: story.pages.length + 1, text: body.text?.trim() || "", backgroundAssetId: body.backgroundAssetId || null, narration: body.narration?.trim() || "", audioTracks: body.audioTracks || [], sequence: body.sequence || [] }; }
      if (collection === "roles") { validateRole(body); item = { id: `role-${Date.now()}`, name: body.name.trim(), custom: body.custom !== false, sensitive: Boolean(body.sensitive), defaultAssetId: body.defaultAssetId || null, slots: [] }; }
      if (collection === "vocabulary") { validateVocabulary(body, story); item = { id: `vocab-${Date.now()}`, pageId: body.pageId, word: body.word.trim(), meaning: body.meaning.trim(), audioUrl: body.audioUrl?.trim() || "" }; }
      if (collection === "quizzes") { validateQuiz(body, story); item = { id: `quiz-${Date.now()}`, pageId: body.pageId, question: body.question.trim(), options: body.options.map((option) => option.trim()), correctIndex: body.correctIndex, feedback: body.feedback?.trim() || "", audioUrl: body.audioUrl?.trim() || "" }; }
      story[collection].push(item); storyMutation(story, { expectedRevision: body?.revision }); writeDatabase(database); return storyResponse(story);
    }
  }

  const storyMatch = pathname.match(/^\/content\/stories\/([^/]+)$/);
  if (storyMatch) {
    requireRole(user, "content_manager", "Chỉ Content Manager mới có thể quản lý story.");
    const storyIndex = database.stories.findIndex((story) => story.id === storyMatch[1]);
    if (storyIndex < 0) throw new ApiError({ status: 404, code: "NOT_FOUND", message: "Không tìm thấy story." });
    if (method === "GET") return storyResponse(database.stories[storyIndex]);
    if (method === "PATCH") {
      validateStory(body);
      const next = { ...database.stories[storyIndex], ...mutationPayload(body), title: body.title.trim() };
      storyMutation(next, { expectedRevision: body?.revision });
      database.stories[storyIndex] = next;
      writeDatabase(database);
      return storyResponse(next);
    }
  }

  if (pathname === "/content/stories" && method === "POST") {
    requireRole(user, "content_manager", "Chỉ Content Manager mới có thể tạo story.");
    validateStory(body);
    const story = {
      id: `story-${Date.now()}`,
      title: body.title.trim(),
      description: body.description?.trim() || "",
      category: body.category.trim(),
      status: "draft",
      coverAssetId: body.coverAssetId || database.assets[0]?.id || null,
      pagesCount: 0,
      revision: 1,
      pages: [],
      roles: [],
      vocabulary: [],
      quizzes: [],
      versions: [],
      publishedVersionId: null,
      draftDirty: false,
      updatedAt: new Date().toISOString(),
    };
    database.stories.unshift(story);
    writeDatabase(database);
    return storyResponse(story);
  }

  if (pathname === "/catalog/categories" && method === "GET") {
    requireParent(user);
    return { items: clone(database.categories) };
  }

  const childDashboardMatch = pathname.match(/^\/children\/([^/]+)\/dashboard$/);
  if (childDashboardMatch && method === "GET") {
    const child = ownedChild(database, user, childDashboardMatch[1]);
    const childId = child.id;
    const params = new URLSearchParams(queryString);
    const range = params.get("range") || "7d";
    const simulate = params.get("simulate");
    const progress = database.progress[childId] || seedDatabase.progress["child-minh-02"];
    const period = progress.ranges[range] || progress.ranges["30d"];
    const approvals = database.approvals[childId] || [];
    const settings = database.childSettings[childId] || { readingTimeLimitMinutes: null, allowedCategories: [] };
    const recentActivities = [];
    if (period.latestActivity) {
      recentActivities.push({
        id: `${childId}-latest-reading`,
        childId,
        type: "reading",
        title: period.latestActivity.title,
        detail: period.latestActivity.type,
        createdAt: period.latestActivity.date,
        resourceId: period.latestActivity.storyId || null,
      });
    }
    approvals.filter((item) => item.status === "pending").slice(0, 3).forEach((item) => {
      recentActivities.push({
        id: `${childId}-${item.id}`,
        childId,
        type: "approval",
        title: item.name,
        detail: item.kind === "sensitive_role" ? "Quyền vai cần xem" : "Phiên bản cần xem",
        createdAt: item.updatedAt,
        resourceId: item.id,
      });
    });
    const dashboard = {
      childId,
      child: childResponse(child),
      range,
      period: {
        from: new Date(Date.now() - (range === "30d" ? 30 : 7) * 24 * 60 * 60 * 1000).toISOString(),
        to: new Date().toISOString(),
        timezone: database.entitlements[user.id]?.timezone || "Asia/Ho_Chi_Minh",
      },
      generatedAt: new Date().toISOString(),
      summary: {
        ...(period.summary || { readingMinutes: 0, storiesCompleted: 0, vocabularyReviewed: 0, quizAccuracy: null }),
        pendingApprovals: approvals.filter((item) => item.status === "pending").length,
      },
      pendingApprovals: approvals.filter((item) => item.status === "pending").length,
      recentActivities,
      settingsSummary: {
        readingTimeLimitMinutes: settings.readingTimeLimitMinutes ?? null,
        allowedCategories: clone(settings.allowedCategories || []),
      },
      errors: [],
    };
    if (simulate === "recent-error") {
      dashboard.recentActivities = [];
      dashboard.errors = [{ section: "recentActivities", message: "Hoạt động gần đây tạm thời chưa tải được." }];
    }
    return clone(dashboard);
  }

  if (pathname === "/parent/dashboard" && method === "GET") {
    requireParent(user);
    const params = new URLSearchParams(queryString);
    const range = params.get("range") || "7d";
    const simulate = params.get("simulate");
    const source = database.parentDashboards[user.id] || seedDatabase.parentDashboards["user-parent-01"];
    const dashboard = clone(source.ranges[range] || source.ranges["7d"]);
    if (simulate === "recent-error") {
      dashboard.recentActivities = [];
      dashboard.errors = [{ section: "recentActivities", message: "Hoạt động gần đây tạm thời chưa tải được." }];
    }
    return { range, ...dashboard };
  }

  if (pathname === "/parent/exports" && method === "GET") {
    requireParent(user);
    const params = new URLSearchParams(queryString);
    const status = params.get("status") || "all";
    const childId = params.get("childId") || "";
    const items = (database.exports[user.id] || [])
      .filter((item) => !childId || item.childId === childId)
      .filter((item) => status === "all" || item.status === status)
      .map((item) => ({ ...clone(item), downloadExpired: exportIsExpired(item) }));
    return { items, total: items.length, quota: exportQuota(database, user) };
  }

  if (pathname === "/parent/exports" && method === "POST") {
    requireParent(user);
    const child = ownedChild(database, user, body?.childId);
    const format = body?.format || "pdf";
    if (!body?.storyId || !database.stories.some((story) => story.id === body.storyId)) {
      fieldError("Không thể tạo export.", { storyId: "Story không tồn tại hoặc chưa được cấp quyền." });
    }
    if (!["pdf", "video"].includes(format)) {
      fieldError("Định dạng export chưa hợp lệ.", { format: "Chọn PDF hoặc video." });
    }
    if (format === "video" && user.plan === "Free") {
      throw new ApiError({ status: 403, code: "EXPORT_FORMAT_UNAVAILABLE", message: "Gói Free chưa hỗ trợ xuất video. Hãy chọn PDF hoặc nâng cấp gói." });
    }
    const items = database.exports[user.id] || [];
    const idempotencyKey = body?.idempotencyKey?.trim();
    const existing = idempotencyKey && items.find((item) => item.idempotencyKey === idempotencyKey);
    if (existing) return { job: clone(existing), quota: exportQuota(database, user), deduplicated: true };
    const quota = exportQuota(database, user);
    if (format === "video" && quota.limit !== null && quota.remaining <= 0) {
      throw new ApiError({ status: 403, code: "EXPORT_QUOTA_EXCEEDED", message: "Bạn đã dùng hết lượt xuất video trong chu kỳ này." });
    }
    const story = database.stories.find((candidate) => candidate.id === body.storyId);
    const job = {
      id: `export-${user.id}-${Date.now()}`,
      childId: child.id,
      storyId: story.id,
      storyTitle: story.title,
      format,
      status: "queued",
      progress: 0,
      fileName: `${story.title.toLowerCase().replace(/[^a-z0-9]+/gi, "-")}.${format === "video" ? "mp4" : "pdf"}`,
      downloadUrl: null,
      downloadExpiresAt: null,
      error: null,
      retryable: false,
      idempotencyKey: idempotencyKey || null,
      revision: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    database.exports[user.id] = [job, ...items];
    database.exportUsage[user.id] ||= { used: 0 };
    if (format === "video") database.exportUsage[user.id].used += 1;
    writeDatabase(database);
    return { job: clone(job), quota: exportQuota(database, user), deduplicated: false };
  }

  const exportDownloadMatch = pathname.match(/^\/parent\/exports\/([^/]+)\/download$/);
  if (exportDownloadMatch && method === "GET") {
    const item = ownedExport(database, user, exportDownloadMatch[1]);
    if (item.status !== "completed") throw new ApiError({ status: 409, code: "EXPORT_NOT_READY", message: "Export chưa sẵn sàng để tải xuống." });
    if (exportIsExpired(item)) throw new ApiError({ status: 410, code: "FILE_EXPIRED", message: "Link tải đã hết hạn. Hãy tạo lại export để nhận file mới." });
    return { url: item.downloadUrl, expiresAt: item.downloadExpiresAt, fileName: item.fileName };
  }

  const exportMatch = pathname.match(/^\/parent\/exports\/([^/]+)$/);
  if (exportMatch) {
    const item = ownedExport(database, user, exportMatch[1]);
    if (method === "GET") return { ...clone(item), downloadExpired: exportIsExpired(item) };
    if (method === "PATCH") {
      if (body?.revision && body.revision !== item.revision) throw new ApiError({ status: 409, code: "REVISION_CONFLICT", message: "Export đã có phiên bản mới. Hãy tải lại danh sách." });
      if (body?.action !== "retry") fieldError("Thao tác export chưa hợp lệ.", { action: "Chọn retry để tạo lại file." });
      if (!(item.status === "failed" || (item.status === "completed" && exportIsExpired(item)))) {
        throw new ApiError({ status: 409, code: "EXPORT_NOT_RETRYABLE", message: "Export này chưa cần tạo lại." });
      }
      item.status = "queued";
      item.progress = 0;
      item.downloadUrl = null;
      item.downloadExpiresAt = null;
      item.error = null;
      item.retryable = false;
      item.revision += 1;
      item.updatedAt = new Date().toISOString();
      writeDatabase(database);
      return clone(item);
    }
  }

  if (pathname === "/parent/family-report" && method === "GET") {
    requireParent(user);
    return clone(database.familyReports[user.id] || { available: false, status: "unavailable", reason: "Báo cáo học tập chưa được cấu hình cho tài khoản này.", settings: null, lastReport: null, deliveryStatus: "not_configured" });
  }

  if (pathname === "/parent/family-report/settings" && method === "PATCH") {
    requireParent(user);
    const report = database.familyReports[user.id];
    if (!report?.available) throw new ApiError({ status: 403, code: "FAMILY_REPORT_UNAVAILABLE", message: report?.reason || "Báo cáo học tập Family chưa khả dụng." });
    if (body?.revision && body.revision !== report.settings.revision) throw new ApiError({ status: 409, code: "REVISION_CONFLICT", message: "Cài đặt báo cáo đã thay đổi. Hãy tải lại trước khi lưu." });
    if (typeof body?.enabled !== "boolean" || !["monthly", "quarterly"].includes(body?.schedule)) {
      fieldError("Cài đặt báo cáo chưa hợp lệ.", { schedule: "Chọn chu kỳ monthly hoặc quarterly.", enabled: "Chọn trạng thái bật hoặc tắt." });
    }
    report.settings = { ...report.settings, enabled: body.enabled, schedule: body.schedule, revision: report.settings.revision + 1 };
    writeDatabase(database);
    return clone(report);
  }

  const progressMatch = pathname.match(/^\/children\/([^/]+)\/progress$/);
  if (progressMatch && method === "GET") {
    ownedChild(database, user, progressMatch[1]);
    const params = new URLSearchParams(queryString);
    const range = params.get("range") || "30d";
    const progress = database.progress[progressMatch[1]] || seedDatabase.progress["child-minh-02"];
    return clone({ range, ...(progress.ranges[range] || progress.ranges["30d"]) });
  }

  const settingsMatch = pathname.match(/^\/children\/([^/]+)\/settings$/);
  if (settingsMatch) {
    ownedChild(database, user, settingsMatch[1]);
    const childId = settingsMatch[1];
    if (method === "GET") return clone({ ...database.childSettings[childId], categories: database.categories });
    if (method === "PATCH") {
      validateChildSettings(body, database.categories);
      const current = database.childSettings[childId] || { revision: 1 };
      const settings = { readingTimeLimitMinutes: body.readingTimeLimitMinutes, allowedCategories: body.allowedCategories, revision: current.revision + 1, updatedAt: new Date().toISOString() };
      database.childSettings[childId] = settings;
      writeDatabase(database);
      return clone({ ...settings, categories: database.categories });
    }
  }

  const sensitivePermissionMatch = pathname.match(/^\/children\/([^/]+)\/approvals\/([^/]+)\/sensitive-role$/);
  if (sensitivePermissionMatch) {
    ownedChild(database, user, sensitivePermissionMatch[1]);
    const childId = sensitivePermissionMatch[1];
    const approvalId = sensitivePermissionMatch[2];
    const items = database.approvals[childId] || [];
    const approval = items.find((item) => item.id === approvalId);
    if (!approval) throw new ApiError({ status: 404, code: "NOT_FOUND", message: "Không tìm thấy yêu cầu phê duyệt." });
    if (!approval.sensitive) throw new ApiError({ status: 409, code: "NOT_SENSITIVE_ROLE", message: "Mục này không phải vai nhạy cảm." });
    if (method !== "PATCH") throw new ApiError({ status: 405, code: "METHOD_NOT_ALLOWED", message: "Thao tác quyền vai không được hỗ trợ." });
    if (body?.permissionRevision && body.permissionRevision !== approval.permissionRevision) throw new ApiError({ status: 409, code: "REVISION_CONFLICT", message: "Quyền vai đã thay đổi. Hãy tải lại trước khi cập nhật." });
    if (!["allow", "revoke"].includes(body?.action)) fieldError("Thao tác quyền vai chưa hợp lệ.", { action: "Chọn allow hoặc revoke." });
    approval.permissionGranted = body.action === "allow";
    approval.permissionRevision += 1;
    approval.permissionUpdatedBy = user.email;
    approval.permissionUpdatedAt = new Date().toISOString();
    writeDatabase(database);
    return clone(approval);
  }

  const approvalsMatch = pathname.match(/^\/children\/([^/]+)\/approvals(?:\/([^/]+))?$/);
  if (approvalsMatch) {
    ownedChild(database, user, approvalsMatch[1]);
    const childId = approvalsMatch[1];
    const approvalId = approvalsMatch[2];
    const items = database.approvals[childId] || [];
    if (method === "GET" && !approvalId) {
      const status = new URLSearchParams(queryString).get("status") || "all";
      const filtered = items.filter((item) => status === "all" || item.status === status);
      return { items: clone(filtered), total: filtered.length };
    }
    const index = items.findIndex((item) => item.id === approvalId);
    if (index < 0) throw new ApiError({ status: 404, code: "NOT_FOUND", message: "Không tìm thấy yêu cầu phê duyệt." });
    if (method === "GET") return clone(items[index]);
    if (method === "PATCH") {
      const approval = items[index];
      if (body?.revision && body.revision !== approval.revision) throw new ApiError({ status: 409, code: "REVISION_CONFLICT", message: "Yêu cầu đã có phiên bản mới. Hãy tải lại trước khi phê duyệt." });
      if (!["approve", "reject"].includes(body?.action)) fieldError("Thao tác phê duyệt chưa hợp lệ.", { action: "Chọn approve hoặc reject." });
      approval.status = body.action === "approve" ? "approved" : "rejected";
      approval.revision += 1;
      approval.reviewedBy = user.email;
      approval.reviewNote = body.note?.trim() || "";
      approval.updatedAt = new Date().toISOString();
      writeDatabase(database);
      return clone(approval);
    }
  }

  if (pathname === "/parent/stories" && method === "GET") {
    requireParent(user);
    const items = database.stories.filter((story) => story.status === "published").map((story) => {
      ensureStoryShape(story);
      const published = story.versions.find((version) => version.id === story.publishedVersionId)?.snapshot;
      if (!published) return null;
      const assetUrl = (id) => database.assets.find((asset) => asset.id === id)?.url || null;
      return { id: story.id, title: published.title, description: published.description, category: published.category,
        imageUrl: assetUrl(published.coverAssetId),
        pages: [...(published.pages || [])].sort((a, b) => a.order - b.order).map((page) => ({ id: page.id, text: page.text, imageUrl: assetUrl(page.backgroundAssetId || published.coverAssetId) })) };
    }).filter(Boolean);
    return { items: clone(items), total: items.length };
  }

  const recommendationMatch = pathname.match(/^\/children\/([^/]+)\/recommendations$/);
  if (recommendationMatch && method === "POST") {
    const childId = recommendationMatch[1];
    ownedChild(database, user, childId);
    const { story } = findStory(database, body?.storyId);
    const published = story.versions.find((version) => version.id === story.publishedVersionId)?.snapshot;
    if (story.status !== "published" || !published) throw new ApiError({ status: 409, code: "NOT_PUBLISHED", message: "Truyện chưa được xuất bản hoặc đã ngừng phát hành." });
    const items = database.library[childId] ||= [];
    let item = items.find((entry) => entry.type === "story" && entry.sourceId === story.id);
    if (!item) {
      item = { id: `recommendation-${childId}-${story.id}`, sourceId: story.id, type: "story", title: published.title, description: published.description, imageUrl: database.assets.find((asset) => asset.id === published.coverAssetId)?.url || null, favorite: false, hidden: false, status: "ready" };
      items.push(item);
    }
    item.recommendedByParent = true;
    item.hidden = false;
    item.updatedAt = new Date().toISOString();
    writeDatabase(database);
    return clone(item);
  }

  const libraryMatch = pathname.match(/^\/children\/([^/]+)\/library(?:\/([^/]+))?$/);
  if (libraryMatch) {
    ownedChild(database, user, libraryMatch[1]);
    const childId = libraryMatch[1];
    const itemId = libraryMatch[2];
    const items = database.library[childId] || [];
    if (method === "GET" && !itemId) {
      const params = new URLSearchParams(queryString);
      const type = params.get("type") || "all";
      const search = params.get("search")?.toLowerCase() || "";
      const filtered = items.filter((item) => (type === "all" || item.type === type) && (!search || `${item.title} ${item.description}`.toLowerCase().includes(search)));
      return { items: clone(filtered), total: filtered.length };
    }
    const index = items.findIndex((item) => item.id === itemId);
    if (index < 0) throw new ApiError({ status: 404, code: "NOT_FOUND", message: "Không tìm thấy nội dung trong thư viện." });
    if (method === "PATCH") {
      if (!["favorite", "hide", "unhide"].includes(body?.action)) fieldError("Thao tác thư viện chưa hợp lệ.", { action: "Chọn favorite, hide hoặc unhide." });
      const item = items[index];
      if (body.action === "favorite") item.favorite = !item.favorite;
      if (body.action === "hide") item.hidden = true;
      if (body.action === "unhide") item.hidden = false;
      item.updatedAt = new Date().toISOString();
      writeDatabase(database);
      return clone(item);
    }
    if (method === "DELETE") {
      const [removed] = items.splice(index, 1);
      writeDatabase(database);
      return clone(removed);
    }
  }

  if (path === "/children" && method === "GET") {
    requireParent(user);
    const items = (database.children[user.id] || []).map(childResponse);
    return { items, total: items.length };
  }

  if (path === "/entitlements" && method === "GET") {
    requireParent(user);
    const entitlement = ensureParentEntitlement(database, user);
    writeDatabase(database);
    return clone(entitlement);
  }

  const childMatch = path.match(/^\/children\/([^/]+)$/);
  if (childMatch) {
    requireParent(user);
    const childId = childMatch[1];
    const children = database.children[user.id] || [];
    const index = children.findIndex((child) => child.id === childId);
    if (index < 0) {
      const belongsToAnotherAccount = Object.values(database.children).some((list) =>
        list.some((child) => child.id === childId),
      );
      throw new ApiError({
        status: belongsToAnotherAccount ? 403 : 404,
        code: belongsToAnotherAccount ? "FORBIDDEN" : "NOT_FOUND",
        message: belongsToAnotherAccount
          ? "Hồ sơ này không thuộc tài khoản của bạn."
          : "Không tìm thấy hồ sơ bé.",
      });
    }
    if (method === "GET") return childResponse(children[index]);
    if (method === "PATCH") {
      validateChild(body);
      const next = {
        ...children[index],
        displayName: body.displayName.trim(),
        birthDate: body.birthDate,
        avatar: body.avatar || children[index].avatar,
        updatedAt: new Date().toISOString(),
      };
      children[index] = next;
      writeDatabase(database);
      return childResponse(next);
    }
  }

  if (path === "/children" && method === "POST") {
    requireParent(user);
    validateChild(body);
    const children = database.children[user.id] || [];
    const entitlement = ensureParentEntitlement(database, user);
    if (children.length >= entitlement.childProfileLimit) {
      throw new ApiError({
        status: 409,
        code: "CHILD_QUOTA_EXCEEDED",
        message: `Gói ${entitlement.plan} đã dùng hết số hồ sơ bé cho phép.`,
      });
    }
    const child = {
      id: `child-${user.id}-${Date.now()}`,
      displayName: body.displayName.trim(),
      birthDate: body.birthDate,
      avatar: body.avatar || "seed",
      linkStatus: "active",
      createdAt: new Date().toISOString(),
    };
    database.children[user.id] = [...children, child];
    database.childSettings[child.id] = { readingTimeLimitMinutes: null, allowedCategories: [], revision: 1, updatedAt: new Date().toISOString() };
    database.approvals[child.id] = [];
    database.library[child.id] = [];
    writeDatabase(database);
    return childResponse(child);
  }

  throw new ApiError({ status: 404, code: "NOT_FOUND", message: "Không tìm thấy nội dung này trong bản dùng thử." });
}

export { SESSION_KEY };
