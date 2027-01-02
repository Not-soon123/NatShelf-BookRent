// Pop-up where the admin frames a book cover: drag to move, slider to zoom.
import { assetUrl } from "./api";
import { useState, useRef, useEffect } from "react";
import useLockScroll from "./useLockScroll";

const W = 240,
  H = 300; // frame on screen (4:5, same shape as the book cards)
const OUT = 500; // saved picture width

export default function PhotoFramer({ src, onSave, onCancel }) {
  const [size, setSize] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef(null);
  const img = useRef(null);
  useLockScroll(true);
  const dialog = useRef(null);
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);

  const scale = size ? Math.max(W / size.w, H / size.h) * zoom : 1;
  const w = size ? size.w * scale : W;
  const h = size ? size.h * scale : H;
  const limit = (v, max) => Math.min(max, Math.max(-max, v)); // never show a gap
  const x = limit(offset.x, (w - W) / 2);
  const y = limit(offset.y, (h - H) / 2);
  const left = (W - w) / 2 + x;
  const top = (H - h) / 2 + y;

  const down = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { sx: e.clientX, sy: e.clientY, x, y };
  };
  const move = (e) => {
    const d = drag.current;
    if (d) setOffset({ x: d.x + e.clientX - d.sx, y: d.y + e.clientY - d.sy });
  };
  const stop = () => (drag.current = null);

  const save = () => {
    const k = OUT / W;
    const canvas = document.createElement("canvas");
    canvas.width = OUT;
    canvas.height = H * k;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff"; // transparent PNGs get a white background
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img.current, left * k, top * k, w * k, h * k);
    onSave(canvas.toDataURL("image/jpeg", 0.8));
  };

  return (
    <dialog
      ref={dialog}
      onCancel={onCancel}
      aria-label="Frame the cover"
      className="preview framer m-auto max-h-[92dvh] w-[min(94vw,350px)] overflow-y-auto rounded-2xl bg-surface p-4 text-text sm:p-6"
    >
      <div className="grid justify-items-center gap-4 text-center">
        <h3 className="text-2xl font-semibold">Frame the cover</h3>
        <p className="text-sm text-text-muted">Drag to move. Slide to zoom.</p>
        <div
          className="relative cursor-grab touch-none select-none overflow-hidden rounded ring-2 ring-primary bg-overlay"
          style={{ width: W, height: H }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={stop}
          onPointerCancel={stop}
        >
          <img
            ref={img}
            crossOrigin="anonymous"
            src={assetUrl(src)}
            alt="Cover being framed"
            draggable="false"
            onLoad={(e) => setSize({ w: e.target.naturalWidth, h: e.target.naturalHeight })}
            className="pointer-events-none absolute max-w-none"
            style={{ width: w, height: h, left, top }}
          />
        </div>
        <input
          type="range"
          min="1"
          max="3"
          step="0.01"
          value={zoom}
          onChange={(e) => setZoom(+e.target.value)}
          aria-label="Zoom"
          style={{ width: W }}
        />
        <div className="flex gap-2">
          <button type="button" className="btn" disabled={!size} onClick={save}>
            Save cover
          </button>
          <button type="button" className="btn2" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </dialog>
  );
}
