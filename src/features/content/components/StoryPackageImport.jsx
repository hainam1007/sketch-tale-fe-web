import { useRef, useState } from "react";
import { parseSrtSubtitles, readSrtFile } from "../utils/parseSrt";
import { serializeCompositionString } from "../services/storyComposition";
import { readStoryPackageManifest } from "../services/storyPackageManifest";
import { useHostedStoryAssets as resolveHostedStoryAssets } from "../services/hostedStoryPackage";
import demoHostedAssets from "../services/demoHostedAssets.json";

const types = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", mp3: "audio/mpeg", wav: "audio/wav", m4a: "audio/mp4", srt: "text/plain", txt: "text/plain" };

export default function StoryPackageImport({ disabled, onImport, onBeforeImport, onBusy }) {
  const zipInput = useRef(null);
  const folderInput = useRef(null);
  const [pages, setPages] = useState([]);
  const [roles, setRoles] = useState(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState(false);

  async function prepare(event, zipped) {
    const selected = [...event.target.files];
    event.target.value = "";
    if (!selected.length) return;
    setPages([]);
    setRoles(null);
    setMessage("");
    setBusy(true);
    onBusy(true);
    try {
      if (selected.reduce((sum, file) => sum + file.size, 0) > 100 * 1024 * 1024) throw new Error("Gói truyện tối đa 100 MB.");
      let files = selected;
      if (zipped) {
        const { unzipStoryPackage } = await import("../services/storyPackageArchive");
        const entries = await unzipStoryPackage(await selected[0].arrayBuffer());
        files = Object.entries(entries).map(([name, bytes]) => new File([bytes], name, { type: types[name.split(".").pop().toLowerCase()] || "" }));
      }
      let bundle = await readStoryPackageManifest(files);
      if (bundle) {
        setMessage("Đang kiểm tra tài nguyên đã có trên server…");
        bundle = await resolveHostedStoryAssets(bundle, demoHostedAssets);
        setPages(bundle.pages);
        setRoles(bundle.roles);
        setMessage(`Đã đọc ${bundle.pages.length} trang và ${bundle.roles.length} nhân vật, kèm bố cục và animation.`);
        return;
      }
      const groups = new Map();
      for (const file of files) {
        const name = file.name.split("/").pop();
        if (name.startsWith(".") || name.toLowerCase() === "readme.txt") continue;
        const match = name.match(/^(.+)\.(png|jpe?g|webp|srt|txt|mp3|wav|m4a)$/i);
        if (!match) throw new Error(`File chưa hỗ trợ: ${name}. Chỉ nhập ảnh, SRT, TXT và lời kể.`);
        const key = match[1].toLowerCase();
        const ext = match[2].toLowerCase();
        const field = /^(png|jpe?g|webp)$/.test(ext) ? "backgroundFile" : /^(mp3|wav|m4a)$/.test(ext) ? "audioFile" : ext;
        const group = groups.get(key) || { name: match[1] };
        if (group[field]) throw new Error(`Trùng ${field} cho trang ${group.name}. Hãy dùng tên khác nhau cho từng trang.`);
        group[field] = new File([file], name, { type: types[ext] });
        groups.set(key, group);
      }
      if (!groups.size || groups.size > 50) throw new Error("Gói cần có từ 1 đến 50 trang.");
      const result = [];
      for (const group of [...groups.values()].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))) {
        if (!group.backgroundFile) throw new Error(`Trang ${group.name} thiếu ảnh nền cùng tên.`);
        const subtitles = group.srt ? parseSrtSubtitles(await readSrtFile(group.srt)).map((cue) => ({ ...cue, id: crypto.randomUUID() })) : null;
        const text = (group.txt ? await readSrtFile(group.txt) : (subtitles || []).map((cue) => cue.text).join("\n")) || group.name;
        const encoded = serializeCompositionString({ backgroundMode: "native", subtitles, imageObjects: [], animationClips: [], audioTracks: [] }, []);
        if (!encoded.ok) throw new Error(`${group.name}: ${encoded.issues[0].message}`);
        result.push({ name: group.name, text, subtitles, backgroundFile: group.backgroundFile, audioFile: group.audioFile, compositionJson: encoded.json });
      }
      setPages(result);
      setMessage(`Đã đọc ${result.length} trang. Kiểm tra danh sách rồi chọn Thêm vào truyện.`);
    } catch (error) { setMessage(error.message || "Không đọc được gói truyện."); }
    finally { setBusy(false); onBusy(false); }
  }

  async function commit() {
    if (busy || blocked || disabled || !pages.length) return;
    setBusy(true);
    onBusy(true);
    let completed = 0;
    let importStarted = false;
    try {
      setMessage("Đang lưu chỉnh sửa hiện tại…");
      await onBeforeImport?.();
      importStarted = true;
      await onImport(pages, (count) => { completed = count; setMessage(`Đã xử lý ${count}/${pages.length} cảnh…`); }, roles, false);
      setMessage(`Đã hoàn tất ${completed} cảnh trong gói. Bạn có thể xem thử và chỉnh sửa.`);
      setPages([]);
    } catch (error) {
      if (!importStarted) {
        setMessage(error.message || "Chưa lưu được chỉnh sửa. Gói đã chọn được giữ lại; hãy thử lại.");
        return;
      }
      setBlocked(true);
      setMessage(`Đã hoàn tất ${completed} trang. Dừng nhập: ${error.message}. Nhân vật và trang đang gửi có thể đã được tạo; hãy tải lại và đối chiếu trước khi nhập lại.`);
    } finally { setBusy(false); onBusy(false); }
  }

  return <details className="story-package-import">
    <summary className="workspace-button workspace-button-quiet">Demo</summary>
    <div className="story-package-import-panel">
    {roles && <p>Nhân vật: {roles.map(role => role.name).join(', ')}.</p>}
    <input hidden ref={zipInput} type="file" accept=".zip" onChange={(event) => void prepare(event, true)} />
    <input hidden ref={folderInput} type="file" webkitdirectory="" multiple onChange={(event) => void prepare(event, false)} />
    <div className="story-package-actions">
      <button type="button" className="workspace-button" disabled={disabled || busy || blocked} onClick={() => zipInput.current.click()}>Chọn ZIP</button>
      <button type="button" className="workspace-button" disabled={disabled || busy || blocked} onClick={() => folderInput.current.click()}>Chọn thư mục</button>
    </div>
    {disabled && !busy && !blocked && <p>Hãy hoàn tất lưu hoặc xử lý lỗi đang hiển thị trước khi nhập gói.</p>}
    {message && <p role="status">{message}</p>}
    {!!pages.length && <><ol>{pages.map((page) => <li key={page.name}>{page.name} · {page.subtitles?.length || 0} phụ đề{(page.audioFile || page.hostedAudioUrl) ? " · Có lời kể" : ""}</li>)}</ol><button type="button" className="workspace-button" disabled={disabled || busy || blocked} onClick={() => void commit()}>{busy ? "Đang nhập…" : `Thêm ${pages.length} trang vào truyện`}</button></>}
    </div>
  </details>;
}
