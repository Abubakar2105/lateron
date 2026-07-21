// /md/alternatives/[slug] — one competitor comparison as clean Markdown, the
// Markdown twin of app/(routes)/alternatives/[slug]/page.tsx. Prebuilt for every
// known competitor; an unknown slug is a real 404, not a blank render.
import { ALTERNATIVES } from "@/lib/alternatives";
import { renderAlternativeMarkdown } from "@/lib/markdown";

// Prebuild one Markdown response per competitor at build time.
export function generateStaticParams() {
  return ALTERNATIVES.map((a) => ({ slug: a.slug }));
}

// A slug outside the known set 404s instead of rendering dynamically.
export const dynamicParams = false;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
): Promise<Response> {
  const { slug } = await params;
  const md = renderAlternativeMarkdown(slug);

  if (!md) {
    return new Response("Not found", { status: 404 });
  }

  return new Response(md, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
