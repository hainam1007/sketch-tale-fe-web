const roleTypes = ["MainCharacter", "Companion", "Supporting", "Other"];
export function normalizeStoryRoleType(value) {
  if (value == null || value === "") return undefined;
  const namedIndex = roleTypes.indexOf(value);
  if (namedIndex >= 0) return namedIndex;
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 && number < roleTypes.length ? number : undefined;
}
