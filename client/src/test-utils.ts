import type { Component } from 'vue'
import { render } from '@testing-library/vue'
import { createRouter, createMemoryHistory } from 'vue-router'
import { createPinia, type Pinia } from 'pinia'

// Riktig router i minnet: vyerna använder RouterLink, useRoute och useRouter.
const Blank = { render: () => null }

export async function renderWithRouter(
  component: Component,
  path = '/',
  pinia: Pinia = createPinia(),
) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/guider/:slug', component: Blank },
      { path: '/turer/:id', component: Blank },
      { path: '/:pathMatch(.*)*', component: Blank },
    ],
  })
  router.push(path)
  await router.isReady()
  const utils = render(component, {
    global: { plugins: [router, pinia] },
  })
  return { ...utils, router }
}
