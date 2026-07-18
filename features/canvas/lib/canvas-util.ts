import { ScreenImage } from "@/features/canvas/types/screens";

export const MAX_SCREEN_WIDTH = 420;
export const MAX_SCREEN_HEIGHT = 630;
export const DRAG_THRESHOLD = 5;
export const PAN_PADDING = 500;
export const MARGIN_VISIBLE = 140;
export const ABSOLUTE_MIN_ZOOM = 0.1;
export const ABSOLUTE_MAX_ZOOM = 3;
export const RESIZE_MIN_W = 150;
export const RESIZE_MAX_W = 900;
export const RESIZE_MIN_H = 120;
export const RESIZE_MAX_H = 1300;

export const clamp = (v: number, min: number, max: number) =>
  Math.min(Math.max(v, min), max);

export type ResizeDir = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";
export const RESIZE_DIRS: ResizeDir[] = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];

export const CURSOR_KEYWORD_FOR_DIR: Record<ResizeDir, string> = {
  n: "ns-resize",
  s: "ns-resize",
  e: "ew-resize",
  w: "ew-resize",
  ne: "nesw-resize",
  sw: "nesw-resize",
  nw: "nwse-resize",
  se: "nwse-resize",
};

export const CURSOR_CLASS_FOR_DIR: Record<ResizeDir, string> = {
  n: "cursor-ns-resize",
  s: "cursor-ns-resize",
  e: "cursor-ew-resize",
  w: "cursor-ew-resize",
  ne: "cursor-nesw-resize",
  sw: "cursor-nesw-resize",
  nw: "cursor-nwse-resize",
  se: "cursor-nwse-resize",
};

export function getHandleStyle(dir: ResizeDir, zoom: number): React.CSSProperties {
  const isCorner = dir.length === 2;
  const cornerSize = 10 / zoom;
  const edgeLen = 22 / zoom;
  const edgeThick = 7 / zoom;
  const offset = -((isCorner ? cornerSize : edgeThick) / 2);
  const style: React.CSSProperties = {
    borderRadius: isCorner ? Math.max(2, 2 / zoom) : 999,
    borderWidth: Math.max(1, 1.5 / zoom),
  };
  if (isCorner) {
    style.width = cornerSize;
    style.height = cornerSize;
  } else if (dir === "n" || dir === "s") {
    style.width = edgeLen;
    style.height = edgeThick;
  } else {
    style.width = edgeThick;
    style.height = edgeLen;
  }
  if (dir.includes("n")) style.top = offset;
  if (dir.includes("s")) style.bottom = offset;
  if (dir.includes("w")) style.left = offset;
  if (dir.includes("e")) style.right = offset;
  if (dir === "n" || dir === "s") {
    style.left = "50%";
    style.marginLeft = -(edgeLen / 2);
  }
  if (dir === "e" || dir === "w") {
    style.top = "50%";
    style.marginTop = -(edgeLen / 2);
  }
  return style;
}

export const getFrameDimensions = (img: ScreenImage) => {
  if (img.displayW && img.displayH) return { w: img.displayW, h: img.displayH };
  if (!img.width || !img.height) return { w: 420, h: 315 };
  const ratio = img.height / img.width;
  let w = img.width;
  let h = img.height;
  if (w > MAX_SCREEN_WIDTH) {
    w = MAX_SCREEN_WIDTH;
    h = w * ratio;
  }
  if (h > MAX_SCREEN_HEIGHT) {
    h = MAX_SCREEN_HEIGHT;
    w = h / ratio;
  }
  return { w: Math.round(w), h: Math.round(h) };
};

export const isLikelyMobile = (img: ScreenImage) => {
  const { w, h } = getFrameDimensions(img);
  return h / w > 1.2;
};

export const getContentBounds = (images: ScreenImage[]) => {
  if (images.length === 0)
    return { minX: -700, minY: -700, maxX: 700, maxY: 700 };
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  images.forEach((img) => {
    const { w, h } = getFrameDimensions(img);
    minX = Math.min(minX, img.x);
    minY = Math.min(minY, img.y);
    maxX = Math.max(maxX, img.x + w);
    maxY = Math.max(maxY, img.y + h);
  });
  return {
    minX: minX - PAN_PADDING,
    minY: minY - PAN_PADDING,
    maxX: maxX + PAN_PADDING,
    maxY: maxY + PAN_PADDING,
  };
};

export const getGroupBounds = (images: ScreenImage[], selectedIds: string[]) => {
  const selected = images.filter((img) => selectedIds.includes(img.id));
  if (selected.length === 0) return null;
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  selected.forEach((img) => {
    const { w, h } = getFrameDimensions(img);
    minX = Math.min(minX, img.x);
    minY = Math.min(minY, img.y);
    maxX = Math.max(maxX, img.x + w);
    maxY = Math.max(maxY, img.y + h);
  });
  return { minX, minY, maxX, maxY, w: maxX - minX, h: maxY - minY };
};

export const getTouchDist = (touches: React.TouchList) => {
  const dx = touches[0].clientX - touches[1].clientX;
  const dy = touches[0].clientY - touches[1].clientY;
  return Math.sqrt(dx * dx + dy * dy);
};