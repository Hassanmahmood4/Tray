import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/footer/site-footer";
import { LOADER_SCRIPT, PageLoader } from "@/components/page-loader";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
});

const title = "Tray: your screenshots, stacked and waiting";
const description =
  "Tray is a free Mac menu bar app that keeps your recent screenshots, so a new one never wipes out the last one on your clipboard.";

// The preview image comes from app/opengraph-image.png (with its .alt.txt), which
// Next.js turns into og:image tags. X reads those too when there is no twitter:image.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title,
  description,
  openGraph: {
    type: "website",
    siteName: "Tray",
    url: "/",
    title,
    description,
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={archivo.variable} suppressHydrationWarning>
      <body className="surface-aluminum min-h-dvh">
        {/* Runs before anything renders: shows the loader and starts the page at the top */}
        <script dangerouslySetInnerHTML={{ __html: LOADER_SCRIPT }} />
        <PageLoader />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-paper focus:px-3 focus:py-2"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
