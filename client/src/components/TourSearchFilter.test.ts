import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/vue'
import userEvent from '@testing-library/user-event'
import { createRouter, createMemoryHistory } from 'vue-router'
import TourSearchFilter from './TourSearchFilter.vue'
import type { TurerQuery } from '@/gql/graphql'

type TurerTour = TurerQuery['tours'][number]

const Blank = { render: () => null }

async function renderFilter(tours: TurerTour[]) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/turer/:id', component: Blank },
      { path: '/:pathMatch(.*)*', component: Blank },
    ],
  })
  await router.push('/turer')
  await router.isReady()
  return render(TourSearchFilter, {
    props: { tours },
    global: { plugins: [router] },
  })
}

const makeTour = (overrides: Partial<TurerTour> = {}): TurerTour => ({
  id: '1',
  title: 'Fjällvandring',
  distanceM: 1234,
  startedAt: '2026-09-01T08:00:00.000Z',
  user: { displayName: 'Anna' },
  guide: { title: 'Kebnekaise', slug: 'kebnekaise' },
  photos: [],
  ...overrides,
})

const sampleTours: TurerTour[] = [
  makeTour({
    id: '1',
    title: 'Fjällvandring',
    distanceM: 1200,
    user: { displayName: 'Anna' },
    guide: { title: 'Kebnekaise', slug: 'kebnekaise' },
    photos: [{ id: 'p1' }, { id: 'p2' }],
  }),
  makeTour({
    id: '2',
    title: 'Skogsrunda',
    distanceM: 8500,
    user: { displayName: 'Björn' },
    guide: null,
    photos: [],
  }),
]

describe('TourSearchFilter', () => {
  it('visar alla turer med länk, användare, guide, längd i km och antal bilder', async () => {
    await renderFilter(sampleTours)

    const firstRow = screen.getByRole('row', { name: /Fjällvandring/ })
    expect(within(firstRow).getByRole('link', { name: 'Fjällvandring' })).toHaveAttribute(
      'href',
      '/turer/1',
    )
    expect(within(firstRow).getByText('Anna')).toBeInTheDocument()
    expect(within(firstRow).getByText('Kebnekaise')).toBeInTheDocument()
    expect(within(firstRow).getByText('1.2 km')).toBeInTheDocument()
    expect(within(firstRow).getByText('2')).toBeInTheDocument()

    const secondRow = screen.getByRole('row', { name: /Skogsrunda/ })
    expect(within(secondRow).getByText('-')).toBeInTheDocument()
    expect(within(secondRow).getByText('8.5 km')).toBeInTheDocument()
  })

  it('filtrerar på turnamn och användarnamn utan hänsyn till versaler', async () => {
    const user = userEvent.setup()
    await renderFilter(sampleTours)

    const searchInput = screen.getByLabelText('Sök på tur eller användare')
    await user.type(searchInput, 'björn')

    expect(screen.queryByRole('link', { name: 'Fjällvandring' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Skogsrunda' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Visar 1 av 2 turer')
  })

  it('filtrerar på minsta längd i km utifrån distanceM i meter', async () => {
    const user = userEvent.setup()
    await renderFilter(sampleTours)

    const minInput = screen.getByLabelText('Minsta längd (km)')
    await user.type(minInput, '5')

    expect(screen.queryByRole('link', { name: 'Fjällvandring' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Skogsrunda' })).toBeInTheDocument()
  })

  it('filtrerar fram enbart turer med bilder', async () => {
    const user = userEvent.setup()
    await renderFilter(sampleTours)

    await user.click(screen.getByLabelText('Endast turer med bilder'))

    expect(screen.getByRole('link', { name: 'Fjällvandring' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Skogsrunda' })).not.toBeInTheDocument()
  })

  it('visar tomt läge utan tabell när inget matchar och återställer med Rensa filter', async () => {
    const user = userEvent.setup()
    await renderFilter(sampleTours)

    const searchInput = screen.getByLabelText('Sök på tur eller användare')
    const resetButton = screen.getByRole('button', { name: 'Rensa filter' })
    expect(resetButton).toBeDisabled()

    await user.type(searchInput, 'finns-inte')

    expect(screen.getByText('Inga turer matchar filtret.')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(resetButton).toBeEnabled()

    await user.click(resetButton)

    expect(screen.getByRole('link', { name: 'Fjällvandring' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Skogsrunda' })).toBeInTheDocument()
    expect(resetButton).toBeDisabled()
    expect(searchInput).toHaveFocus()
  })
})
