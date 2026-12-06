'use client'

import Link from '@/components/navigation/PublicLink'
import { useState, type JSX } from 'react'

import type {
  CityHomepageArticleBlock,
  FeaturedArticleTeaser,
  HomepageBlockLayoutProps,
} from '../../../types'
import { BLOCK_GUTTER_CLASS, BlockSection, CAROUSEL_CARD_WIDTH_CLASS } from '../BlockSection'
import { useSnapCarousel } from '../useSnapCarousel'
import { AuthorLink } from '@/features/authors/components/AuthorLink'
import { AudioBadge } from '@/features/audio/components/AudioBadge'
import { NavigableImageTarget } from '../NavigableImageTarget'
import { BLOCK_IMAGE_SIZES } from '../blockImageSizes'
import { EAGER_IMAGE, LAZY_IMAGE, isPriorityImage, type ImagePriority } from '../heroImagePriority'
import { BLOCK_TYPE } from '../blockType'
import { PhoneSquareImage } from '../PhoneSquareImage'
import { ArticleKickerLabel } from '../ArticleKickerLabel'

function getArticleTypeLabel(article: FeaturedArticleTeaser): string {
  return article.articleType ?? article.category?.name ?? 'Article'
}

function getAuthorLabel(article: FeaturedArticleTeaser): string {
  return article.author?.name || 'Questurian'
}

function getArticleKey(article: FeaturedArticleTeaser, index: number): string {
  return [article.title, article.imageUrlSquare ?? article.imageUrl ?? index].join(':')
}

type CarouselArticleCardProps = {
  article: FeaturedArticleTeaser
  isPriority: boolean
  isLast: boolean
}

function CarouselArticleCard({ article, isPriority, isLast }: CarouselArticleCardProps): JSX.Element {
  const imageUrl = article.imageUrl ?? article.imageUrlSquare ?? null
  const priority: ImagePriority = isPriority ? EAGER_IMAGE : LAZY_IMAGE
  // Success needs no state: the image paints from the server HTML the moment
  // it decodes. Only a broken URL needs JavaScript, and only to fall back to
  // the grey tile behind it.
  const [hasFailed, setHasFailed] = useState(false)
  const articleTypeLabel = getArticleTypeLabel(article)
  const excerpt = article.excerpt ?? null
  const authorLabel = getAuthorLabel(article)
  const articlePath = article.articlePath ?? null

  const inner = (
    <>
      <div className="relative aspect-square overflow-hidden bg-photo-placeholder 768:aspect-[3/2]">
        {imageUrl ? (
          <PhoneSquareImage
            article={article}
            className={`h-full w-full object-cover${hasFailed ? ' opacity-0' : ''}`}
            priority={priority}
            onError={() => setHasFailed(true)}
            sizes={BLOCK_IMAGE_SIZES.carouselCard}
          />
        ) : null}
        <NavigableImageTarget href={articlePath} label={`Read ${article.title}`} />
        {article?.hasAudio ? <AudioBadge /> : null}
      </div>

      <div className="pt-4 flex flex-col flex-1">
        <p className={BLOCK_TYPE.kicker}>
          <ArticleKickerLabel label={articleTypeLabel} />
        </p>

        <h3 className={`mt-2 ${BLOCK_TYPE.titleM}`}>
          {articlePath ? <Link href={articlePath}>{article.title}</Link> : article.title}
        </h3>

        {excerpt ? (
          <p data-article-dek className={`mt-2 overflow-hidden [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:3] ${BLOCK_TYPE.dek}`}>
            {articlePath ? <Link href={articlePath}>{excerpt}</Link> : excerpt}
          </p>
        ) : null}

        <p className={`mt-auto pt-3 ${BLOCK_TYPE.byline}`}>
          By <AuthorLink authorSlug={article.author?.slug} authorId={article.author?.id} className="hover:underline">{authorLabel}</AuthorLink>
        </p>
      </div>
    </>
  )

  const cardClass = `flex-none snap-always flex flex-col ${CAROUSEL_CARD_WIDTH_CLASS} ${isLast ? 'snap-end' : 'snap-start'}`

  return <article className={cardClass}>{inner}</article>
}

