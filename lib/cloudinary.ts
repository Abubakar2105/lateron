/**
 * lib/cloudinary.ts
 *
 * Frame image storage. Generated images used to be persisted as multi-MB
 * base64 data URLs inline in Mongo, which bloated every frame read, the
 * project-detail payload, and the dashboard list. We now upload the bytes to
 * Cloudinary and store only the `secure_url` + `publicId` on the Frame row.
 *
 * The list thumbnail is a Cloudinary transformation URL derived from the same
 * asset (resize + quality/format auto), so we no longer run `sharp` on the
 * request path to build a separate thumbnail blob.
 *
 * Required env (see .env.example):
 *   CLOUDINARY_CLOUD_NAME
 *   CLOUDINARY_API_KEY
 *   CLOUDINARY_API_SECRET
 */

import { v2 as cloudinary } from "cloudinary";

// Configure once at module load. `secure: true` forces https URLs.
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

// All frame images live under one folder so they're easy to find and
// lifecycle-manage in the Cloudinary console.
const FRAME_FOLDER = "screens/frames";

// Per-project canvas snapshots (dashboard list preview) live separately.
const PROJECT_THUMB_FOLDER = "screens/project-thumbs";

// List-thumbnail transformation: ~400px wide, auto format/quality. Cards render
// at ~160px tall in a grid of up to 4, so 400px stays crisp on retina.
const THUMB_TRANSFORM = "c_limit,w_400,q_auto,f_auto";

export interface UploadedImage {
  /** Full-resolution secure https URL — stored in Frame.imageUrl. */
  url: string;
  /** Cloudinary public id — stored in Frame.publicId for later deletion. */
  publicId: string;
  /** Derived transformation URL for the dashboard list mosaic. */
  thumbnailUrl: string;
}

/**
 * Whether an env-configured Cloudinary is available. When false, callers fall
 * back to inline data URLs so local/dev without Cloudinary keys still works.
 */
export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

/**
 * Build the list-thumbnail URL for an already-uploaded asset by injecting the
 * transform into its delivery URL. Works from a stored secure_url without
 * another API call.
 */
export function thumbnailUrlFor(fullUrl: string): string {
  // Cloudinary delivery URLs look like:
  //   https://res.cloudinary.com/<cloud>/image/upload/<version>/<path>
  // Insert the transform segment right after "/upload/".
  return fullUrl.replace("/upload/", `/upload/${THUMB_TRANSFORM}/`);
}

/**
 * Upload a raw base64 PNG payload (no data: prefix) to Cloudinary.
 * Returns the stored URL, public id, and a derived thumbnail URL.
 * Throws on failure — the caller decides whether to fall back or surface it.
 */
export async function uploadFrameImage(pngBase64: string): Promise<UploadedImage> {
  const dataUri = `data:image/png;base64,${pngBase64}`;
  const res = await cloudinary.uploader.upload(dataUri, {
    folder: FRAME_FOLDER,
    resource_type: "image",
    // PNG in, but let Cloudinary optimize delivery format via f_auto on read.
    format: "png",
  });
  return {
    url: res.secure_url,
    publicId: res.public_id,
    thumbnailUrl: thumbnailUrlFor(res.secure_url),
  };
}

export interface UploadedThumbnail {
  /** Secure https URL of the stored (downscaled) snapshot. */
  url: string;
  /** Cloudinary public id, stored on Project.thumbnailPublicId for cleanup. */
  publicId: string;
}

/**
 * Upload a project canvas snapshot (a data URL from the client's html-to-image
 * capture) to Cloudinary. Cloudinary caps the stored asset at ~800px wide via
 * an eager transform so the dashboard preview stays small. Throws on failure —
 * the thumbnail is non-critical, so the caller swallows the error.
 */
export async function uploadProjectThumbnail(dataUrl: string): Promise<UploadedThumbnail> {
  const res = await cloudinary.uploader.upload(dataUrl, {
    folder: PROJECT_THUMB_FOLDER,
    resource_type: "image",
    // Store a bounded, optimized asset — the source capture can be large.
    transformation: [{ width: 800, crop: "limit", quality: "auto", fetch_format: "auto" }],
  });
  return { url: res.secure_url, publicId: res.public_id };
}

/**
 * Load raw image bytes from a stored frame `imageUrl`, which may be either a
 * Cloudinary (or other) https URL or a legacy inline `data:` URL. Used by the
 * edit path to feed the current frame pixels back into OpenAI's edit endpoint.
 * Throws on fetch failure so the caller can refund + surface the error.
 */
// Max bytes we'll pull from a remote image fetch. Bounds memory even if an
// allowed host returns something unexpectedly large.
const MAX_REMOTE_IMAGE_BYTES = 12 * 1024 * 1024;

// Hosts we'll fetch remote image bytes from. Only our own Cloudinary delivery
// host is allowed — this is the SSRF guard: a stored imageUrl can never be
// turned into a fetch of an arbitrary internal/external URL.
function isAllowedRemoteImageHost(url: URL): boolean {
  if (url.protocol !== "https:") return false;
  // res.cloudinary.com (and the cloud-scoped variant) are Cloudinary delivery.
  return url.hostname === "res.cloudinary.com" || url.hostname.endsWith(".cloudinary.com");
}

export async function loadImageBytes(imageUrl: string): Promise<Buffer> {
  if (imageUrl.startsWith("data:")) {
    const base64 = imageUrl.replace(/^data:image\/\w+;base64,/, "");
    return Buffer.from(base64, "base64");
  }

  // Anything not a data: URL must be an https URL on an allow-listed host.
  // Prevents SSRF (internal IPs, cloud metadata, port scanning) if a non-data
  // value ever reaches here.
  let parsed: URL;
  try {
    parsed = new URL(imageUrl);
  } catch {
    throw new Error("Invalid image URL");
  }
  if (!isAllowedRemoteImageHost(parsed)) {
    throw new Error("Image URL host not allowed");
  }

  // Bound the fetch: a slow (even allow-listed) response could otherwise hang
  // the edit request until the platform's function timeout kills it. 15s is
  // generous for a Cloudinary delivery fetch.
  const res = await fetch(parsed, { signal: AbortSignal.timeout(15_000) });
  if (!res.ok) {
    throw new Error(`Failed to fetch base image (${res.status})`);
  }
  const arrayBuf = await res.arrayBuffer();
  if (arrayBuf.byteLength > MAX_REMOTE_IMAGE_BYTES) {
    throw new Error("Remote image too large");
  }
  return Buffer.from(arrayBuf);
}

/**
 * Best-effort delete of a stored asset. Never throws — cleanup failures are
 * logged, not surfaced, so they can't fail the user-facing operation. Safe to
 * call with null/empty (no-op) for legacy frames that have no publicId.
 */
export async function deleteFrameImage(publicId: string | null | undefined): Promise<void> {
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
  } catch (err) {
    console.error("[cloudinary] failed to delete asset:", publicId, err);
  }
}
