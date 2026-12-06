export const CHARACTER_CATEGORIES = [
  [0, "Động vật", "Animal"],
  [1, "Phương tiện", "Vehicle"],
  [2, "Con người", "Human"],
  [3, "Giả tưởng", "Fantasy"],
  [4, "Thiên nhiên và đồ vật", "NatureAndObject"],
];

export function normalizeCharacterCategory(value) {
  if (value == null || value === "") return undefined;
  return CHARACTER_CATEGORIES.find(([id, , name]) => String(id) === String(value) || name === value)?.[0];
}

export function characterCategoryLabel(value) {
  return CHARACTER_CATEGORIES.find(([id]) => id === normalizeCharacterCategory(value))?.[1] || "Chưa chọn nhóm";
}
