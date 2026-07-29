import { toPng } from "html-to-image";

const safeDownloadName = (name?: string | null) =>
  (name || "design").replace(/[^\w.-]+/g, "-").replace(/^-+|-+$/g, "") || "design";

interface CaptureSnapshot {
  bodyBackground: string;
  documentHtml: string;
  height: number;
  width: number;
}

const MAX_CANVAS_DIMENSION = 8_192;
const MAX_CANVAS_AREA = 16_000_000;

export function getPngPixelRatio(width: number, height: number): number {
  const dimensionRatio = MAX_CANVAS_DIMENSION / Math.max(width, height, 1);
  const areaRatio = Math.sqrt(MAX_CANVAS_AREA / Math.max(width * height, 1));
  return Math.min(2, dimensionRatio, areaRatio);
}

function sanitizeSnapshot(documentHtml: string): string {
  const snapshot = new DOMParser().parseFromString(documentHtml, "text/html");
  snapshot
    .querySelectorAll('script, base, link[rel="preconnect"], link[rel="stylesheet"]')
    .forEach((element) => element.remove());
  snapshot.querySelectorAll("*").forEach((element) => {
    for (const attribute of Array.from(element.attributes)) {
      if (attribute.name.toLowerCase().startsWith("on")) {
        element.removeAttribute(attribute.name);
      }
    }
  });
  return `<!DOCTYPE html>${snapshot.documentElement.outerHTML}`;
}

async function renderSnapshot(snapshot: CaptureSnapshot): Promise<string> {
  const captureFrame = document.createElement("iframe");
  captureFrame.setAttribute("aria-hidden", "true");
  captureFrame.style.cssText = [
    "position:fixed",
    "left:-100000px",
    "top:0",
    `width:${snapshot.width}px`,
    `height:${snapshot.height}px`,
    "border:0",
    "pointer-events:none",
    "z-index:-1",
  ].join(";");
  document.body.appendChild(captureFrame);

  try {
    const loaded = new Promise<void>((resolve, reject) => {
      captureFrame.onload = () => resolve();
      captureFrame.onerror = () => reject(new Error("Could not prepare PNG capture"));
    });
    captureFrame.srcdoc = sanitizeSnapshot(snapshot.documentHtml);
    await loaded;

    const captureDocument = captureFrame.contentDocument;
    if (!captureDocument) throw new Error("Could not prepare PNG capture");
    const content = captureDocument.getElementById("frame-content");
    if (!content) throw new Error("Could not prepare PNG capture");

    await captureDocument.fonts?.ready;
    await Promise.all(
      Array.from(captureDocument.images).map((image) => {
        if (image.complete) return Promise.resolve();
        return new Promise<void>((resolve) => {
          image.addEventListener("load", () => resolve(), { once: true });
          image.addEventListener("error", () => resolve(), { once: true });
        });
      })
    );

    return await toPng(content, {
      backgroundColor: snapshot.bodyBackground,
      cacheBust: true,
      canvasHeight: snapshot.height,
      canvasWidth: snapshot.width,
      filter: (node) => node.tagName !== "IFRAME",
      height: snapshot.height,
      pixelRatio: getPngPixelRatio(snapshot.width, snapshot.height),
      skipAutoScale: true,
      skipFonts: true,
      width: snapshot.width,
    });
  } finally {
    captureFrame.remove();
  }
}

export function downloadHtml(html: string, name?: string | null): void {
  const base = safeDownloadName(name);
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const objectUrl = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = `${base}.html`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }
}

export async function downloadFramePng(
  iframe: HTMLIFrameElement,
  frameId: string,
  name?: string | null
): Promise<void> {
  const frameWindow = iframe.contentWindow;
  if (!frameWindow) throw new Error("Design preview is not ready");

  const requestId = crypto.randomUUID();
  const snapshot = await new Promise<CaptureSnapshot>((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      window.removeEventListener("message", handleResult);
      reject(new Error("PNG capture timed out"));
    }, 20_000);

    const handleResult = (event: MessageEvent) => {
      if (
        event.source !== frameWindow ||
        event.data?.type !== "CAPTURE_PNG_RESULT" ||
        event.data.frameId !== frameId ||
        event.data.requestId !== requestId
      ) return;

      window.clearTimeout(timeout);
      window.removeEventListener("message", handleResult);
      if (typeof event.data.error === "string") {
        reject(new Error(event.data.error));
        return;
      }

      const result = event.data.snapshot;
      if (
        typeof result?.documentHtml !== "string" ||
        typeof result?.bodyBackground !== "string" ||
        !Number.isFinite(result?.width) ||
        !Number.isFinite(result?.height)
      ) {
        reject(new Error("PNG capture returned invalid data"));
        return;
      }
      resolve(result as CaptureSnapshot);
    };

    window.addEventListener("message", handleResult);
    frameWindow.postMessage({ type: "CAPTURE_PNG", frameId, requestId }, "*");
  });

  const dataUrl = await renderSnapshot(snapshot);
  const anchor = document.createElement("a");
  anchor.href = dataUrl;
  anchor.download = `${safeDownloadName(name)}.png`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

export async function downloadCanvasFramePng(
  frameId: string,
  name?: string | null
): Promise<void> {
  const iframe = document.querySelector<HTMLIFrameElement>(
    `iframe[data-canvas-frame-id="${CSS.escape(frameId)}"]`
  );
  if (!iframe) throw new Error("Design preview is not ready");
  await downloadFramePng(iframe, frameId, name);
}
