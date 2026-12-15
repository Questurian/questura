import { describe, expect, it } from 'vitest'

import { buildPublicLocationMenu } from './menu'

describe('buildPublicLocationMenu', () => {
  it('groups country pages with city links', () => {
    const menu = buildPublicLocationMenu(
      [
        {
          id: 1,
          level: 'country',
          locationKey: 'peru',
          country: 'peru',
          countryName: 'Peru',
        },
      ],
      [
        {
          id: 10,
          level: 'city',
          locationKey: 'peru|lima',
          country: 'peru',
          city: 'lima',
          countryName: 'Peru',
          cityName: 'Lima',
        },
        {
          id: 11,
          level: 'city',
          locationKey: 'peru|cusco',
          country: 'peru',
          city: 'cusco',
          countryName: 'Peru',
          cityName: 'Cusco',
        },
      ],
      ['peru|lima', 'peru|cusco'],
    )

    expect(menu).toEqual({
      countries: [
        {
          locationKey: 'peru',
          label: 'Peru',
          countryCode: 'PE',
          href: '/peru',
          cities: [
            { locationKey: 'peru|cusco', label: 'Cusco', href: '/peru/cusco' },
            { locationKey: 'peru|lima', label: 'Lima', href: '/peru/lima' },
          ],
        },
      ],
    })
  })

  it('skips non-city locations in the city list', () => {
    const menu = buildPublicLocationMenu(
      [
        {
          level: 'country',
          locationKey: 'usa',
          countryName: 'United States',
        },
      ],
      [
        {
          level: 'neighborhood',
          locationKey: 'usa|austin|south-congress',
          country: 'usa',
          city: 'austin',
          cityName: 'Austin',
        },
      ],
      ['usa'],
    )

    expect(menu.countries).toEqual([
      {
        locationKey: 'usa',
        label: 'United States',
        countryCode: 'US',
        href: '/usa',
        cities: [],
      },
    ])
  })

  it('creates a country group for cities when country doc is absent', () => {
    const menu = buildPublicLocationMenu(
      [],
      [
        {
          level: 'city',
          locationKey: 'colombia|bogota',
          country: 'colombia',
          city: 'bogota',
          countryName: 'Colombia',
          cityName: 'Bogota',
        },
      ],
      ['colombia|bogota'],
    )

    expect(menu.countries).toEqual([
      {
        locationKey: 'colombia',
        label: 'Colombia',
        countryCode: 'CO',
        href: '/colombia',
        cities: [
          { locationKey: 'colombia|bogota', label: 'Bogota', href: '/colombia/bogota' },
        ],
      },
    ])
  })

  it('falls back to the slug when the display name is missing', () => {
    const menu = buildPublicLocationMenu(
      [{ level: 'country', locationKey: 'united-states', country: 'united-states' }],
      [],
      ['united-states'],
    )

    expect(menu.countries[0]?.countryCode).toBe('US')
  })

  it('leaves countryCode null for names that match no country', () => {
    const menu = buildPublicLocationMenu(
      [{ level: 'country', locationKey: 'atlantis', countryName: 'Atlantis' }],
      [],
      ['atlantis'],
    )

    expect(menu.countries[0]?.countryCode).toBeNull()
  })

  it('leaves cities and countries with no content out of the menu', () => {
    const menu = buildPublicLocationMenu(
      [
        { level: 'country', locationKey: 'mexico', country: 'mexico', countryName: 'Mexico' },
        { level: 'country', locationKey: 'brazil', country: 'brazil', countryName: 'Brazil' },
        { level: 'country', locationKey: 'panama', country: 'panama', countryName: 'Panama' },
        { level: 'country', locationKey: 'peru', country: 'peru', countryName: 'Peru' },
      ],
      [
        {
          level: 'city',
          locationKey: 'mexico|mexico-city',
          country: 'mexico',
          city: 'mexico-city',
          countryName: 'Mexico',
          cityName: 'Mexico City',
        },
        {
          level: 'city',
          locationKey: 'brazil|rio-de-janeiro',
          country: 'brazil',
          city: 'rio-de-janeiro',
          countryName: 'Brazil',
          cityName: 'Rio de Janeiro',
        },
        {
          level: 'city',
          locationKey: 'panama|panama',
          country: 'panama',
          city: 'panama',
          countryName: 'Panama',
          cityName: 'Panama',
        },
        {
          level: 'city',
          locationKey: 'peru|lima',
          country: 'peru',
          city: 'lima',
          countryName: 'Peru',
          cityName: 'Lima',
        },
        {
          level: 'city',
          locationKey: 'peru|cusco',
          country: 'peru',
          city: 'cusco',
          countryName: 'Peru',
          cityName: 'Cusco',
        },
      ],
      ['peru|lima'],
    )

    expect(menu.countries).toEqual([
      {
        locationKey: 'peru',
        label: 'Peru',
        countryCode: 'PE',
        href: '/peru',
        cities: [{ locationKey: 'peru|lima', label: 'Lima', href: '/peru/lima' }],
      },
    ])
  })

  it('leaves Brazil and Panama out even when they have content', () => {
    const menu = buildPublicLocationMenu(
      [
        { level: 'country', locationKey: 'brazil', country: 'brazil', countryName: 'Brazil' },
        { level: 'country', locationKey: 'panama', country: 'panama', countryName: 'Panama' },
        { level: 'country', locationKey: 'peru', country: 'peru', countryName: 'Peru' },
      ],
      [
        {
          level: 'city',
          locationKey: 'brazil|rio-de-janeiro',
          country: 'brazil',
          city: 'rio-de-janeiro',
          countryName: 'Brazil',
          cityName: 'Rio de Janeiro',
        },
        {
          level: 'city',
          locationKey: 'panama|panama',
          country: 'panama',
          city: 'panama',
          countryName: 'Panama',
          cityName: 'Panama',
        },
        {
          level: 'city',
          locationKey: 'peru|lima',
          country: 'peru',
          city: 'lima',
          countryName: 'Peru',
          cityName: 'Lima',
        },
      ],
      ['brazil|rio-de-janeiro', 'panama|panama', 'peru|lima'],
    )

    expect(menu.countries.map((country) => country.locationKey)).toEqual(['peru'])
  })

  it('lists a city once it has content', () => {
    const menu = buildPublicLocationMenu(
      [{ level: 'country', locationKey: 'mexico', country: 'mexico', countryName: 'Mexico' }],
      [
        {
          level: 'city',
          locationKey: 'mexico|mexico-city',
          country: 'mexico',
          city: 'mexico-city',
          countryName: 'Mexico',
          cityName: 'Mexico City',
        },
      ],
      ['mexico|mexico-city'],
    )

    expect(menu.countries).toEqual([
      {
        locationKey: 'mexico',
        label: 'Mexico',
        countryCode: 'MX',
        href: '/mexico',
        cities: [{ locationKey: 'mexico|mexico-city', label: 'Mexico City', href: '/mexico/mexico-city' }],
      },
    ])
  })
})
