import { useState, useEffect } from "react";
export function createClock() {
  let time = 0;
  const listeners = new Set();
  return {
    read: () => time,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    paint(next) {
      time = next;
      listeners.forEach((fn) => fn());
    },
  };
}
export function useStudioLayout(userId) {
  const key = "sketchtale.studio.layout.v1." + userId;
  const [height, setHeight] = useState(() => {
    try {
      return Number(localStorage.getItem(key)) || 156;
    } catch {
      return 156;
    }
  });
  const [focus, setFocus] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [pan, setPan] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(key, String(height));
    } catch {
      /* optional preference */
    }
  }, [height, key]);
  function fit() {
    setZoom(100);
    setPan(false);
  }
  return {
    height,
    setHeight,
    focus,
    setFocus,
    zoom,
    setZoom,
    pan,
    setPan,
    online,
    fit,
    reset() {
      fit();
      setFocus(false);
      setHeight(156);
    },
  };
}
