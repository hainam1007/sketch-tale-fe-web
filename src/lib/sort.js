const nameCollator = new Intl.Collator("vi", { sensitivity: "base", numeric: true });

export function compareNames(left, right) {
  const a = String(left ?? "").trim();
  const b = String(right ?? "").trim();
  if (!a || !b) return a ? -1 : b ? 1 : 0;
  return nameCollator.compare(a, b);
}

export function sortByName(items, getName = (item) => item.name) {
  return [...items].sort((left, right) =>
    compareNames(getName(left), getName(right)) || compareNames(left.id, right.id),
  );
}
