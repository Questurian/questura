import Link from '@/components/navigation/PublicLink'
import { PublicImage } from '@/components/media/PublicImage'
import { LIMA_HREF } from '@/lib/routing/peruLaunch'

import type { InstagramLinkCard, InstagramLinkKind } from './fetchInstagramLinks'

const KIND_LABEL: Record<InstagramLinkKind, string> = {
  articles: 'Guide',
  maps: 'Map guide',
  itineraries: 'Itinerary',
}

/**
 * The page the Instagram bio link opens (owner, 2026-12-04). A reel tells half
 * the story; the reader taps the bio, finds the reel's page here, and reads the
 * rest. Newest first. Built for a phone: one column of square photo, kind,
 * title and a two-line dek, hairlines between rows, no boxes or rounded
 * corners (the site's sharp editorial look).
 */
export function InstagramLinksPage({ items }: { items: InstagramLinkCard[] }) {
  return (
    <section className="min-h-[70vh] bg-background px-[var(--block-gutter)] pb-20 pt-10 text-foreground 768:pt-14">
      <div className="mx-auto max-w-2xl">
        <header className="mb-8">
          <p className="mb-4 text-[11px] font-semibold uppercase leading-none tracking-[0.28em] text-accent">
            From Instagram
          </p>
          <h1 className="font-display text-[34px] font-medium leading-[1.05] text-foreground 480:text-[44px]">
            The full story behind every reel
          </h1>
          <p className="mt-4 text-[15px] leading-6 text-foreground/70">
            Tap the one you watched. Newest at the top.
          </p>
        </header>

        {items.length === 0 ? (
          <p className="border-t border-foreground/14 pt-6 text-[15px] leading-6 text-foreground/75">
            New reels land here soon. Until then, start with{' '}
            <Link href={LIMA_HREF} className="text-accent underline underline-offset-2">
              our guide to Lima
            </Link>
            .
          </p>
        ) : (
          <ol className="border-t border-foreground/14">
            {items.map((item, index) => (
              <li key={`${item.kind}:${item.id}`} className="border-b border-foreground/14">
                <Link href={item.href} className="group flex gap-4 py-4 480:gap-5 480:py-5">
                  <div
                    data-photo-frame
                    className="relative h-[88px] w-[88px] shrink-0 overflow-hidden bg-photo-placeholder 480:h-[112px] 480:w-[112px]"
                  >
                    {item.thumbnail ? (
                      <PublicImage
                        src={item.thumbnail.url}
                        alt={item.thumbnail.alt ?? ''}
                        width={224}
                        height={224}
                        sizes="112px"
                        priority={index < 4}
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-accent">
                      {KIND_LABEL[item.kind] ?? 'Guide'}
                    </p>
                    <h2 className="font-display text-[19px] leading-[1.2] text-foreground group-hover:underline group-hover:underline-offset-4 480:text-[22px]">
                      {item.title}
                    </h2>
                    {item.excerpt ? (
                      <p className="mt-1.5 line-clamp-2 text-[13.5px] leading-[1.45] text-foreground/68">
                        {item.excerpt}
                      </p>
                    ) : null}
                  </div>
                </Link>
              </li>
            ))}
          </ol>
        )}

        <p className="mt-10 text-[14px] text-foreground/65">
          Everything else for your trip is in{' '}
          <Link href={LIMA_HREF} className="text-accent underline underline-offset-2">
            the Lima guide
          </Link>
          .
        </p>
      </div>
    </section>
  )
}
