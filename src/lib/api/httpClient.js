import { mockRequest } from "./mockAdapter";
import { ApiError, normalizeApiError } from "./errors";
import { userFacingHttpError } from "./userFacingErrors";
import { assertDocumentedBackendRoute } from "./backendRoutes";
import {
  clearTokens,
  getAccessToken,
  getTokenPair,
  hasAccessToken,
  setTokenPair,
  ACCESS_TOKEN_KEY,
} from "./authTokenStorage";

const apiBaseUrl = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");
const useMock = import.meta.env.VITE_API_MODE !== "real";
export { ACCESS_TOKEN_KEY, getAccessToken, hasAccessToken };
export const clearAccessToken = clearTokens;

const refreshInFlight = new Map();

function dispatchInvalidSession(error) {
  clearTokens();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("sketchtale:auth-invalid", { detail: error }));
  }
}

function tokenFrom(payload, ...keys) {
  for (const key of keys) {
    const value = payload?.[key] ?? payload?.data?.[key];
    if (typeof value === "string" && value) return value;
  }
  return null;
}

function responseErrorMessage(status, path) {
  if (status === 400 || status === 422) return "Thông tin chưa hợp lệ. Hãy kiểm tra lại rồi thử tiếp.";
  if (status === 401 && path.startsWith("/auth/login")) return "Thông tin đăng nhập chưa đúng. Hãy kiểm tra và thử lại.";
  if (status === 401 && path === "/auth/refresh-token") return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";
  if (status === 401) return "Yêu cầu chưa được chấp nhận. Hãy thử lại hoặc đăng nhập lại.";
  if (status === 403) return "Bạn không có quyền thực hiện thao tác này.";
  if (status === 404) return "Không tìm thấy nội dung bạn cần. Nội dung có thể đã được thay đổi.";
  if (status === 409) return "Dữ liệu đã thay đổi. Hãy tải lại trang trước khi tiếp tục.";
  if (status === 408 || status === 504) return "Phản hồi mất quá nhiều thời gian. Hãy kiểm tra kết nối rồi thử lại.";
  if (status === 413) return "Tệp quá lớn. Hãy chọn tệp nhỏ hơn.";
  if (status === 415) return "Định dạng tệp chưa được hỗ trợ. Hãy chọn tệp có định dạng phù hợp.";
  if (status === 423) return "Tài khoản đang bị khóa. Vui lòng liên hệ hỗ trợ.";
  if (status === 429) return "Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.";
  if (status >= 500) return "Dịch vụ đang gián đoạn. Vui lòng thử lại sau ít phút.";
  return "Chưa thể hoàn tất yêu cầu. Vui lòng thử lại.";
}

function withRefreshLock(action) {
  if (typeof navigator !== "undefined" && navigator.locks?.request) {
    return navigator.locks.request(`sketchtale-auth-refresh:${apiBaseUrl}`, action);
  }
  return action();
}

