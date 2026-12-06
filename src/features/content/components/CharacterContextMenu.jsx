import { useEffect, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { ArrowsHorizontal, Sparkle, BezierCurve, ArrowUp, ArrowDown, Trash } from "@phosphor-icons/react";

const actions = [
  ["flip", "Lật hướng nhân vật", ArrowsHorizontal],
  ["effects", "Thêm hiệu ứng", Sparkle],
  ["path", "Vẽ đường đi", BezierCurve],
  ["front", "Đưa lên trước", ArrowUp],
  ["back", "Đưa ra sau", ArrowDown],
  ["delete", "Xóa khỏi trang", Trash],
];
export default function CharacterContextMenu({ x, y, name, onAction, onClose }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const menu = ref.current;
    const bounds = menu.getBoundingClientRect();
    menu.style.left = `${Math.max(8, Math.min(x, window.innerWidth - bounds.width - 8))}px`;
    menu.style.top = `${Math.max(8, Math.min(y, window.innerHeight - bounds.height - 8))}px`;
    menu.querySelector("button")?.focus();
  }, [x, y]);
  useEffect(() => {
    function closeOutside(event) { if (!ref.current?.contains(event.target)) onClose(); }
    function keydown(event) {
      if (event.key === "Escape" || event.key === "Tab") { event.preventDefault(); onClose(); return; }
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const items = [...ref.current.querySelectorAll("button")];
      const index = items.indexOf(document.activeElement);
      const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : (index + (event.key === "ArrowUp" ? -1 : 1) + items.length) % items.length;
      items[next].focus();
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", keydown);
    window.addEventListener("resize", onClose);
    window.addEventListener("scroll", onClose, true);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", keydown);
      window.removeEventListener("resize", onClose);
      window.removeEventListener("scroll", onClose, true);
    };
  }, [onClose]);
  return createPortal(<div ref={ref} className="story-character-context-menu" role="menu" aria-label={`Thao tác với ${name}`} style={{ left: x, top: y }} onContextMenu={(event) => event.preventDefault()}>
    <p>{name}</p>
    {actions.map(([id, label, Icon]) => <button type="button" role="menuitem" key={id} className={id === "delete" ? "is-danger" : ""} onClick={() => onAction(id)}><Icon size={17} aria-hidden="true" />{label}</button>)}
  </div>, document.body);
}
