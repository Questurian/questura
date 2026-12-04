/**
 * Whether a reader is recorded at all (ADR-0020): only people in the growth
 * goal's countries (Peru, US, UK, Canada, Australia), only when the browser does not
 * say no, never a data centre. The API keeps the same list for its second look.
 */

export const RECORDED_COUNTRIES = ['PE', 'US', 'GB', 'CA', 'AU']

export type Connection = { country?: unknown; regionCode?: unknown; city?: unknown; asn?: unknown }

/*
 * Networks that host servers, not readers: Meta (link checks run a real
 * browser), Google, Amazon, Microsoft, DigitalOcean, OVH, Hetzner, Oracle,
 * Linode. Private Relay leaves through Cloudflare, Akamai and Fastly, which
 * are deliberately not here: those are iPhone readers.
 */
const SERVER_NETWORKS = new Set([32934, 15169, 396982, 16509, 14618, 8075, 14061, 16276, 24940, 31898, 63949])

export type Where = { record: false } | { record: true; region: string | null; city: string | null }

export function whereFor(connection: Connection | undefined, headers: Pick<Headers, 'get'>): Where {
  if (!connection) return { record: false }
  const country = connection.country
  if (typeof country !== 'string' || !RECORDED_COUNTRIES.includes(country)) return { record: false }
  if (headers.get('sec-gpc') === '1' || headers.get('dnt') === '1') return { record: false }
  if (typeof connection.asn === 'number' && SERVER_NETWORKS.has(connection.asn)) return { record: false }
  return {
    record: true,
    // A US state stays as it was ("NY"); elsewhere the country leads, so WA in
    // Australia is not Washington: "AU-WA", "CA-ON", "GB-ENG", "PE-LMA", or just "GB".
    region: regionOf(country, connection.regionCode),
    city: typeof connection.city === 'string' ? connection.city : null,
  }
}

function regionOf(country: string, regionCode: unknown): string | null {
  const code = typeof regionCode === 'string' && regionCode ? regionCode : null
  if (country === 'US') return code
  return code ? `${country}-${code}` : country
}
