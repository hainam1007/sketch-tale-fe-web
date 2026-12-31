import { createContext, useContext, useState, useSyncExternalStore } from "react";
import { onlineManager } from "@tanstack/react-query";
import { createSessionGuard } from "../../lib/api/sessionGuard";

export function useAdminOnline() {
  return useSyncExternalStore(onlineManager.subscribe, () => onlineManager.isOnline());
}

// Lazy tabs inherit the account that opened their parent page.
export const AdminSessionContext = createContext(null);

export function useAdminSession(mock = false) {
  const parent = useContext(AdminSessionContext);
  const [check] = useState(() => mock ? () => {} : parent ?? createSessionGuard());
  return check;
}
