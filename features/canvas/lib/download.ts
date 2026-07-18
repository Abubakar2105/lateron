/**
 * features/canvas/lib/download.ts
 *
 * Force-download an image to the user's disk.
 *
 * The naive `<a download href={cloudinaryUrl}>` approach does NOT work: the
 * HTML `download` attribute is ignored for cross-origin URLs, so clicking it
 * just navigates/opens the image in a new tab instead of saving it. To actually
 * save the file we fetch the bytes and hand the browser a same-origin blob: URL,
 * for which `download` is honored.
 */

/** Turn an arbitrary name into a safe PNG filename. */
function toFileName(name: string | null | undefined): string {
  const base = (name || "design").replace(/[^\w.-]+/g, "-").replace(/^-+|-+$/g, "");
  return `${base || "design"}.png`;
}

/**
 * Download a single image by URL. Fetches the bytes into a blob so the browser
 * saves the file rather than opening it (works for cross-origin Cloudinary URLs
 * and inline data: URLs alike). Throws on fetch failure so callers can surface
 * an error.
 */
export async function downloadImage(url: string, name?: string | null): Promise<void> {
  const res = await fetch(url, { mode: "cors" });
  if (!res.ok) throw new Error(`Failed to fetch image (${res.status})`);
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  try {
    const a = document.createElement("a");
    a.href = objectUrl;
    a.download = toFileName(name);
    document.body.appendChild(a);
    a.click();
    a.remove();
  } finally {
    // Revoke on the next tick so the click has committed to the download.
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }
}
