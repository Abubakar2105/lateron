import type { Metadata } from "next";
import { Jost, Geist } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "sonner";
import { QueryProvider } from "@/context/query-provider";
import  {Analytics} from "@vercel/analytics/next"
import Script from 'next/script';
import { getSiteUrl, SITE_NAME, SITE_DESCRIPTION } from "@/lib/site";
// Both fonts are loaded as variable fonts (one font file each spanning the full
// weight range) with `display:'swap'` so text paints immediately in a fallback
// and swaps when the webfont arrives — no invisible-text (FOIT) delay on first
// paint. Previously Jost enumerated all 9 static weights, pulling 9 separate
// font files; the variable file covers the same range in one request.
const geist = Geist({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

const jostSans = Jost({ subsets: ["latin"], variable: "--font-jost", display: "swap" });

// Origin resolution lives in lib/site.ts so layout, sitemap, and robots agree.
const SITE_URL = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Lateron — AI design agent",
    template: "%s · Lateron",
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "AI design agent",
    "AI UI generator",
    "text to UI",
    "UI mockup generator",
    "AI mockups",
    "prompt to design",
  ],
  // Canonical for the homepage; per-route metadata can override this.
  alternates: {
    canonical: "/",
  },
  // Search engine ownership verification. Next injects these as
  // `google-site-verification` and `yandex-verification` meta tags into <head>.
  verification: {
    google: "MroX9Sseih8sS5KwSjGgTcwNznoK8xAc-tbST_FWz6w",
    yandex: "d4df7f022e952460",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    title: "Lateron — AI design agent",
    description: SITE_DESCRIPTION,
    type: "website",
    url: SITE_URL,
    siteName: SITE_NAME,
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
  // JSON-LD structured data. Search engines and AI answer engines (GEO) read
  // this to describe Lateron in rich results and generated answers. Rendered as
  // a static <script> in the server HTML so crawlers see it without executing JS.
  //
  // Modeled as an @graph of three cross-linked nodes (Organization, WebSite,
  // SoftwareApplication) joined by @id. The cross-references are what let an
  // answer engine resolve "who publishes Lateron" and "what is Lateron" as one
  // entity rather than three loose blobs. Only fields backed by real data are
  // included — no social `sameAs` (no profiles exist) and no FAQPage (Google
  // requires FAQ schema to mirror on-page Q&A, which the site doesn't have).
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: `${SITE_NAME} AI`,
        url: SITE_URL,
        logo: `${SITE_URL}/opengraph-image.png`,
        description:
          "Lateron AI helps teams go from idea to high-fidelity mockups in seconds, not days.",
        contactPoint: {
          "@type": "ContactPoint",
          email: "abubakar16350@gmail.com",
          contactType: "customer support",
        },
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${SITE_URL}/#software`,
        name: SITE_NAME,
        applicationCategory: "DesignApplication",
        operatingSystem: "Web",
        description: SITE_DESCRIPTION,
        url: SITE_URL,
        image: `${SITE_URL}/opengraph-image.png`,
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
    ],
  };

  return (
    <html lang="en" className={cn("font-sans", geist.variable)} suppressHydrationWarning>
      <body className={cn(jostSans.variable, "antialiased")}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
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
