import Link from '@/components/navigation/PublicLink'
import type { JSX } from 'react'

import type {
  ArticleGridBlock,
  FeaturedArticleTeaser,
  HomepageBlockLayoutProps,
} from '../../../types'
import { BlockSection } from '../BlockSection'
import { AuthorLink } from '@/features/authors/components/AuthorLink'
import { AudioBadge } from '@/features/audio/components/AudioBadge'
import { NavigableImageTarget } from '../NavigableImageTarget'
import { PublicImage } from '@/components/media/PublicImage'
import { BLOCK_IMAGE_SIZES } from '../blockImageSizes'
import { EAGER_IMAGE, LAZY_IMAGE, isPriorityImage } from '../heroImagePriority'
import { BlockSectionHeader } from '../BlockSectionHeader'
import { BLOCK_TYPE } from '../blockType'
import { PhoneSquareImage } from '../PhoneSquareImage'
import { ArticleKickerLabel } from '../ArticleKickerLabel'
import { CardDek } from '../CardDek'

function getArticleTypeLabel(article: FeaturedArticleTeaser): string {
  return article.articleType ?? article.category?.name ?? 'Article'
}

function getAuthorLabel(article: FeaturedArticleTeaser): string {
  return article.author?.name || 'Questurian'
}

function getArticleKey(article: FeaturedArticleTeaser, index: number): string {
  return [
    article.title,
    article.imageUrlSquare ?? article.imageUrl ?? index,
  ].join(':')
}

function ThreeArticleCard({
  article,
  isPriority,
}: {
  article: FeaturedArticleTeaser
  isPriority: boolean
}): JSX.Element {
  const imageUrl = article.imageUrl ?? article.imageUrlSquare ?? null
  const articlePath = article.articlePath ?? null

  return (
    <article className="city-article-card group flex min-w-0 flex-col">
      <div className="city-article-image-shell relative aspect-square overflow-hidden bg-photo-placeholder 768:aspect-[1.92/1]">
        {imageUrl ? (
          <PhoneSquareImage
            article={article}
            className="relative z-10 h-full w-full object-cover"
            priority={isPriority ? EAGER_IMAGE : LAZY_IMAGE}
            sizes={BLOCK_IMAGE_SIZES.thirdColumn}
          />
        ) : null}
        <NavigableImageTarget
          href={articlePath}
          label={`Read ${article.title}`}
        />
        {article?.hasAudio ? <AudioBadge /> : null}
      </div>

      {/* Copy starts on the photo's left edge, like every other card. */}
      <div className="flex min-h-[13.5rem] flex-1 flex-col pb-7 pt-5 1024:pb-8">
        <p className={BLOCK_TYPE.kicker}>
          <ArticleKickerLabel label={getArticleTypeLabel(article)} />
        </p>
        <h3 className={`mt-3 ${BLOCK_TYPE.titleM}`}>
          {articlePath ? (
            <Link href={articlePath}>{article.title}</Link>
          ) : (
            article.title
          )}
        </h3>
        {article.excerpt ? (
          <p
            data-article-dek
            className={`mt-3 overflow-hidden [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:3] ${BLOCK_TYPE.dek}`}
          >
            {articlePath ? (
              <Link href={articlePath}>{article.excerpt}</Link>
            ) : (
              article.excerpt
            )}
          </p>
        ) : null}
        {articlePath ? (
          <Link
            href={articlePath}
            className="mt-auto w-fit pt-6 font-[family-name:var(--font-dm-sans)] text-[0.61rem] font-semibold uppercase tracking-[0.2em] text-foreground underline decoration-foreground/30 underline-offset-4 transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          >
            Read more
          </Link>
        ) : null}
      </div>
    </article>
  )
}

type GridArticleCardProps = {
  article: FeaturedArticleTeaser
  isPriority: boolean
  useSquareImage: boolean
}

