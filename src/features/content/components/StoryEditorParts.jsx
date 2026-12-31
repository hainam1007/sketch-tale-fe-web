import { useState } from "react";
import { CheckCircle, WarningCircle } from "@phosphor-icons/react";
import DismissButton from "../../../components/feedback/DismissButton";

export function EditorPanel({ eyebrow, title, description, action, children, isSaving = false, className = "", hideHeading = false }) {
  return (
    <section className={`story-editor-panel ${className}`}>
      {!hideHeading && <div className="story-editor-panel-heading">
        <div>
          <p className="workspace-eyebrow">{eyebrow}</p>
          <h2>{title}</h2>
          {description && <p>{description}</p>}
        </div>
        {action}
      </div>}
      <fieldset disabled={isSaving} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>{children}</fieldset>
    </section>
  );
}

export function EditorMutationMessage({ mutation, showSuccess = true }) {
  const [dismissedError, setDismissedError] = useState(null);
  if (dismissedError && dismissedError !== mutation.error) setDismissedError(null);
  if (mutation.isError) {
    if (dismissedError === mutation.error) return null;
    if (mutation.error?.mutationAccepted || mutation.error?.mutationOutcomeUnknown) {
      return (
        <div className="editor-mutation-message editor-mutation-error" role="alert">
          <WarningCircle size={17} aria-hidden="true" />
          <div>
            <strong>{mutation.error.message}</strong>
            <button className="workspace-text-link" type="button" onClick={() => window.location.reload()}>Tải lại nội dung để kiểm tra</button>
          </div>
          <DismissButton onClick={() => setDismissedError(mutation.error)} />
        </div>
      );
    }
    return (
      <div className="editor-mutation-message editor-mutation-error" role="alert">
        <WarningCircle size={17} aria-hidden="true" />
        <div>
          <strong>{mutation.error.message}</strong>
          {mutation.error.fieldErrors && !mutation.error.restrictedField && (
            <ul>
              {Object.entries(mutation.error.fieldErrors).map(([field, message]) => (
                <li key={field}>{field}: {message}</li>
              ))}
            </ul>
          )}
        </div>
        <DismissButton onClick={() => setDismissedError(mutation.error)} />
      </div>
    );
  }
  if (mutation.isSuccess && showSuccess) {
    return (
      <p className="editor-mutation-message editor-mutation-success" role="status">
          <CheckCircle size={17} aria-hidden="true" /> Thay đổi đã được lưu.
      </p>
    );
  }
  return null;
}

export function EditorField({ label, name, value, onChange, error, required = false, children, ...props }) {
  const id = `story-editor-${name}`;
  return (
    <div className="editor-field">
      <label htmlFor={id}>{label}{required && <span className="editor-required-mark" aria-hidden="true"> *</span>}</label>
      {children || <input id={id} name={name} value={value} required={required} onChange={(event) => onChange(event.target.value)} {...props} />}
      {error && <small className="editor-field-error">{error}</small>}
    </div>
  );
}
