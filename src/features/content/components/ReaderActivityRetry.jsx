import { useLayoutEffect, useRef } from "react";

// Keep keyboard focus local to the page that started the retry.
export default function ReaderActivityRetry({
  status, error, onRetry, label, successTarget, statusClass, errorClass, buttonClass,
}) {
  const message = useRef(null);
  const button = useRef(null);
  const destination = useRef(null);

  function retry(event) {
    destination.current = event.detail === 0 ? successTarget(event.currentTarget) : null;
    onRetry();
  }

  useLayoutEffect(() => {
    const target = destination.current;
    if (!target) return;
    const active = document.activeElement;
    if (active !== document.body && active !== message.current && active !== button.current) {
      destination.current = null;
      return;
    }
    if (status) {
      message.current?.focus();
      return;
    }
    destination.current = null;
    if (error) button.current?.focus();
    else if (target.isConnected) target.focus();
  }, [status, error]);

  if (status) return <p ref={message} className={statusClass} role="status" tabIndex={-1}>{status}</p>;
  if (!error) return null;
  return <p className={errorClass} role="alert">
    {error}
    {onRetry && <> <button ref={button} className={buttonClass} type="button" onClick={retry}>{label}</button></>}
  </p>;
}
