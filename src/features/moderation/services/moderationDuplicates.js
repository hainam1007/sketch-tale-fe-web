export function normalizeModerationValue(value) {
  return String(value || "").normalize("NFC").trim().replace(/\s+/gu, " ").toLocaleLowerCase("vi");
}

export function findModerationDuplicate(items, kind, value, excludedId) {
  const target = normalizeModerationValue(value);
  if (!target) return null;
  const field = kind === "restrictedKeywords" ? "keyword" : "name";
  return items.find(item => item.id !== excludedId && normalizeModerationValue(item[field]) === target) || null;
}
