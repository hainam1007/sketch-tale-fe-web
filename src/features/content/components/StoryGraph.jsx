import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { TreeStructure, X, ArrowClockwise, CheckCircle, WarningCircle } from "@phosphor-icons/react";
import { contentService } from "../services/contentService";
import { graphLayout } from "../services/storyGraph";
import "./storyGraph.css";

function GraphView({ graph, story, openPage }) {
  const [list, setList] = useState(() => window.matchMedia("(max-width: 720px)").matches);
  const [focus, setFocus] = useState(null);
  const layout = useMemo(() => graphLayout(graph), [graph]);
  const editable = new Set(story.pages.map(page => page.id));
  const byId = new Map(graph.nodes.map(node => [node.pageId, node]));
  const marked = new Set(graph.issues.map(issue => issue.pageId));
  const Status = graph.valid ? CheckCircle : WarningCircle;
  const info = node => [node.isStartPage && "Bắt đầu", node.isEndingPage && "Kết thúc",
    marked.has(node.pageId) && "Cần sửa", !editable.has(node.pageId) && "Chỉ xem"].filter(Boolean).join(" · ");
  return <>
    <div className="cm-graph-tools">
      <strong className={graph.valid ? "valid" : "invalid"}><Status size={19} aria-hidden="true" />
        {graph.valid ? "Sơ đồ hợp lệ" : graph.issues.length + " vấn đề cần kiểm tra"}
      </strong>
      <div role="group" aria-label="Cách xem sơ đồ">
        <button type="button" aria-pressed={!list} onClick={() => setList(false)}>Sơ đồ</button>
        <button type="button" aria-pressed={list} onClick={() => setList(true)}>Danh sách</button>
      </div>
    </div>
    {!graph.valid && <ul className="cm-graph-warnings">{graph.issues.map(({ message, pageId }) =>
      <li key={message}>{message.replace(/ \(Is(?:Start|Ending)Page = true\)/g, "")} {editable.has(pageId) && <button type="button" onClick={() => openPage(pageId)}>Sửa trang {byId.get(pageId).pageNumber}</button>}</li>)}</ul>}
    <div className="cm-graph-body" role="region" tabIndex={0} aria-label="Các trang và lựa chọn">
      {list ? <ol className="cm-graph-list">{graph.nodes.map(node => <li key={node.pageId}>
        <button type="button" disabled={!editable.has(node.pageId)} onClick={() => openPage(node.pageId)}>
          Trang {node.pageNumber} · {info(node) || node.outgoingChoices.length + " lựa chọn"}
        </button>
        {node.choicePromptText && <p>{node.choicePromptText}</p>}
        {node.outgoingChoices.map((choice, i) => <div key={choice.id || i}>
          {choice.choiceText}{choice.requiredCanFly && " · Bay"}{choice.requiredCanSwim && " · Bơi"} →{" "}
          <button type="button" disabled={!editable.has(choice.targetPageId)} onClick={() => openPage(choice.targetPageId)}>
            {byId.has(choice.targetPageId) ? "Trang " + byId.get(choice.targetPageId).pageNumber : "Thiếu trang đích"}
          </button>
        </div>)}
      </li>)}</ol> : <div className="cm-graph-map" style={{ width: layout.width, height: layout.height }}>
        <svg width={layout.width} height={layout.height} aria-hidden="true">
          <defs><marker id="cm-graph-tip" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6Z" fill="#57728a" /></marker></defs>
          {layout.edges.map(({ path, from, to, choice }, index) => <path key={index} d={path} fill="none"
            stroke={focus === from ? "#976400" : "#57728a"} strokeWidth={focus === from ? 3 : 2}
            strokeDasharray={choice.requiredCanFly || choice.requiredCanSwim ? "6 4" : undefined}
            opacity={!focus || focus === from || focus === to ? 1 : .2} markerEnd="url(#cm-graph-tip)">
            <title>{choice.choiceText}</title>
          </path>)}
        </svg>
        {graph.nodes.map(node => {
          const { x, y } = layout.positions.get(node.pageId);
          const summary = info(node);
          return <button key={node.pageId} type="button" style={{ left:x, top:y }}
            className={marked.has(node.pageId) ? "problem" : node.isStartPage ? "start" : node.isEndingPage ? "end" : ""}
            disabled={!editable.has(node.pageId)} onClick={() => openPage(node.pageId)}
            onMouseEnter={() => setFocus(node.pageId)} onMouseLeave={() => setFocus(null)}
            onFocus={() => setFocus(node.pageId)} onBlur={() => setFocus(null)}>
            {node.backgroundUrl && node.backgroundUrl !== "string" && <img alt="" loading="lazy" src={node.backgroundUrl} />}
            <b>Trang {node.pageNumber}</b>
            <small>{summary || node.outgoingChoices.length + " lựa chọn"}</small>
          </button>;
        })}
      </div>}
    </div>
    <small className="cm-graph-note">{list ? "Chọn số trang để chỉnh sửa." : "Chọn trang để sửa · Nét đứt là lựa chọn cần biết bay hoặc bơi."}</small>
  </>;
}

