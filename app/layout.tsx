import type { Metadata } from "next";
import { Jost, Geist } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "sonner";
import { QueryProvider } from "@/context/query-provider";
import  {Analytics} from "@vercel/analytics/next"
import Script from 'next/script';
// Both fonts are loaded as variable fonts (one font file each spanning the full
// weight range) with `display:'swap'` so text paints immediately in a fallback
// and swaps when the webfont arrives — no invisible-text (FOIT) delay on first
// paint. Previously Jost enumerated all 9 static weights, pulling 9 separate
// font files; the variable file covers the same range in one request.
const geist = Geist({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

const jostSans = Jost({ subsets: ["latin"], variable: "--font-jost", display: "swap" });

// Resolve the canonical site origin for absolute OG/Twitter URLs. Prefer an
// explicit NEXT_PUBLIC_SITE_URL, then Vercel's per-deployment host, and only
// fall back to localhost in development — so production metadata never points at
// localhost when the env var is missing on a preview/prod deploy.
function resolveSiteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}



export const metadata: Metadata = {
  metadataBase: new URL(resolveSiteUrl()),
  title: {
    default: "Lateron — AI design agent",
    template: "%s · Lateron",
  },
  description:
    "Describe your vision in plain text and Lateron generates high-fidelity, ready-to-share UI mockups in seconds.",
  openGraph: {
    title: "Lateron — AI design agent",
    description:
      "Describe your vision in plain text and Lateron generates high-fidelity, ready-to-share UI mockups in seconds.",
    type: "website",
    images: [
      {
        url: "/opengraph-image.png",
        width: 1200,
        height: 630,
        alt: "Lateron — AI design agent",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Lateron — AI design agent",
    description: "Generate high-fidelity UI mockups from a text prompt.",
    images: ["/opengraph-image.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={cn("font-sans", geist.variable)} suppressHydrationWarning>
      <body className={cn(jostSans.variable, "antialiased")}>
        <Script
          src="https://cloud.umami.is/script.js"
          data-website-id="ce5c402d-ae5f-45b3-b480-c7386667eab8"
          strategy="afterInteractive"
        />
        <QueryProvider>
        <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
            >
            {children}
            <Toaster richColors position="bottom-center" />
            <Analytics/>
          </ThemeProvider>
            </QueryProvider>  
          </body>
    </html>
  );
}
