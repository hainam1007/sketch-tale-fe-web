import { onlineManager } from "@tanstack/react-query";
export { createSessionGuard as createParentSessionGuard } from "../../../lib/api/sessionGuard";

export function requireFamilyConnection() {
  if (!onlineManager.isOnline() || navigator.onLine === false) {
    throw new Error("Chưa gửi thay đổi vì mất kết nối. Hãy thử lại khi có mạng.");
  }
}
