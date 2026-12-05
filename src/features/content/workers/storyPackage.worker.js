import { unzipSync } from "fflate";

self.onmessage = ({ data }) => {
  try {
    let total = 0;
    const entries = unzipSync(new Uint8Array(data), { filter(entry) {
      total += entry.originalSize;
      if (total > 150 * 1024 * 1024) throw new Error("Gói giải nén vượt 150 MB.");
      return !entry.name.endsWith("/");
    } });
    // Stored ZIP entries may be views into the same input ArrayBuffer. Give
    // each outgoing entry its own buffer so the transfer list never repeats.
    const transferable = Object.fromEntries(Object.entries(entries).map(([name, bytes]) => [name, new Uint8Array(bytes)]));
    self.postMessage({ entries: transferable }, Object.values(transferable).map(bytes => bytes.buffer));
  } catch (error) {
    self.postMessage({ error: error.message || "Không đọc được gói truyện." });
  }
};
