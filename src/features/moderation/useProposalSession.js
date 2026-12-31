import { useEffect, useRef, useState } from "react";
import { createSessionGuard } from "../../lib/api/sessionGuard";

export function useProposalSession() {
  const [checkSession] = useState(() => createSessionGuard());
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  return () => {
    if (!mounted.current) throw new Error("Bạn đã rời trang đề xuất.");
    checkSession();
  };
}
