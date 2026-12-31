export function getAgeGroup(birthYear, currentYear = new Date().getFullYear()) {
  const year = Number(birthYear);
  if (!Number.isInteger(year) || year < 1 || year > currentYear) return "";

  const age = currentYear - year;
  if (age <= 7) return "Ag6to7";
  if (age <= 10) return "Age8to10";
  return "Age11to12";
}