export function FeaturedArticleCarouselPreview({
  block,
  blockIndex,
}: HomepageBlockLayoutProps<CityHomepageArticleBlock>): JSX.Element | null {
  const items = block.items ?? []

  const { scrollRef, pageCount, activePage, scrollToPage, scrollByPage } = useSnapCarousel(items.length)

  const heading = block.sectionHeading?.trim() || null
  const subheading = block.sectionSubheading?.trim() || null

  // Pages are measured after mount; until then fall back to one page per item
  // so the server-rendered controls match the multi-item case.
  const dotCount = pageCount > 0 ? pageCount : items.length
  const canScrollNext = pageCount > 0 ? activePage < pageCount - 1 : items.length > 1

  if (items.length === 0) return null

  return (
    // Flush BlockSection: the carousel bleeds to the wrapper edge, so the
    // gutter is applied per inner element via BLOCK_GUTTER_CLASS instead.
    <BlockSection className="py-8 bg-background" flush aria-label="Featured article carousel">
      {/* Header */}
      <div className={`flex items-center justify-between gap-3 ${BLOCK_GUTTER_CLASS} mb-5`}>
        <div className="flex-1 min-w-0">
          {heading ? (
            <h2 className={BLOCK_TYPE.sectionHeading}>
              {heading}
            </h2>
          ) : null}
          {subheading ? (
            <p className={BLOCK_TYPE.sectionSubheading}>
              {subheading}
            </p>
          ) : null}
        </div>

        {items.length > 1 ? (
          <div className="flex items-center gap-1 768:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollByPage(-1)}
              disabled={activePage === 0}
              aria-label="Previous articles"
              className="
                flex items-center justify-center transition-colors
                w-9 h-9 text-[1.5rem] text-[#1a1a1a] disabled:text-[#c8c2b8]
                768:w-10 768:h-10 768:bg-[#1a1a1a] 768:text-white 768:text-[1.3rem]
                768:hover:bg-[#2c2c2c] 768:disabled:bg-[#d2d2cf] 768:disabled:text-[#a09890]
                1024:w-12 1024:h-12 1024:text-[1.6rem]
              "
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => scrollByPage(1)}
              disabled={!canScrollNext}
              aria-label="Next articles"
              className="
                flex items-center justify-center transition-colors
                w-9 h-9 text-[1.5rem] text-[#1a1a1a] disabled:text-[#c8c2b8]
                768:w-10 768:h-10 768:bg-[#1a1a1a] 768:text-white 768:text-[1.3rem]
                768:hover:bg-[#2c2c2c] 768:disabled:bg-[#d2d2cf] 768:disabled:text-[#a09890]
                1024:w-12 1024:h-12 1024:text-[1.6rem]
              "
            >
              ›
            </button>
          </div>
        ) : null}
      </div>

      {/* Carousel */}
      <div className="relative">
        <div
          ref={scrollRef}
          className="flex gap-3 overflow-x-auto pl-[var(--block-gutter)]"
          style={{ scrollSnapType: 'x mandatory', scrollPaddingLeft: 'var(--block-gutter)', scrollPaddingRight: 'var(--block-gutter)', scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch' } as React.CSSProperties}
        >
          {items.map((article, index) => (
            <CarouselArticleCard
              key={getArticleKey(article, index)}
              article={article}
              isPriority={isPriorityImage(blockIndex, index)}
              isLast={index === items.length - 1}
            />
          ))}
          <div className="w-[var(--block-gutter)] shrink-0" aria-hidden="true" />
        </div>
        {/* Masks the scrolled-past card tails that sit inside the gutter. Card
            images are `relative z-10`, so this has to be above them. */}
        <div className="absolute inset-y-0 left-0 z-20 w-[var(--block-gutter)] bg-background pointer-events-none" aria-hidden="true" />
      </div>

      {/* Dot indicators — one per scroll page, not per item */}
      {dotCount > 1 ? (
        <div className="flex justify-center gap-2.5 mt-6">
          {Array.from({ length: dotCount }, (_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => scrollToPage(index)}
              aria-label={`Go to slide ${index + 1}`}
              className={`w-2 h-2 rounded-full transition-colors duration-200 ${
                index === activePage ? 'bg-[#1a1a1a]' : 'bg-[#c8c2b8]'
              }`}
            />
          ))}
        </div>
      ) : null}
    </BlockSection>
  )
}
