import { ScreenImage } from "@/features/canvas/types/screens";

export const MAX_SCREEN_WIDTH = 420;
export const MAX_SCREEN_HEIGHT = 630;
export const DRAG_THRESHOLD = 5;
export const PAN_PADDING = 500;
export const MARGIN_VISIBLE = 140;
export const ABSOLUTE_MIN_ZOOM = 0.1;
export const ABSOLUTE_MAX_ZOOM = 3;
export const PINCH_DISTANCE_DEAD_ZONE = 6;
export const PINCH_PAN_DEAD_ZONE = 6;
export const PINCH_ZOOM_SENSITIVITY = 0.45;
export const PINCH_PAN_SENSITIVITY = 0.65;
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
  const intrinsicWidth = Math.max(1, img.width);
  const contentHeight = Math.max(1, img.height);
  const width = img.displayW ?? Math.min(intrinsicWidth, MAX_SCREEN_WIDTH);
  const scale = width / intrinsicWidth;

  return {
    w: Math.round(width),
    h: Math.round(contentHeight * scale),
  };
};

export const isLikelyMobile = (img: ScreenImage) => img.viewport === "mobile";

export const getDesignViewportHeight = (viewport: ScreenImage["viewport"]) =>
  viewport === "mobile" ? 844 : 900;

export const getStreamedViewport = (html: string) =>
  /data-viewport=["']mobile["']/i.test(html)
    ? { viewport: "mobile" as const, width: 390 }
    : null;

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

export const getTouchCenter = (touches: React.TouchList) => ({
  x: (touches[0].clientX + touches[1].clientX) / 2,
  y: (touches[0].clientY + touches[1].clientY) / 2,
});

export const getPinchTransform = ({
  startDistance,
  distance,
  startZoom,
  minZoom,
  startCenter,
  center,
  startPan,
}: {
  startDistance: number;
  distance: number;
  startZoom: number;
  minZoom: number;
  startCenter: { x: number; y: number };
  center: { x: number; y: number };
  startPan: { x: number; y: number };
}) => {
  const distanceDelta = distance - startDistance;
  const adjustedDistanceDelta =
    Math.abs(distanceDelta) <= PINCH_DISTANCE_DEAD_ZONE
      ? 0
      : Math.sign(distanceDelta) *
        (Math.abs(distanceDelta) - PINCH_DISTANCE_DEAD_ZONE) *
        PINCH_ZOOM_SENSITIVITY;
  const zoom = clamp(
    startZoom * (1 + adjustedDistanceDelta / Math.max(1, startDistance)),
    minZoom,
    ABSOLUTE_MAX_ZOOM
  );
  const scaleRatio = zoom / startZoom;
  const centerDeltaX = center.x - startCenter.x;
  const centerDeltaY = center.y - startCenter.y;
  const panDeltaX =
    Math.abs(centerDeltaX) <= PINCH_PAN_DEAD_ZONE
      ? 0
      : Math.sign(centerDeltaX) *
        (Math.abs(centerDeltaX) - PINCH_PAN_DEAD_ZONE) *
        PINCH_PAN_SENSITIVITY;
  const panDeltaY =
    Math.abs(centerDeltaY) <= PINCH_PAN_DEAD_ZONE
      ? 0
      : Math.sign(centerDeltaY) *
        (Math.abs(centerDeltaY) - PINCH_PAN_DEAD_ZONE) *
        PINCH_PAN_SENSITIVITY;

  return {
    zoom,
    pan: {
      x: startCenter.x + panDeltaX - (startCenter.x - startPan.x) * scaleRatio,
      y: startCenter.y + panDeltaY - (startCenter.y - startPan.y) * scaleRatio,
    },
  };
};