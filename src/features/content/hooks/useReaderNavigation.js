import { useCallback, useMemo, useState } from "react";
import { canResumePath, readerGraph } from "../services/readerBranches";

export function useReaderNavigation(pages, roles, preview = false, initialPageId = "", initialPath = []) {
  const graph = useMemo(() => readerGraph(pages, roles, preview), [pages, roles, preview]);
  const [visit, setVisit] = useState({ path: preview && initialPageId ? [initialPageId] : initialPath, complete: false, sequence: 0 });
  const finish = useCallback(() => setVisit(current => ({ ...current, complete: true })), []);
  const { path } = visit;
  const firstId = graph.start?.id;
  // The first successful load can follow an empty loading render.
  if (!preview && firstId && !path.length) setVisit({ ...visit, path: [firstId] });
  const linear = graph.legacy && !preview;
  // A story converted to linear reading no longer needs the former choice history.
  if (linear && path.length > 1 && graph.byId.has(path.at(-1))) {
    setVisit({ ...visit, path: [path.at(-1)] });
  }
  const positionLost = useMemo(
    () => !preview && !graph.error && pages.length > 0 && !canResumePath(graph, path),
    [graph, pages.length, path, preview],
  );
  const page = positionLost ? undefined : path.length ? graph.byId?.get(path.at(-1)) : graph.start;
  const index = pages.indexOf(page);
  const ending = graph.legacy ? index === pages.length - 1 : page?.isEndingPage === true;
  function move(next) {
    // Restarting on the first page must also dispose its audio and reset progress.
    setVisit(current => ({ path: next, complete: false, sequence: current.sequence + 1 }));
  }
  return {
    page, path, index, ending, positionLost, legacy: graph.legacy, total: pages.length, complete: visit.complete, finish,
    error: graph.error || (!page && pages.length ? "Trang đang đọc không còn khả dụng." : ""),
    choices: graph.edges?.get(page?.id) || [],
    trapped: preview && graph.exits && !graph.exits.has(page?.id),
    canBack: linear ? index > 0 : path.length > 1,
    back: () => move(linear ? [pages[index - 1].id] : path.slice(0, -1)),
    restart: () => move([]),
    go: target => move(linear ? [pages[index + 1].id] : [...(path.length ? path : [page.id]), target ?? pages[index + 1].id]),
    key: page?.id + ":" + visit.sequence,
  };
}