function GridArticleCard({
  article,
  isPriority,
  useSquareImage,
}: GridArticleCardProps): JSX.Element {
  const imageUrl = useSquareImage
    ? (article.imageUrlSquare ?? article.imageUrl ?? null)
    : (article.imageUrl ?? article.imageUrlSquare ?? null)
  const articleTypeLabel = getArticleTypeLabel(article)
  const excerpt = article.excerpt ?? null
  const authorLabel = getAuthorLabel(article)
  const articlePath = article.articlePath ?? null

  const inner = (
    <>
      <div
        className={`city-article-image-shell relative aspect-square overflow-hidden bg-photo-placeholder ${useSquareImage ? '' : '768:aspect-[16/10]'}`}
      >
        {imageUrl && useSquareImage ? (
          <PublicImage
            src={imageUrl}
            alt=""
            className="relative z-10 h-full w-full object-cover"
            decoding="async"
            fetchPriority={isPriority ? 'high' : 'auto'}
            loading={isPriority ? 'eager' : 'lazy'}
            sizes={BLOCK_IMAGE_SIZES.quarterColumn}
          />
        ) : imageUrl ? (
          <PhoneSquareImage
            article={article}
            priority={isPriority ? EAGER_IMAGE : LAZY_IMAGE}
            sizes={BLOCK_IMAGE_SIZES.quarterColumn}
          />
        ) : null}
        <NavigableImageTarget
          href={articlePath}
          label={`Read ${article.title}`}
        />
        {article?.hasAudio ? <AudioBadge /> : null}
      </div>

      <div className="city-article-content flex flex-1 flex-col pt-4">
        <p className={BLOCK_TYPE.kicker}>
          <ArticleKickerLabel label={articleTypeLabel} />
        </p>

        <h3 className={`mt-2 ${BLOCK_TYPE.titleM}`}>
          {articlePath ? (
            <Link href={articlePath}>{article.title}</Link>
          ) : (
            article.title
          )}
        </h3>

        {excerpt ? (
          <p
            data-article-dek
            className={`mt-2 overflow-hidden [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:3] ${BLOCK_TYPE.dek}`}
          >
            {articlePath ? (
              <Link href={articlePath}>{excerpt}</Link>
            ) : (
              excerpt
            )}
          </p>
        ) : null}

        <p className={`mt-auto pt-3 ${BLOCK_TYPE.byline}`}>
          By{' '}
          <AuthorLink
            authorSlug={article.author?.slug}
            authorId={article.author?.id}
            className="hover:underline"
          >
            {authorLabel}
          </AuthorLink>
        </p>
      </div>
    </>
  )

  return (
    <article className="city-article-card flex flex-col">
      {inner}
    </article>
  )
}

/**
 * Six cards: the weekly picks on a city page (owner, 2026-11-28, mockup A).
 * From 768px, three photo cards per row: photo, blue kicker, serif title,
 * two-line dek. On phones, a list: square thumbnail beside the kicker and
 * title, hairlines between rows. The studio's weekly job swaps the six items;
 * the reader only sees the heading and the cards, never why a page is there.
 */
function SixArticleCard({
  article,
  isPriority,
}: {
  article: FeaturedArticleTeaser
  isPriority: boolean
}): JSX.Element {
  const articlePath = article.articlePath ?? null
  const hasImage = Boolean(article.imageUrl ?? article.imageUrlSquare)

  return (
    <article
      data-six-card
      className="city-article-card group flex min-w-0 items-center gap-4 border-b border-foreground/12 py-4 768:flex-col 768:items-stretch 768:gap-0 768:border-b-0 768:py-0"
    >
      <div className="city-article-image-shell relative aspect-square w-24 flex-none overflow-hidden bg-photo-placeholder 768:aspect-[3/2] 768:w-full">
        {hasImage ? (
          <PhoneSquareImage
            article={article}
            className="relative z-10 h-full w-full object-cover"
            priority={isPriority ? EAGER_IMAGE : LAZY_IMAGE}
            sizes={BLOCK_IMAGE_SIZES.sixCard}
          />
        ) : null}
        <NavigableImageTarget href={articlePath} label={`Read ${article.title}`} />
        {article?.hasAudio ? <AudioBadge /> : null}
      </div>

      <div className="flex min-w-0 flex-1 flex-col 768:pt-4">
        <p className={BLOCK_TYPE.kicker}>
          <ArticleKickerLabel label={getArticleTypeLabel(article)} />
        </p>
        <h3 className={`mt-1.5 768:mt-2 ${BLOCK_TYPE.titleM}`}>
          {articlePath ? <Link href={articlePath}>{article.title}</Link> : article.title}
        </h3>
        <CardDek
          excerpt={article.excerpt}
          href={articlePath}
          className="mt-2 max-768:!hidden"
        />
      </div>
    </article>
  )
}