function GraphDialog({ story, result, refresh, onClose, openPage }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  return <dialog ref={dialog} className="cm-graph" aria-label="Sơ đồ truyện" onCancel={onClose}>
    <div className="cm-graph-content">
      <header>
        <div><h2>Sơ đồ truyện</h2><span>{story.title} · {result?.graph?.nodes.length ?? story.pages.length} trang</span></div>
        <button type="button" aria-label="Đóng sơ đồ" onClick={onClose}><X size={20} /></button>
      </header>
      {!result ? <p role="status">Đang kiểm tra sơ đồ…</p> : result.graph ?
        <GraphView graph={result.graph} story={story} openPage={openPage} /> :
        <p role="alert">Không tải được sơ đồ. {result.message}</p>}
      <footer>
        <span>Kiểm tra trên dữ liệu đã lưu</span>
        <button type="button" disabled={!result} onClick={refresh}>
          <ArrowClockwise size={16} />{result?.graph ? "Kiểm tra lại" : "Thử lại"}
        </button>
      </footer>
    </div>
  </dialog>;
}

export default function StoryGraph({ story, disabled, publishError, selectPage, onOpen, active }) {
  const navigate = useNavigate();
  const request = useRef(null);
  const [view, setView] = useState(null);
  const [dismissed, setDismissed] = useState(null);
  const failure = publishError !== dismissed && (publishError?.graph || publishError?.graphFailure) ? publishError : null;
  useEffect(() => () => { request.current?.abort(); request.current = null; }, [story.id]);
  async function refresh() {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    const storyId = story.id;
    setDismissed(publishError);
    setView({ storyId });
    try {
      const graph = await contentService.getStoryGraph({ storyId, signal: controller.signal });
      if (!controller.signal.aborted) setView({ storyId, result: { graph } });
    } catch (error) {
      if (!controller.signal.aborted) setView({ storyId, result: { message: error.message || "Hãy kiểm tra kết nối." } });
    } finally {
      if (request.current === controller) request.current = null;
    }
  }
  function close() {
    request.current?.abort();
    request.current = null;
    setView(null);
    setDismissed(publishError);
  }
  function openPage(id) {
    close();
    if (selectPage) selectPage(story.pages.find(page => page.id === id));
    else navigate(`/content/stories/${story.id}/pages?pageId=${encodeURIComponent(id)}&tool=branches`);
  }
  return <>
    <button type="button" className="workspace-button workspace-button-quiet" disabled={disabled}
      aria-pressed={active} title={onOpen ? "Thiết kế rẽ nhánh" : "Xem sơ đồ các trang đã lưu"} onClick={onOpen || refresh}><TreeStructure size={16} aria-hidden="true" /> Sơ đồ</button>
    {(view?.storyId === story.id || failure) && <GraphDialog key={story.id} story={story} refresh={refresh}
      result={failure ? { graph: failure.graph, message: failure.graphFailure } : view?.result} onClose={close} openPage={openPage} />}
  </>;
}
