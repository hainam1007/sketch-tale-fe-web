function normalize(value) {
  return (value || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replaceAll("đ", "d").trim().replace(/\s+/g, " ");
}

export function filterAssetsByName(assets, search) {
  const query = normalize(search);
  return query ? assets.filter(asset => normalize(asset.name).includes(query)) : assets;
}

export function galleryFileName(url) {
  const name = url.split(/[?#]/, 1)[0].split("/").pop() || "Ảnh đã tải lên";
  try { return decodeURIComponent(name); }
  catch { return name; }
}
