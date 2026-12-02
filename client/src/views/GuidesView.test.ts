import { it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { screen } from '@testing-library/vue'
import userEvent from '@testing-library/user-event'
import { useQuery } from '@urql/vue'
import GuidesView from './GuidesView.vue'
import type { GuidesQuery } from '../gql/graphql'
import { renderWithRouter } from '@/test-utils'

// M9 steg 4: listan hämtas via GraphQL. Vi mockar gränsen mot nätverket – useQuery – som i
// HomeView.test.ts och GuideDetailView.test.ts.
vi.mock('@urql/vue', () => ({ useQuery: vi.fn() }))
const mockedUseQuery = vi.mocked(useQuery)

const svar = (data: GuidesQuery | undefined, error?: Error) =>
  ({ data: ref(data), fetching: ref(false), error: ref(error) }) as unknown as ReturnType<
    typeof useQuery
  >

type ListGuide = GuidesQuery['guides'][number]
const makeGuide = (overrides: Partial<ListGuide> = {}): ListGuide => ({
  id: '1',
  slug: 'kebnekaise',
  title: 'Kebnekaise',
  region: 'Lappland',
  difficulty: 'medel',
  lengthKm: 10.7,
  heroImage: null,
  ingress: null,
  ...overrides,
})

beforeEach(() => {
  mockedUseQuery.mockReset()
})

// C1 – fångar fel fältnamn i mallen (t.ex. length_km).
it('shows the guides from the API', async () => {
  mockedUseQuery.mockReturnValue(svar({ guides: [makeGuide()] }))
  await renderWithRouter(GuidesView)

  expect(await screen.findByRole('link', { name: 'Kebnekaise' })).toBeInTheDocument()
  expect(screen.getByText('Lappland · medel · 10.7 km')).toBeInTheDocument()
})

// C2 – fångar att vyn saknar ett tomt läge.
it('says so when there are no guides', async () => {
  mockedUseQuery.mockReturnValue(svar({ guides: [] }))
  await renderWithRouter(GuidesView)

  expect(await screen.findByText('Inga guider hittades')).toBeInTheDocument()
})

// C3 – fångar att ett API-fel ger en tom sida utan förklaring.
it('shows an error when the API fails', async () => {
  mockedUseQuery.mockReturnValue(svar(undefined, new Error('API svarade 500')))
  await renderWithRouter(GuidesView)

  expect(await screen.findByText('Kunde inte hämta guiderna')).toBeInTheDocument()
})

// C4 – fångar att sökningen blir skiftlägeskänslig eller slutar matcha på landskap.
it('filters by region, ignoring case', async () => {
  mockedUseQuery.mockReturnValue(
    svar({
      guides: [
        makeGuide({ id: '1', title: 'Kebnekaise', region: 'Lappland' }),
        makeGuide({ id: '2', slug: 'helags', title: 'Helags', region: 'Jämtland' }),
      ],
    }),
  )
  await renderWithRouter(GuidesView)

  await screen.findByText('Helags')
  await userEvent.type(screen.getByPlaceholderText('Sök på namn eller landskap'), 'lappland')
  await userEvent.click(screen.getByRole('button', { name: 'Sök' }))

  expect(screen.getByText('Kebnekaise')).toBeInTheDocument()
  expect(screen.queryByText('Helags')).not.toBeInTheDocument()
})

// M9 steg 4 (skuld 7 och 10): utdraget är ingressen ur CMS:et, insatt som text – en tagg i den
// blir aldrig ett element. Saknas ingressen visas inget utdrag alls.
it('shows the ingress as text, and nothing when there is none', async () => {
  mockedUseQuery.mockReturnValue(
    svar({
      guides: [
        makeGuide({ ingress: 'Sveriges tak <img src="x" onerror="alert(1)">' }),
        makeGuide({ id: '2', slug: 'helags', title: 'Helags', ingress: null }),
      ],
    }),
  )
  const { container } = await renderWithRouter(GuidesView)

  expect(
    await screen.findByText('Sveriges tak <img src="x" onerror="alert(1)">'),
  ).toBeInTheDocument()
  expect(container.querySelector('img')).toBeNull()
  expect(container.querySelectorAll('.excerpt')).toHaveLength(1)
})

// M10 – fångar att 40 kortbilder hämtas direkt i stället för när de närmar sig skärmen.
it('lazy-loads the card images', async () => {
  mockedUseQuery.mockReturnValue(svar({ guides: [makeGuide({ heroImage: 'hero-2.jpg' })] }))
  const { container } = await renderWithRouter(GuidesView)
  await screen.findByRole('link', { name: 'Kebnekaise' })

  const img = container.querySelector('img.card-img')!
  expect(img.getAttribute('loading')).toBe('lazy')
  expect(img.getAttribute('width')).toBe('1200')
  expect(img.getAttribute('height')).toBe('800')
})
