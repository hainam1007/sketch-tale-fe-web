import { useCallback, useRef } from "react";

export function useReaderFocus() {
  const pending = useRef(false);
  // Rechecking availability temporarily removes the whole reader, including dialogs.
  const readerRef = useCallback(shell => () => {
    if (shell.contains(document.activeElement)) pending.current = "refresh";
  }, []);
  // Only keyboard and assistive activations need a new focus target after a turn.
  const turn = action => event => {
    pending.current = event.detail === 0 ? "turn" : false;
    action();
  };
  const onStageReady = useCallback(element => {
    if (!pending.current) return;
    const reason = pending.current;
    pending.current = false;
    if (reason === "turn" || document.activeElement === document.body) element.focus();
  }, []);
  return { turn, onStageReady, readerRef };
}