function SixArticleGrid({
  items,
  heading,
  subheading,
  blockIndex,
}: {
  items: FeaturedArticleTeaser[]
  heading: string | null
  subheading: string | null
  blockIndex: number
}): JSX.Element {
  return (
    <BlockSection className="bg-background py-10 768:py-14" aria-label={heading ?? 'Article grid'}>
      {heading ? (
        <div className="flex items-end justify-between gap-4 border-b border-foreground/20 pb-3">
          <h2 className={BLOCK_TYPE.sectionHeading}>{heading}</h2>
          {subheading ? (
            <p className={`${BLOCK_TYPE.sectionSubheading} !mt-0 text-right`}>{subheading}</p>
          ) : null}
        </div>
      ) : null}
      <div className="grid grid-cols-1 768:mt-7 768:grid-cols-3 768:gap-x-6 768:gap-y-10 1024:gap-x-7">
        {items.map((article, index) => (
          <SixArticleCard
            key={getArticleKey(article, index)}
            article={article}
            isPriority={isPriorityImage(blockIndex, index)}
          />
        ))}
      </div>
    </BlockSection>
  )
}

export function ArticleGridPreview({
  block,
  blockIndex,
}: HomepageBlockLayoutProps<ArticleGridBlock>): JSX.Element | null {
  const items = block.items ?? []

  const heading = block.sectionHeading?.trim() || null
  const subheading = block.sectionSubheading?.trim() || null

  if (items.length === 0) return null

  if (block.totalSlots === 6) {
    return (
      <SixArticleGrid
        items={items}
        heading={heading}
        subheading={subheading}
        blockIndex={blockIndex}
      />
    )
  }

  if (block.totalSlots === 3) {
    return (
      <BlockSection
        className="bg-background py-10 768:py-14 1024:py-16"
        aria-label="Article grid"
      >
        <div className="grid grid-cols-1 gap-y-10 768:grid-cols-3 768:gap-x-2 768:gap-y-0">
          {items.map((article, index) => (
            <ThreeArticleCard
              key={getArticleKey(article, index)}
              article={article}
              isPriority={isPriorityImage(blockIndex, index)}
            />
          ))}
        </div>
      </BlockSection>
    )
  }

  // 4 slots render either a wide four-across strip or a 2×2 square grid
  // (server sends articleGridFourLayout only for 4-slot blocks); 8 slots
  // always render four across, wrapping onto a second row.
  const isTwoByTwo =
    block.totalSlots === 4 && block.articleGridFourLayout === 'two-by-two'
  const usesSquareCards = block.totalSlots === 8 || isTwoByTwo
  const gridClass = isTwoByTwo
    ? 'grid grid-cols-1 768:grid-cols-2 gap-x-3 gap-y-8'
    : 'grid grid-cols-1 768:grid-cols-2 1024:grid-cols-4 gap-x-3 gap-y-8'

  return (
    <BlockSection className="py-8 bg-background" aria-label="Article grid">
      {heading ? <BlockSectionHeader heading={heading} subheading={subheading} className="mb-5" /> : null}

      <div className={gridClass}>
        {items.map((article, index) => (
          <GridArticleCard
            key={getArticleKey(article, index)}
            article={article}
            isPriority={isPriorityImage(blockIndex, index)}
            useSquareImage={usesSquareCards}
          />
        ))}
      </div>
    </BlockSection>
  )
}
