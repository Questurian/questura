import Link from '@/components/navigation/PublicLink'
import { PublicImage } from '@/components/media/PublicImage'
import { LIMA_HREF } from '@/lib/routing/peruLaunch'

import type { InstagramLinkCard, InstagramLinkKind } from './fetchInstagramLinks'

const KIND_LABEL: Record<InstagramLinkKind, string> = {
  articles: 'Guide',
  maps: 'Map guide',
  itineraries: 'Itinerary',
}

const kicker = 'text-[10.5px] font-semibold uppercase leading-none tracking-[0.22em] text-accent'

function Photo({ item, priority, sizes }: { item: InstagramLinkCard; priority: boolean; sizes: string }) {
  return (
    <div data-photo-frame className="relative h-full w-full overflow-hidden bg-photo-placeholder">
      {item.thumbnail ? (
        <PublicImage
          src={item.thumbnail.url}
          alt={item.thumbnail.alt ?? ''}
          width={1200}
          height={800}
          sizes={sizes}
          priority={priority}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      ) : null}
    </div>
  )
}

/**
 * The page the Instagram bio link opens (owner, 2026-12-04). It never says so:
 * a reader who came from a reel just sees the newest pages, well presented,
 * and taps the one they want (owner: "smoothly get them into the site").
 * Newest first: the lead page large, the rest as a photo grid that feels like
 * the feed they came from. Square corners, warm ground, blue kickers.
 */
export function InstagramLinksPage({ items }: { items: InstagramLinkCard[] }) {
  const [lead, ...rest] = items

  return (
    <section className="min-h-[70vh] bg-background px-[var(--block-gutter)] pb-20 pt-8 text-foreground 768:pt-14">
      <div className="mx-auto max-w-[1040px]">
        <header className="mb-7 border-b-[3px] border-double border-foreground/80 pb-5 768:mb-10">
          <p className={`${kicker} mb-3`}>Lima, Peru</p>
          <h1 className="font-display text-[38px] font-medium leading-none text-foreground 480:text-[48px] 768:text-[64px]">
            Latest
          </h1>
        </header>

        {!lead ? (
          <p className="text-[15px] leading-6 text-foreground/75">
            Start with{' '}
            <Link href={LIMA_HREF} className="text-accent underline underline-offset-2">
              our guide to Lima
            </Link>
            .
          </p>
        ) : (
          <>
            <Link href={lead.href} className="group mb-10 block 768:mb-14 768:grid 768:grid-cols-[1.35fr_1fr] 768:items-center 768:gap-10">
              <div className="aspect-[3/2] w-full">
                <Photo item={lead} priority sizes="(min-width: 768px) 600px, 100vw" />
              </div>
              <div className="mt-4 768:mt-0">
                <p className={`${kicker} mb-2.5`}>{KIND_LABEL[lead.kind] ?? 'Guide'}</p>
                <h2 className="font-display text-[26px] leading-[1.12] text-foreground group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4 480:text-[30px] 768:text-[36px]">
                  {lead.title}
                </h2>
                {lead.excerpt ? (
                  <p className="mt-3 line-clamp-3 text-[15px] leading-[1.55] text-foreground/70">{lead.excerpt}</p>
                ) : null}
              </div>
            </Link>

            {rest.length > 0 ? (
              <ul className="grid grid-cols-2 gap-x-3 gap-y-7 480:gap-x-5 768:grid-cols-3 768:gap-x-7 768:gap-y-10">
                {rest.map((item, index) => (
                  <li key={`${item.kind}:${item.id}`}>
                    <Link href={item.href} className="group block">
                      <div className="aspect-square w-full">
                        <Photo item={item} priority={index < 2} sizes="(min-width: 768px) 330px, 50vw" />
                      </div>
                      <p className={`${kicker} mb-1.5 mt-3`}>{KIND_LABEL[item.kind] ?? 'Guide'}</p>
                      <h3 className="font-display text-[16.5px] leading-[1.22] text-foreground group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4 480:text-[19px] 768:text-[21px]">
                        {item.title}
                      </h3>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        )}

        <div className="mt-14 border-t border-foreground/14 pt-6">
          <Link
            href={LIMA_HREF}
            className="font-mono text-[12.5px] font-bold uppercase tracking-[0.04em] text-accent underline underline-offset-4"
          >
            More: the Lima guide
          </Link>
        </div>
      </div>
    </section>
  )
}
