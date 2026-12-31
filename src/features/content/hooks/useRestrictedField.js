import { useEffect } from "react";

const selectors = {
  title: "#story-title",
  description: "#story-description",
  roleName: "#quick-character-name, #story-editor-role-name",
  rawText: 'textarea[aria-label^="Nội dung phụ đề"]',
  prompt: '.branch-dialog [name="prompt"]',
  choice: '.branch-dialog [name="text"]',
  question: "#story-editor-quiz-question",
  word: "#story-editor-vocabulary-word",
  meaning: "#story-editor-vocabulary-meaning",
};

export function useRestrictedField(error) {
  useEffect(() => {
    const field = error?.restrictedField;
    if (!field) return;
    const selector = selectors[field] || (/^option[0-9]+$/.test(field) && "#story-editor-quiz-option-" + field.slice(6));
    if (!selector) return;
    let input;
    const clear = () => input?.removeAttribute("aria-invalid");
    const frame = requestAnimationFrame(() => {
      input = document.querySelector(selector);
      if (!input || input.matches(":disabled")) return;
      input.focus();
      input.setAttribute("aria-invalid", "true");
      input.addEventListener("input", clear, { once: true });
    });
    return () => {
      cancelAnimationFrame(frame);
      input?.removeEventListener("input", clear);
      clear();
    };
  }, [error]);
}
