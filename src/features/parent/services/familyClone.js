import { readField } from "./parentReaderModel.js";

// Retain only fields used by the clone, before the reader hydrates media.
const pageContent = [
  "pageNumber", "rawText", "backgroundUrl", "audioNarrationUrl",
  "compositionJson", "isStartPage", "isEndingPage", "choicePromptText", "choicePromptAudioUrl",
];
const fields = ["updatedAt", ...pageContent];
const choiceContent = [
  "displayOrder", "choiceText",
  "choiceAudioUrl", "choiceIconUrl", "requiredCanFly", "requiredCanSwim",
];

const choiceFields = ["id", "sourcePageId", "targetPageId", ...choiceContent];

export function templateSnapshot(page) {
  const choices = readField(page, "outgoingChoices") ?? [];
  if (!Array.isArray(choices)) return null;
  const links = [];
  for (const choice of choices) {
    if (!choice || typeof choice !== "object" || Array.isArray(choice)) return null;
    links.push(JSON.stringify(choiceFields.map(key => readField(choice, key))));
  }
  // A response can reorder rows without changing their explicit displayOrder.
  return { values: fields.map(key => readField(page, key) ?? null), links: links.sort() };
}

export function matchesTemplate(story, rows) {
  if (!Array.isArray(rows) || !rows.length || rows.length !== story.pages.length) return false;
  const known = new Map(story.pages.map(page => [page.id, page.templateSnapshot]));
  if (known.size !== rows.length) return false;
  return rows.every(row => {
    const id = readField(row, "id");
    const previous = known.get(id);
    if (!id || !previous || readField(row, "storyTemplateId") !== story.id ||
        ![2, "Active"].includes(readField(row, "status"))) return false;
    known.delete(id);
    const current = templateSnapshot(row);
    return current && previous.values.every((value, i) => value === current.values[i]) &&
      previous.links.length === current.links.length &&
      previous.links.every((link, i) => link === current.links[i]);
  });
}

// Compare each graph in its own ID space. Never write inferred IDs back.
function graphContent(pages) {
  const numbers = new Map();
  const unique = new Set();
  for (const page of pages) {
    const id = readField(page, "id");
    const number = readField(page, "pageNumber");
    if (!id || numbers.has(id) || !Number.isInteger(number) || number < 1 || unique.has(number)) return null;
    numbers.set(id, number);
    unique.add(number);
  }
  const content = new Map();
  for (const page of pages) {
    const id = readField(page, "id");
    const links = [];
    const choices = readField(page, "outgoingChoices") ?? [];
    if (!Array.isArray(choices)) return null;
    for (const choice of choices) {
      const target = numbers.get(readField(choice, "targetPageId"));
      if (!target || readField(choice, "sourcePageId") !== id) return null;
      links.push(JSON.stringify([target, ...choiceContent.map(key => readField(choice, key))]));
    }
    content.set(numbers.get(id), JSON.stringify([pageContent.map(key => readField(page, key)), links.sort()]));
  }
  return content;
}

export function matchesCopy(template, pages) {
  if (!pages.length || template.length !== pages.length ||
      pages.some(page => ![2, "Active"].includes(page.status))) return false;
  const original = graphContent(template);
  const copy = graphContent(pages);
  if (!original || !copy) return false;
  for (const [number, value] of original) if (copy.get(number) !== value) return false;
  return true;
}
