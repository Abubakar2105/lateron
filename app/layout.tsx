import type { Metadata } from "next";
import { Jost, Geist, Fraunces } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "sonner";
import { QueryProvider } from "@/context/query-provider";
import "@/lib/clerk-direct";
import { ClerkProvider } from "@clerk/nextjs";
import  {Analytics} from "@vercel/analytics/next"
import Script from 'next/script';
import { getSiteUrl, SITE_NAME, SITE_DESCRIPTION } from "@/lib/site";
const geist = Geist({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

const jostSans = Jost({ subsets: ["latin"], variable: "--font-jost", display: "swap" });

// Fraunces is the display accent used across the marketing pages (the italic
// serif words like "interfaces" / "actually ship"). It was referenced in the
// markup via font-[family-name:var(--font-fraunces)] but never actually loaded,
// so those words silently fell back to a system serif. Load the italic optical
// axis at the light/regular weights the design uses.
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  style: ["italic", "normal"],
  weight: ["300", "400", "500"],
});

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
    // Markdown twin for AI crawlers/answer engines (see app/md/route.ts).
    types: {
      "text/markdown": "/md",
    },
  },
  // Search engine ownership verification. Next injects these as
  // `google-site-verification` and `yandex-verification` meta tags into <head>.
  verification: {
    google: "MroX9Sseih8sS5KwSjGgTcwNznoK8xAc-tbST_FWz6w",
    yandex: "5c1b8c0ae5bb5c47",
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
    description: "Generate high-fidelity interactive interfaces from a text prompt.",
    images: ["/opengraph-image.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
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
          "Lateron AI helps teams go from idea to high-fidelity interactive interfaces in seconds, not days.",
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
    <html lang="en" className={cn("font-sans", geist.variable, fraunces.variable)} suppressHydrationWarning>
      <body className={cn(jostSans.variable, "antialiased")}>
        <ClerkProvider prefetchUI={false}>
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
        </ClerkProvider>
          </body>
    </html>
  );
}
