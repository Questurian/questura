import { locationKeysWithContent } from '@/features/articles/public/sitemap-reads'

import { resolveCountryCode } from './countryCode'

export type LocationMenuLevel = 'country' | 'city' | 'neighborhood'

export type LocationMenuLocationDoc = {
  id?: unknown
  level?: unknown
  locationKey?: unknown
  parentKey?: unknown
  country?: unknown
  city?: unknown
  countryName?: unknown
  cityName?: unknown
}

export type PublicLocationMenuCity = {
  locationKey: string
  label: string
  href: string
}

export type PublicLocationMenuCountry = {
  locationKey: string
  label: string
  /** ISO 3166-1 alpha-2, uppercase. Null when the name matches no country. */
  countryCode: string | null
  href: string
  cities: PublicLocationMenuCity[]
}

export type PublicLocationMenuResponse = {
  countries: PublicLocationMenuCountry[]
}

/**
 * Countries left out of the nav by owner choice (PR #84). Their pages stay
 * online and reachable by URL; only the menu skips them. Match by country slug.
 * Separate from the content rule: an empty city elsewhere returns once it has
 * a guide, and these two stay out either way.
 */
export const MENU_HIDDEN_COUNTRIES: ReadonlySet<string> = new Set(['brazil', 'panama'])

function stringOrNull(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed ? trimmed : null
}

function countrySlug(doc: LocationMenuLocationDoc): string | null {
  return stringOrNull(doc.country) ?? stringOrNull(doc.locationKey)?.split('|')[0] ?? null
}

function citySlug(doc: LocationMenuLocationDoc): string | null {
  return stringOrNull(doc.city) ?? stringOrNull(doc.locationKey)?.split('|')[1] ?? null
}

function countryLabel(doc: LocationMenuLocationDoc, fallback: string): string {
  return stringOrNull(doc.countryName) ?? stringOrNull(doc.country) ?? fallback
}

function cityLabel(doc: LocationMenuLocationDoc, fallback: string): string {
  return stringOrNull(doc.cityName) ?? stringOrNull(doc.city) ?? fallback
}

function ensureCountry(
  map: Map<string, PublicLocationMenuCountry>,
  key: string,
  label: string,
  countryCode: string | null,
): PublicLocationMenuCountry {
  const existing = map.get(key)
  if (existing) return existing

  const country: PublicLocationMenuCountry = {
    locationKey: key,
    label,
    countryCode,
    href: `/${key}`,
    cities: [],
  }
  map.set(key, country)
  return country
}

/**
 * Nav destinations that have a public page with content.
 *
 * `contentLocationKeys` is the same set the sitemap uses (`peru`, `peru|lima`):
 * a published guide at or under the place, or an enabled homepage that has
 * blocks. Empty city and country pages stay reachable by URL and out of the
 * menu until then. A country appears when it, or any city under it, counts.
 */
export function buildPublicLocationMenu(
  countryDocs: LocationMenuLocationDoc[],
  cityDocs: LocationMenuLocationDoc[],
  contentLocationKeys: Iterable<string>,
): PublicLocationMenuResponse {
  const shown = locationKeysWithContent(contentLocationKeys)
  const countriesByKey = new Map<string, PublicLocationMenuCountry>()

  for (const doc of countryDocs) {
    if (doc.level !== 'country') continue

    const key = stringOrNull(doc.locationKey) ?? countrySlug(doc)
    if (!key || !shown.has(key.toLowerCase())) continue

    const label = countryLabel(doc, key)
    ensureCountry(countriesByKey, key, label, resolveCountryCode(label, countrySlug(doc), key))
  }

  for (const location of cityDocs) {
    if (location.level !== 'city') continue

    const key = stringOrNull(location.locationKey)
    const country = countrySlug(location)
    const city = citySlug(location)
    if (!key || !country || !city || !shown.has(key.toLowerCase())) continue

    const countryLabelText = countryLabel(location, country)
    const countryItem = ensureCountry(
      countriesByKey,
      country,
      countryLabelText,
      resolveCountryCode(countryLabelText, country),
    )
    if (countryItem.cities.some((item) => item.locationKey === key)) continue

    countryItem.cities.push({
      locationKey: key,
      label: cityLabel(location, city),
      href: `/${country}/${city}`,
    })
  }

  const countries = [...countriesByKey.values()].filter(
    (country) => !MENU_HIDDEN_COUNTRIES.has(country.locationKey),
  )
  for (const country of countries) {
    country.cities.sort((a, b) => a.label.localeCompare(b.label))
  }

  countries.sort((a, b) => a.label.localeCompare(b.label))

  return { countries }
}
