// A dedicated worker also handles many small ZIP entries without blocking UI.
export function unzipStoryPackage(buffer) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("../workers/storyPackage.worker.js", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }) => {
      worker.terminate();
      if (data.error) reject(new Error(data.error));
      else resolve(data.entries);
    };
    worker.onerror = () => {
      worker.terminate();
      reject(new Error("Không thể giải nén gói truyện. Hãy thử lại."));
    };
    worker.postMessage(buffer, [buffer]);
  });
}
