import type { Metadata } from "next";
import { Geist, Playfair_Display } from "next/font/google";
import "./globals.css";
import { DEFAULT_LOCALE } from "@/lib/i18n/locales";
import { IMAGE_CDN_ORIGIN } from "@/lib/media/imageCdnOrigin";
import { NavigationFeedback } from "@/components/navigation/NavigationFeedback";
import { Journey } from "@/components/observability/Journey";
import { WebVitals } from "@/components/observability/WebVitals";
import { IDENTITY_HINT_SCRIPT } from "@/lib/user/identityHint";
import { NAV_THEME_SCRIPT } from "@/features/Navigation/lib/navTheme";
import { PHOTO_READY_SCRIPT } from "@/lib/media/photoReadyScript";
import { SITE_COUNTER_SCRIPT } from "@/lib/observability/siteCounter";
import { getBackendUrl } from "@/lib/api/api-config";
import { getPublicBaseUrl } from "@/lib/seo/publicBaseUrl";

/*
 * Only the families every route renders belong here: next/font preloads a
 * family on every route whose module graph loads it. DM Sans, Roboto,
 * Geist Mono and Cormorant Garamond are declared in SiteFonts, which the site
 * route groups mount but /join does not.
 */
const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const playfair = Playfair_Display({
  variable: "--font-display",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // Resolves every relative canonical and og:url against the site's own
  // address. Without it they stayed relative, so a copy of the site served
  // from another host (a *.workers.dev URL, say) named itself as canonical.
  metadataBase: new URL(getPublicBaseUrl()),
  // The brand is Questurian. Pages without their own title (/purchase/*,
  // /account*, /subscription/*, /articles, the 404) inherit this one, and it
  // used to read "Questura" — the codebase's name, not the site's. No
  // template on purpose: the pages that set a title already end it with
  // "— Questurian", and a template would print the brand twice.
  title: "Questurian",
  applicationName: "Questurian",
  // favicon.ico, icon.svg, apple-icon.png and manifest.ts sit beside this file
  // and Next links them from every page by file convention.
  description: "Curated city guides, travel maps, itineraries, and local recommendations.",
  // Share-card defaults every page inherits. No title, description or image
  // here: a page without its own og:title is previewed by its <title>, and the
  // site card goes only where a page asks for it (lib/seo/siteShareCard.ts).
  openGraph: { type: "website", siteName: "Questurian", locale: "en_US" },
  twitter: { card: "summary_large_image" },
  // Bing Webmaster Tools ownership check (added 2026-11-28). Bing re-checks
  // it from time to time: removing it unverifies the site in Bing.
  verification: { other: { "msvalidate.01": "B1D20A36B02CF6E247A6C876F15B524B" } },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const DevTools = process.env.NODE_ENV === 'development'
    ? (await import('@/features/DevTools/DevTools')).default
    : null;
  return (
    // The pre-paint scripts below set `data-identity` and `data-nav-theme`
    // before React hydrates.
    // Dark navbar by default: the script only clears this for a saved light choice.
    <html lang={DEFAULT_LOCALE} data-nav-theme="dark" style={{ colorScheme: 'light' }} suppressHydrationWarning>
      <head>
        {/* Before first paint: which navbar controls this reader will get
            (lib/user/identityHint.ts). Must run ahead of the body. */}
        <script dangerouslySetInnerHTML={{ __html: IDENTITY_HINT_SCRIPT }} />
        {/* Before first paint: the reader's navbar colour
            (features/Navigation/lib/navTheme.ts). */}
        <script dangerouslySetInnerHTML={{ __html: NAV_THEME_SCRIPT }} />
        {/* Before the body: photos fade in whole once downloaded, not strip
            by strip (lib/media/photoReady.ts). */}
        <script dangerouslySetInnerHTML={{ __html: PHOTO_READY_SCRIPT }} />
        {/* Cloudflare's visitor count, left out on the owner's own devices
            (`?me`) and off questurian.com (lib/observability/siteCounter.ts). */}
        <script dangerouslySetInnerHTML={{ __html: SITE_COUNTER_SCRIPT }} />
      </head>
      {/* Every photo on the site is served from the image CDN, so a cold visit
          otherwise pays DNS + TLS against a second origin before the first
          image byte moves. Next hoists a plain <link> in JSX into <head>. */}
      {IMAGE_CDN_ORIGIN ? <link rel="preconnect" href={IMAGE_CDN_ORIGIN} /> : null}
      {/* Every page asks the API host `/api/me` with credentials. A preconnect
          in anonymous mode would open a socket the credentialed fetch cannot
          reuse, so this one says use-credentials. */}
      <link rel="preconnect" href={new URL(getBackendUrl()).origin} crossOrigin="use-credentials" />
      <body
        className={`${geistSans.variable} ${playfair.variable} antialiased`}
      >
        <div className="flex min-h-screen min-w-[280px] flex-col overflow-x-clip">
          {children}
        </div>
        <NavigationFeedback />
        <WebVitals />
        <Journey />
        {DevTools ? <DevTools /> : null}
      </body>
    </html>
  );
}
