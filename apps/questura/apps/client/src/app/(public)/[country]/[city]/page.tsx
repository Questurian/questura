import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  CityDashboardPage,
  CityHomepageContent,
  CityHomepagePayloadDebugLogger,
  curatedHomepage,
  fetchCityHomepage,
} from '@/features/CityDashboard';
import { LocationComingSoon } from '@/features/search/components/LocationComingSoon';
import { LocationContentList } from '@/features/search/components/LocationContentList';
import { fetchLocationContent } from '@/features/search/lib/fetchSearch';
import { LIMA_HREF } from '@/lib/routing/peruLaunch';
import { SITE_SHARE_IMAGE } from '@/lib/seo/siteShareCard';
import { cityParams } from '@/lib/routing/publicRouteParams';
import { publicUrlIndex } from '@/lib/routing/publicStaticParams';

// Pre-rendered at build time so a first visitor — often the crawler — is
// served a cached page instead of paying a live render. dynamicParams stays at
// its default, so a city published after the last deploy still renders on
// demand. See src/lib/routing/publicStaticParams.ts.
export async function generateStaticParams() {
  const { pages } = await publicUrlIndex();
  return cityParams(pages);
}

type Props = { params: Promise<{ country: string; city: string }> };
const CONTENT_PAGE_SIZE = 50;

function formatRouteLabel(value: string): string {
  return value
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * The flat content list, fetched only when there is no homepage to render: no
 * homepage row, or one with zero blocks (see curatedHomepage).
 *
 * It used to sit in a `Promise.all` next to `fetchCityHomepage` on every view,
 * which meant a curated city page fetched fifty articles it never displayed —
 * and, worse, inherited that fetch's 300s revalidate. Next takes the shortest
 * revalidate in a render, so the whole route rebuilt every five minutes
 * instead of every hour. Both fetches now agree on an hour, and this one only
 * happens on the path that reads it.
 */
function fetchFallbackContent(country: string, city: string) {
  return fetchLocationContent(
    `${country}|${city}`,
    1,
    undefined,
    CONTENT_PAGE_SIZE,
    'public-page',
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { country, city } = await params;

  // The homepage endpoint carries the location's display name, so a curated
  // city needs no second call to learn what it is called.
  const homepage = await fetchCityHomepage(country, city);
  const hasHomepage = `/${country}/${city}` === LIMA_HREF ? homepage : curatedHomepage(homepage);
  const content = hasHomepage ? null : await fetchFallbackContent(country, city);

  if (!hasHomepage && !content) return {};

  const fallbackLabel = `${formatRouteLabel(city)}, ${formatRouteLabel(country)}`;
  const locationLabel =
    homepage?.location?.label ?? content?.location.label ?? fallbackLabel;

  return {
    title: `${locationLabel} — Questurian`,
    description: `Questurian's ${locationLabel} travel guides: where to stay, where to eat and drink, maps of the places worth your time, and itineraries day by day.`,
    alternates: { canonical: `/${country}/${city}` },
    openGraph: {
      type: 'website',
      siteName: 'Questurian',
      title: `${locationLabel} — Questurian`,
      url: `/${country}/${city}`,
      // Lima uses the site card (lib/seo/siteShareCard.ts); other cities have
      // no picture of their own yet.
      ...(`/${country}/${city}` === LIMA_HREF ? { images: [SITE_SHARE_IMAGE] } : {}),
    },
  };
}

export default async function CityPage({ params }: Props) {
  const { country, city } = await params;

  const homepage = await fetchCityHomepage(country, city);
  const data = curatedHomepage(homepage);

  if (!data && homepage && `/${country}/${city}` === LIMA_HREF) {
    return (
      <section className="min-h-[70vh] bg-background">
        <h1 className="sr-only">{homepage.location?.label ?? 'Lima, Peru'}</h1>
      </section>
    );
  }
  if (!data) {
    const content = await fetchFallbackContent(country, city);
    if (!content) {
      notFound();
    }

    return (
      <section className="min-h-[70vh] bg-background px-[var(--block-gutter)] py-16 text-foreground">
        <div className="mx-auto max-w-3xl">
          <h1 className="mb-8 font-display text-[48px] font-medium leading-[0.95] text-foreground 480:text-[64px] 768:text-[84px]">
            {content.location.label}
          </h1>

          {content.items.length > 0 ? (
            <LocationContentList
              content={content}
              pageHref={(page) =>
                `/search?location=${encodeURIComponent(content.location.locationKey)}&page=${page}`
              }
            />
          ) : (
            // The label reads "Rio De Janeiro, Brazil"; the sentence wants the city.
            <LocationComingSoon place={content.location.label.split(',')[0].trim()} />
          )}
        </div>
      </section>
    );
  }

  return (
    <>
      {/* Dev-only, and gated here rather than inside the component: a client
          component's props are serialized into the HTML whether or not its
          body does anything, so an internal NODE_ENV check still shipped the
          entire homepage payload — 56 kB, a fifth of the page — to every
          reader. This branch is statically false in a production build, so
          the element and its prop are never rendered. */}
      {process.env.NODE_ENV === 'development' ? (
        <CityHomepagePayloadDebugLogger data={data} />
      ) : null}
      <CityHomepageContent location={data.location} pageBlocks={data.pageBlocks} opensPage />
      <CityDashboardPage citySlug={city} countrySlug={country} />
    </>
  );
}
