import { featureApiRequest } from "../../../lib/api/featureApi";
import { validateAssetFile } from "./assetService";

export async function generateNarration(text, signal) {
  const body = text.trim();
  if (!body) throw new Error("Hãy thêm phụ đề cho trang này trước.");
  const blob = await featureApiRequest("content", {
    path: "/audio/azure", method: "POST", body, signal, responseType: "blob",
  });
  const invalid = "Không nhận được bản MP3 hợp lệ. Hãy tạo lại.";
  if (!(blob instanceof Blob) || blob.type.split(";")[0] !== "audio/mpeg" || !blob.size) throw new Error(invalid);
  const file = new File([blob], "loi-ke.mp3", { type: "audio/mpeg" });
  const [error] = Object.values(validateAssetFile(file, "audio"));
  if (error) throw new Error(error);
  const [a,b,c] = new Uint8Array(await file.slice(0, 3).arrayBuffer());
  if (!(a === 73 && b === 68 && c === 51) && !(a === 255 && (b & 0xe6) === 0xe2)) throw new Error(invalid);
  return file;
}
