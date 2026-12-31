import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  CornersOut,
  CornersIn,
  Minus,
  Plus,
  GridFour,
  Hand,
  ArrowsIn,
} from "@phosphor-icons/react";
import "./studio-tools.css";

export function ClockView({ clock, component: Component, ...props }) {
  const time = useSyncExternalStore(clock.subscribe, clock.read);
  return <Component {...props} playheadMs={time} />;
}

export function TimelineGrip({ height, setHeight }) {
  const start = useRef();
  const resize = (n) =>
    setHeight(Math.max(120, Math.min(Math.round(innerHeight * 0.45), n)));
  return (
    <div
      className="studio-grip"
      role="separator"
      aria-orientation="horizontal"
      tabIndex={0}
      aria-label="Chiều cao dòng thời gian"
      aria-valuenow={height}
      aria-valuemin={120}
      aria-valuemax={Math.round(innerHeight * 0.45)}
      onDoubleClick={() => setHeight(156)}
      onPointerDown={(e) => {
        start.current = e.clientY + e.currentTarget.parentElement.clientHeight;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId))
          resize(start.current - e.clientY);
      }}
      onKeyDown={(e) => {
        if (["ArrowUp", "ArrowDown"].includes(e.key)) {
          e.preventDefault();
          resize(height + (e.key === "ArrowUp" ? 12 : -12));
        }
      }}
    />
  );
}

export function ViewControls({
  layout,
  pages,
  selectPage,
  Thumbnail,
  story,
  assets,
  current,
}) {
  const { zoom, setZoom, pan, setPan, fit, focus, setFocus } = layout;
  const dialog = useRef();
  const [open, setOpen] = useState(false);
  return (
    <div className="studio-view">
      <button
        title="Tất cả trang"
        aria-label="Tất cả trang"
        onClick={() => {
          setOpen(true);
          dialog.current.showModal();
        }}
      >
        <GridFour />
      </button>
      <button
        title="Thu nhỏ trang"
        aria-label="Thu nhỏ trang"
        disabled={zoom <= 50}
        onClick={() => {
          setZoom(zoom - 25);
          if (zoom <= 125) setPan(false);
        }}
      >
        <Minus />
      </button>
      <button title="Vừa khung" onClick={fit}>
        {zoom}%
      </button>
      <button
        title="Phóng to trang"
        aria-label="Phóng to trang"
        disabled={zoom >= 300}
        onClick={() => setZoom(zoom + 25)}
      >
        <Plus />
      </button>
      <button
        title="Kéo khung nhìn khi phóng to"
        aria-label="Kéo khung nhìn"
        disabled={zoom <= 100}
        aria-pressed={pan}
        onClick={() => setPan(!pan)}
      >
        <Hand />
      </button>
      <button
        title={focus ? "Thoát tập trung" : "Tập trung"}
        aria-label={focus ? "Thoát tập trung" : "Tập trung"}
        aria-pressed={focus}
        onClick={() => setFocus(!focus)}
      >
        {focus ? <CornersIn /> : <CornersOut />}
      </button>
      <dialog
        ref={dialog}
        className="studio-grid"
        aria-label="Tất cả trang"
        onClose={() => setOpen(false)}
      >
        <header>
          <strong>{pages.length} trang</strong>
          <button onClick={() => dialog.current.close()}>
            <ArrowsIn /> Đóng
          </button>
        </header>
        {open && (
          <section>
            {pages.map((page, i) => (
              <button
                key={page.id}
                aria-current={page.id === current ? "page" : undefined}
                onClick={() => {
                  selectPage(page);
                  dialog.current.close();
                }}
              >
                <span className="story-page-thumbnail">
                  <Thumbnail story={story} page={page} assets={assets} />
                </span>
                Trang {i + 1}{" "}
                {page.isStartPage
                  ? "· Bắt đầu"
                  : page.isEndingPage
                    ? "· Kết thúc"
                    : page.outgoingChoices?.length
                      ? "· " + page.outgoingChoices.length + " nhánh"
                      : ""}
              </button>
            ))}
          </section>
        )}
      </dialog>
    </div>
  );
}

export function StudioStage({ layout, onSelect, children, pageId, onFile, onAsset }) {
  const ref = useRef();
  const drag = useRef();
  useEffect(() => {
    const el = ref.current;
    const center = () => {
      el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
      el.scrollTop = (el.scrollHeight - el.clientHeight) / 2;
    };
    center();
    const observer = new ResizeObserver(center);
    observer.observe(el);
    return () => observer.disconnect();
  }, [layout.zoom, pageId, layout.focus]);
  return (
    <div
      ref={ref}
      className={"story-canvas-stage-wrap" + (layout.pan ? " pan-mode" : "")}
      style={{ "--view-scale": layout.zoom / 100 }}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files") || e.dataTransfer.types.includes("application/x-sketchtale-image")) e.preventDefault();
      }}
      onDrop={(e) => {
        const assetId = e.dataTransfer.getData("application/x-sketchtale-image");
        if(assetId){
          e.preventDefault();
          const rect=ref.current.querySelector(".story-preview-stage").getBoundingClientRect();
          const at=(n,origin,extent)=>Math.max(0,Math.min(100,Math.round((n-origin)*200/extent)/2));
          onAsset(assetId,{x:at(e.clientX,rect.left,rect.width),y:at(e.clientY,rect.top,rect.height)});
          return;
        }
        if (e.dataTransfer.files.length) {
          e.preventDefault();
          onFile(e.dataTransfer.files[0]);
        }
      }}
      onPointerDownCapture={(e) => {
        if (!layout.pan) return onSelect(e);
        e.stopPropagation();
        drag.current = [
          e.clientX + ref.current.scrollLeft,
          e.clientY + ref.current.scrollTop,
        ];
        ref.current.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (drag.current && ref.current.hasPointerCapture(e.pointerId)) {
          ref.current.scrollLeft = drag.current[0] - e.clientX;
          ref.current.scrollTop = drag.current[1] - e.clientY;
        }
      }}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
    >
      {children}
    </div>
  );
}
