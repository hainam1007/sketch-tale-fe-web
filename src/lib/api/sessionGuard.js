import { getTokenPair } from "./authTokenStorage";
import { ApiError } from "./errors";

// Keep the session identity out of query keys and mutation payloads.
export function createSessionGuard() {
  const { sessionId, accessToken } = getTokenPair() ?? {};
  return () => {
    const current = getTokenPair();
    if (!current || (sessionId ? current.sessionId !== sessionId : current.accessToken !== accessToken)) {
      throw new ApiError({ status: 409, code: "SESSION_CHANGED", message: "Tài khoản đã thay đổi. Hãy tải lại trang trước khi tiếp tục." });
    }
  };
}
