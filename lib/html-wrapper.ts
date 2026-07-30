function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character] ?? character
  );
}

function escapeScriptValue(value: string): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export function prepareFrameHtml(html: string): string {
  return html
    .replace(/^\s*```(?:html)?\s*/i, "")
    .replace(/\s*```\s*$/i, "")
    .replace(
      /\b(src|srcset|poster|data)\s*=\s*(["'])\s*\2/gi,
      (_match, attribute: string, quote: string) =>
        `${attribute}=${quote}data:,${quote}`
    )
    .replace(
      /url\(\s*(["'])\s*\1\s*\)/gi,
      (_match, quote: string) => `url(${quote}data:,${quote})`
    );
}

export function getExportHtml(html: string, title = "Untitled") {
  const safeTitle = escapeHtml(title);
  const safeHtml = prepareFrameHtml(html);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>${safeTitle}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"/>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@100;200;300;400;500;600;700;800&family=Playfair+Display:wght@400;500;600;700;800;900&family=Plus+Jakarta+Sans:wght@200;300;400;500;600;700;800&display=swap" rel="stylesheet"/>
<script src="https://cdn.tailwindcss.com"></script>
<script src="https://code.iconify.design/iconify-icon/1.0.8/iconify-icon.min.js"></script>
<style type="text/tailwindcss">
*, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: 100%; min-height: 100%; }
body { font-family: "Plus Jakarta Sans", sans-serif; -webkit-font-smoothing: antialiased; }
* { scrollbar-width: none; -ms-overflow-style: none; }
*::-webkit-scrollbar { display: none; }
</style>
</head>
<body>
${safeHtml}
</body>
</html>`;
}

export function getHTMLWrapper(
  html: string,
  title = "Untitled",
  frameId = ""
) {
  const safeTitle = escapeHtml(title);
  const safeFrameId = escapeScriptValue(frameId);
  const safeHtml = prepareFrameHtml(html);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<base href="about:srcdoc"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>${safeTitle}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"/>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@100;200;300;400;500;600;700;800&family=Playfair+Display:wght@400;500;600;700;800;900&family=Plus+Jakarta+Sans:wght@200;300;400;500;600;700;800&display=swap" rel="stylesheet"/>
<script src="https://cdn.tailwindcss.com"></script>
<script src="https://code.iconify.design/iconify-icon/1.0.8/iconify-icon.min.js"></script>
<style type="text/tailwindcss">
*, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: 100%; min-height: 0; }
body { font-family: "Plus Jakarta Sans", sans-serif; -webkit-font-smoothing: antialiased; }
#root { width: 100%; min-height: 0; }
* { scrollbar-width: none; -ms-overflow-style: none; }
*::-webkit-scrollbar { display: none; }
.builder-hover { box-shadow: inset 0 0 0 2px #3b82f6 !important; cursor: pointer !important; }
.builder-selected { box-shadow: inset 0 0 0 2px #2563eb !important; }
.builder-edit-mode * { pointer-events: auto !important; }
</style>
</head>
<body>
<div id="root">
<div class="relative" id="frame-content">
${safeHtml}
</div>
</div>
<script>
(() => {
  const frameId = ${safeFrameId};
  const contentEl = document.getElementById("frame-content");
  let lastHeight = 0;
  let heightCheckTimeout = 0;

  const getContentHeight = () => {
    const documentElement = document.documentElement;
    const body = document.body;
    const contentHeight = contentEl?.getBoundingClientRect().height ?? 0;
    return Math.ceil(Math.max(
      documentElement?.scrollHeight ?? 0,
      documentElement?.offsetHeight ?? 0,
      documentElement?.clientHeight ?? 0,
      body?.scrollHeight ?? 0,
      body?.offsetHeight ?? 0,
      body?.clientHeight ?? 0,
      contentHeight,
      1
    ));
  };

  const sendHeight = () => {
    const height = getContentHeight();
    if (Math.abs(height - lastHeight) <= 5) return;
    lastHeight = height;
    window.parent.postMessage({ type: "FRAME_HEIGHT", frameId, height }, "*");
  };

  const scheduleHeight = () => {
    window.clearTimeout(heightCheckTimeout);
    heightCheckTimeout = window.setTimeout(sendHeight, 50);
  };

  window.addEventListener("message", async (event) => {
    if (event.source !== window.parent || event.data?.frameId !== frameId || !contentEl) return;

    if (event.data.type === "STREAM_HTML" && typeof event.data.html === "string") {
      contentEl.innerHTML = event.data.html;
      scheduleHeight();
      return;
    }

    if (event.data.type !== "CAPTURE_PNG" || typeof event.data.requestId !== "string") return;

    try {
      const width = Math.max(contentEl.scrollWidth, contentEl.offsetWidth, 1);
      const height = Math.max(contentEl.scrollHeight, contentEl.offsetHeight, 1);
      window.parent.postMessage({
        type: "CAPTURE_PNG_RESULT",
        frameId,
        requestId: event.data.requestId,
        snapshot: {
          bodyBackground: window.getComputedStyle(document.body).backgroundColor || "#ffffff",
          documentHtml: document.documentElement.outerHTML,
          height,
          width,
        },
      }, "*");
    } catch (error) {
      window.parent.postMessage({
        type: "CAPTURE_PNG_RESULT",
        frameId,
        requestId: event.data.requestId,
        error: error instanceof Error ? error.message : "PNG capture failed",
      }, "*");
    }
  });

  new ResizeObserver(scheduleHeight).observe(contentEl || document.body);
  new MutationObserver(scheduleHeight).observe(contentEl || document.body, {
    childList: true,
    subtree: true,
    attributes: true,
  });

  window.addEventListener("load", sendHeight);
  document.fonts?.ready.then(sendHeight);
  window.setTimeout(sendHeight, 100);
  window.setTimeout(sendHeight, 500);
})();
</script>
</body>
</html>`;
}