async function refreshTokens(failedAccessToken, failedSessionId) {
  const currentPair = getTokenPair();
  if (!currentPair?.refreshToken) {
    throw new ApiError({ status: 401, code: "REFRESH_TOKEN_MISSING", message: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại." });
  }
  if (currentPair.accessToken !== failedAccessToken) {
    if (currentPair.sessionId === failedSessionId) return currentPair.accessToken;
    throw new ApiError({ status: 409, code: "SESSION_CHANGED", message: "Tài khoản đã thay đổi trong lúc gửi yêu cầu. Hãy tải lại trang." });
  }
  if (refreshInFlight.has(failedAccessToken)) return refreshInFlight.get(failedAccessToken);

  const pending = withRefreshLock(async () => {
    const pair = getTokenPair();
    if (!pair?.refreshToken) {
      throw new ApiError({ status: 401, code: "REFRESH_TOKEN_MISSING", message: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại." });
    }
    if (pair.accessToken !== failedAccessToken) {
      if (pair.sessionId === failedSessionId) return pair.accessToken;
      throw new ApiError({ status: 409, code: "SESSION_CHANGED", message: "Tài khoản đã thay đổi trong lúc gửi yêu cầu. Hãy tải lại trang." });
    }

    const payload = await realRequest({
      path: "/auth/refresh-token",
      method: "POST",
      body: { refreshToken: pair.refreshToken },
      accessToken: pair.accessToken,
    });
    const accessToken = tokenFrom(payload, "token", "accessToken", "access_token", "jwt", "jwtToken");
    const refreshToken = tokenFrom(payload, "refreshToken", "refresh_token");
    if (!accessToken || !refreshToken) {
      throw new ApiError({ status: 502, code: "INVALID_REFRESH_RESPONSE", message: "Chưa thể duy trì phiên đăng nhập. Vui lòng thử lại." });
    }

    const latestPair = getTokenPair();
    if (!latestPair || latestPair.accessToken !== pair.accessToken || latestPair.refreshToken !== pair.refreshToken) {
      if (latestPair?.accessToken && latestPair.sessionId && latestPair.sessionId === pair.sessionId) return latestPair.accessToken;
      throw new ApiError({ status: 401, code: "SESSION_CHANGED", message: "Phiên đăng nhập đã thay đổi. Vui lòng thử lại." });
    }

    setTokenPair({ accessToken, refreshToken }, pair.rememberSession, pair.sessionId);
    return accessToken;
  });

  refreshInFlight.set(failedAccessToken, pending);
  try {
    return await pending;
  } finally {
    if (refreshInFlight.get(failedAccessToken) === pending) refreshInFlight.delete(failedAccessToken);
  }
}

function tokenExpirationTime(accessToken) {
  try {
    const encodedPayload = accessToken.split(".")[1];
    if (!encodedPayload) return null;
    const base64 = encodedPayload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const claims = JSON.parse(new TextDecoder().decode(bytes));
    return Number.isFinite(claims.exp) ? claims.exp * 1000 : null;
  } catch {
    return null;
  }
}

export async function refreshAccessTokenIfNeeded(bufferMs = 120_000) {
  const pair = getTokenPair();
  if (!pair?.accessToken || !pair.refreshToken) return false;
  const expiresAt = tokenExpirationTime(pair.accessToken);
  if (!expiresAt || expiresAt - Date.now() > bufferMs) return false;

  try {
    await refreshTokens(pair.accessToken, pair.sessionId);
    return true;
  } catch (error) {
    const currentPair = getTokenPair();
    if (
      [401, 423].includes(error?.status) &&
      currentPair?.accessToken === pair.accessToken &&
      currentPair.sessionId === pair.sessionId
    ) {
      dispatchInvalidSession(error);
    }
    throw error;
  }
}

async function realRequest({ path, method, body, signal, skipAuth = false, accessToken, responseType }) {
  assertDocumentedBackendRoute(method, path);
  let response;
  const timeout = AbortSignal.timeout(body instanceof FormData || responseType === "blob" ? 120_000 : 30_000);
  const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
  const isMultipart = typeof FormData !== "undefined" && body instanceof FormData;
  try {
    const requestToken = accessToken === undefined ? (skipAuth ? null : getAccessToken()) : accessToken;
    response = await fetch(`${apiBaseUrl}${path}`, {
      method,
      signal: requestSignal,
      credentials: "omit",
      headers: {
        ...(body && !isMultipart ? { "Content-Type": "application/json" } : {}),
        ...(requestToken ? { Authorization: `Bearer ${requestToken}` } : {}),
      },
      body: body ? (isMultipart ? body : JSON.stringify(body)) : undefined,
    });
  } catch (error) {
    throw normalizeApiError(error);
  }

  if (response.ok && responseType === "blob" && !response.headers.get("content-type")?.includes("text/html")) return response.blob();
  const responseText = await response.text();
  let payload = null;
  if (responseText) {
    try {
      payload = JSON.parse(responseText);
    } catch {
      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("text/plain") && !responseText.trimStart().startsWith("<")) {
        payload = responseText;
      } else if (response.ok) {
        throw new ApiError({ status: 502, code: "INVALID_RESPONSE", message: "Không thể xác nhận phản hồi. Hãy kiểm tra lại dữ liệu trước khi thử lại." });
      }
    }
  }
  if (!response.ok) {
    const problem = payload?.error && typeof payload.error === "object" ? payload.error : payload;
    const error = new ApiError({
      status: response.status,
      ...userFacingHttpError({ status: response.status, path, problem, fallback: responseErrorMessage(response.status, path) }),
      requestId: problem?.requestId || response.headers.get("x-request-id") || undefined,
    });
    // Feature adapters may use this to identify a field, but UI copy must use
    // the curated message above rather than rendering server internals.
    error.serverMessage = problem?.message || problem?.detail || problem?.title || (typeof payload === "string" ? payload : "");
    throw error;
  }
  if (responseType === "created" && response.status !== 201) {
    throw new ApiError({ status: 502, code: "CREATION_UNCONFIRMED", message: "Chưa xác nhận được kết quả tạo mới." });
  }
  if (payload && typeof payload === "object" && Object.prototype.hasOwnProperty.call(payload, "data")) {
    return payload.data;
  }
  return payload;
}

/**
 * Single HTTP boundary for feature services. VITE_API_MODE=real switches to
 * the backend without changing pages or hooks.
 */
export async function apiRequest({ path, method = "GET", body, signal, forceReal = false, skipAuth = false, skipRefresh = false, accessToken, responseType }) {
  try {
    if (useMock && !forceReal) return await mockRequest({ path, method, body, signal });

    const requestPair = skipAuth ? null : getTokenPair();
    // Explicit tokens are only used by detached requests such as logout.
    const requestToken = (skipAuth ? accessToken : requestPair?.accessToken) || null;
    const ensureSameSession = (result) => {
      const currentPair = getTokenPair();
      if (requestPair && (!currentPair || (requestPair.sessionId
        ? currentPair.sessionId !== requestPair.sessionId
        : currentPair.accessToken !== requestPair.accessToken))) {
        throw new ApiError({ status: 409, code: "SESSION_CHANGED", message: "Tài khoản đã thay đổi trong lúc gửi yêu cầu. Hãy tải lại trang." });
      }
      return result;
    };
    try {
      return ensureSameSession(await realRequest({ path, method, body, signal, skipAuth, accessToken: requestToken, responseType }));
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (normalized.status === 423 && requestToken && !skipAuth) {
        const currentPair = getTokenPair();
        if (currentPair?.accessToken === requestToken && currentPair.sessionId === requestPair.sessionId) dispatchInvalidSession(normalized);
        throw normalized;
      }
      if (normalized.status !== 401 || !requestToken || skipAuth || skipRefresh) throw normalized;

      try {
        await refreshTokens(requestToken, requestPair.sessionId);
      } catch (refreshError) {
        const refreshFailure = normalizeApiError(refreshError);
        const currentPair = getTokenPair();
        if ([401, 423].includes(refreshFailure.status) && currentPair?.accessToken === requestToken && currentPair.sessionId === requestPair.sessionId) {
          dispatchInvalidSession(refreshFailure);
        }
        throw refreshFailure;
      }

      if (signal?.aborted) throw Object.assign(new Error("Request cancelled."), { name: "AbortError" });
      const retryPair = getTokenPair();
      if (retryPair && retryPair.sessionId !== requestPair.sessionId) {
        throw new ApiError({ status: 409, code: "SESSION_CHANGED", message: "Tài khoản đã thay đổi trong lúc gửi yêu cầu. Hãy tải lại trang." });
      }
      const retryToken = retryPair?.accessToken;
      if (!retryToken) {
        dispatchInvalidSession(normalized);
        throw normalized;
      }
      try {
        return ensureSameSession(await realRequest({ path, method, body, signal, accessToken: retryToken, skipRefresh: true, responseType }));
      } catch (retryError) {
        const retryFailure = normalizeApiError(retryError);
        const currentPair = getTokenPair();
        // A resource can reject this user with 401 even after refresh succeeded.
        // Only an explicit account lock should invalidate the refreshed session.
        if (retryFailure.status === 423 && currentPair?.accessToken === retryToken && currentPair.sessionId === retryPair.sessionId) {
          dispatchInvalidSession(retryFailure);
        }
        throw retryFailure;
      }
    }
  } catch (error) {
    throw normalizeApiError(error);
  }
}
