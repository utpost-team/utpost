import { it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { screen } from '@testing-library/vue'
import userEvent from '@testing-library/user-event'
import { useQuery } from '@urql/vue'
import { createPinia } from 'pinia'
import type { User } from '@utpost/shared'
import ProfileView from './ProfileView.vue'
import { renderWithRouter } from '@/test-utils'
import type { ProfilTurerQuery } from '@/gql/graphql'
import { setToken } from '@/lib/token'
import { useAuthStore } from '@/stores/auth'

vi.mock('@urql/vue', () => ({ useQuery: vi.fn() }))
const mockedUseQuery = vi.mocked(useQuery)

const svar = (data: ProfilTurerQuery | undefined, error?: Error, fetching = false) =>
  ({ data: ref(data), fetching: ref(fetching), error: ref(error) }) as unknown as ReturnType<
    typeof useQuery
  >

const anna: User = {
  id: 1,
  email: 'anna@example.com',
  display_name: 'Anna',
  role: 'member',
  created_at: '2026-01-01T00:00:00Z',
}

// Inloggningen använder Pinia och en token som bara lagras i minnet.
const loggaIn = (pinia: ReturnType<typeof createPinia>, user: User) => {
  setToken('t')
  useAuthStore(pinia).user = user
}

beforeEach(() => {
  setToken(null)

  mockedUseQuery.mockReturnValue(
    svar({
      myTours: [{ id: '1', title: 'Annas tur', distanceM: 4200 }],
    }),
  )
})

// C16 – visar användaren, antalet egna turer och total sträcka.
it('shows the user and only their own tours', async () => {
  const pinia = createPinia()
  loggaIn(pinia, anna)
  await renderWithRouter(ProfileView, '/profil', pinia)

  expect(await screen.findByRole('heading', { name: 'Anna' })).toBeInTheDocument()
  expect(screen.getByText('anna@example.com · member')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Mina turer (1)' })).toBeInTheDocument()
  expect(screen.getByText('Total sträcka: 4.2 km')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Annas tur' })).toHaveAttribute('href', '/turer/1')
})

// C17 – utloggad: inget namn, ingen lista.
it('says so when nobody is logged in', async () => {
  await renderWithRouter(ProfileView, '/profil')

  expect(await screen.findByText('Du är inte inloggad.')).toBeInTheDocument()
  expect(screen.queryByRole('list')).not.toBeInTheDocument()
})

// C18 – utloggningen tömmer sessionen och lämnar sidan.
it('logs out and leaves the page', async () => {
  const pinia = createPinia()
  loggaIn(pinia, anna)
  const { router } = await renderWithRouter(ProfileView, '/profil', pinia)

  await userEvent.click(await screen.findByRole('button', { name: 'Logga ut' }))

  expect(router.currentRoute.value.path).toBe('/')
  expect(useAuthStore(pinia).isLoggedIn).toBe(false)
})

it('shows an error alert without a misleading zero count when loading tours fails', async () => {
  const pinia = createPinia()
  loggaIn(pinia, anna)
  mockedUseQuery.mockReturnValue(svar(undefined, new Error('API-fel')))
  await renderWithRouter(ProfileView, '/profil', pinia)

  expect(await screen.findByRole('alert')).toHaveTextContent('Kunde inte hämta dina turer')
  expect(screen.getByRole('heading', { name: 'Mina turer' })).toBeInTheDocument()
  expect(screen.queryByRole('list')).not.toBeInTheDocument()
})

it('shows loading without a count when no data exists yet, and keeps existing tours while refetching', async () => {
  const pinia = createPinia()
  loggaIn(pinia, anna)
  mockedUseQuery.mockReturnValue(svar(undefined, undefined, true))
  await renderWithRouter(ProfileView, '/profil', pinia)

  expect(await screen.findByText('Laddar…')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Mina turer' })).toBeInTheDocument()

  mockedUseQuery.mockReturnValue(
    svar({ myTours: [{ id: '1', title: 'Annas tur', distanceM: 4200 }] }, undefined, true),
  )
  await renderWithRouter(ProfileView, '/profil', pinia)

  expect(await screen.findByRole('link', { name: 'Annas tur' })).toBeInTheDocument()
})

it('shows an empty message when the user has no tours', async () => {
  const pinia = createPinia()
  loggaIn(pinia, anna)
  mockedUseQuery.mockReturnValue(svar({ myTours: [] }))
  await renderWithRouter(ProfileView, '/profil', pinia)

  expect(await screen.findByText('Du har inga turer än.')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Mina turer (0)' })).toBeInTheDocument()
  expect(screen.queryByRole('list')).not.toBeInTheDocument()
})
