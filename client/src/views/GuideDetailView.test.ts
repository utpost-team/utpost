import { it, expect, vi, beforeEach } from 'vitest'
import { ref, unref } from 'vue'
import { screen } from '@testing-library/vue'
import { useQuery } from '@urql/vue'
import GuideDetailView from './GuideDetailView.vue'
import type { GuideQuery } from '../gql/graphql'
import { renderWithRouter } from '@/test-utils'

vi.mock('@urql/vue', () => ({ useQuery: vi.fn() }))
const mockedUseQuery = vi.mocked(useQuery)

const svar = (data: GuideQuery | undefined, error?: Error) =>
  ({ data: ref(data), fetching: ref(false), error: ref(error) }) as unknown as ReturnType<
    typeof useQuery
  >

const guideData = (overrides: Partial<NonNullable<GuideQuery['guide']>> = {}): GuideQuery => ({
  guide: {
    slug: 'kebnekaise',
    title: 'Kebnekaise',
    region: 'Lappland',
    difficulty: 'medel',
    lengthKm: 10.7,
    heroImage: null,
    body: [
      {
        kind: 'paragraph',
        level: null,
        runs: [{ text: 'Sveriges tak', bold: false, italic: false, href: null }],
        items: [],
      },
    ],
    notices: [],
    ...overrides,
  },
})

beforeEach(() => {
  mockedUseQuery.mockReset()
})

// C5 – fångar att sluggen från routen inte når GraphQL-frågan, och att guidens notiser visas.
it('loads the guide and its notices for the slug in the route', async () => {
  mockedUseQuery.mockReturnValue(
    svar(
      guideData({
        notices: [
          {
            id: 'n1',
            title: 'Storforsbron är avstängd',
            level: 'varning',
            status: 'published',
            body: [
              { runs: [{ text: 'Räkna med omväg.', bold: false, italic: false, href: null }] },
            ],
          },
        ],
      }),
    ),
  )
  await renderWithRouter(GuideDetailView, '/guider/kebnekaise')

  expect(await screen.findByRole('heading', { name: 'Kebnekaise' })).toBeInTheDocument()
  expect(screen.getByText('Sveriges tak')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Storforsbron är avstängd' })).toBeInTheDocument()
  const args = mockedUseQuery.mock.calls[0][0] as { variables: unknown }
  expect(unref(args.variables)).toEqual({ slug: 'kebnekaise' })
})

// C6 – fångar att en saknad guide lämnar sidan på "Laddar…" för alltid.
it('shows a message instead of loading forever when the guide is missing', async () => {
  mockedUseQuery.mockReturnValue(svar({ guide: null }))
  await renderWithRouter(GuideDetailView, '/guider/finns-inte')

  expect(await screen.findByText('Det finns ingen guide som heter så.')).toBeInTheDocument()
  expect(screen.queryByText('Laddar…')).not.toBeInTheDocument()
})

// C7 – M9 steg 4: texten kommer ur CMS:et som block och ritas utan v-html. En tagg i texten
// förblir text. Svarar CMS:et inte är body tom – då säger sidan det i stället för att vara tom.
it('renders the guide text from blocks, with tags as text', async () => {
  mockedUseQuery.mockReturnValue(
    svar(
      guideData({
        body: [
          {
            kind: 'heading',
            level: 2,
            runs: [{ text: 'Leden', bold: false, italic: false, href: null }],
            items: [],
          },
          {
            kind: 'paragraph',
            level: null,
            runs: [
              { text: '<img src="x" onerror="alert(1)">', bold: false, italic: false, href: null },
            ],
            items: [],
          },
        ],
      }),
    ),
  )
  const { container } = await renderWithRouter(GuideDetailView, '/guider/kebnekaise')

  expect(await screen.findByRole('heading', { level: 2, name: 'Leden' })).toBeInTheDocument()
  expect(screen.getByText('<img src="x" onerror="alert(1)">')).toBeInTheDocument()
  expect(container.querySelector('img')).toBeNull()
})

it('says so when the guide text could not be fetched', async () => {
  mockedUseQuery.mockReturnValue(svar(guideData({ body: [] })))
  await renderWithRouter(GuideDetailView, '/guider/kebnekaise')

  expect(await screen.findByText('Guidens text kunde inte hämtas just nu.')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Kebnekaise' })).toBeInTheDocument()
})

// M10 – fångar att LCP-bilden blir lat, tappar sina mått (CLS) eller hämtas i full storlek.
it('shows the hero image eagerly, with dimensions and a srcset', async () => {
  mockedUseQuery.mockReturnValue(svar(guideData({ heroImage: 'hero-1.jpg' })))
  const { container } = await renderWithRouter(GuideDetailView, '/guider/kebnekaise')
  await screen.findByRole('heading', { name: 'Kebnekaise' })

  const img = container.querySelector('img.hero-img')!
  expect(img).not.toBeNull()
  expect(img.getAttribute('width')).toBe('1200')
  expect(img.getAttribute('height')).toBe('800')
  expect(img.getAttribute('fetchpriority')).toBe('high')
  expect(img.getAttribute('loading')).toBeNull()
  expect(img.getAttribute('srcset')).toMatch(/480w, .+ 800w, .+ 1200w$/)
})

it('shows no image when the guide has none', async () => {
  mockedUseQuery.mockReturnValue(svar(guideData({ heroImage: null })))
  const { container } = await renderWithRouter(GuideDetailView, '/guider/kebnekaise')
  await screen.findByRole('heading', { name: 'Kebnekaise' })

  expect(container.querySelector('img')).toBeNull()
})
