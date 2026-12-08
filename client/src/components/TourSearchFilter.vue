<template>
  <section class="tour-search-filter" aria-label="Sök och filtrera turer">
    <form class="filter-panel" @submit.prevent>
      <div class="filter-header">
        <h2 class="filter-title">Filtrera turer</h2>
        <button
          v-if="hasActiveFilters"
          type="button"
          class="reset-button"
          @click="resetFilters"
        >
          Rensa filter
        </button>
      </div>

      <div class="filter-controls">
        <div class="field field-search">
          <label for="tour-search-input">Sök på turnamn eller användare</label>
          <input
            id="tour-search-input"
            v-model.trim="searchQuery"
            type="search"
            placeholder="T.ex. Fjällvandring eller Anna"
            autocomplete="off"
          />
        </div>

        <div class="field field-distance">
          <label for="tour-min-distance">Minsta längd (km)</label>
          <input
            id="tour-min-distance"
            v-model.number="minLengthKm"
            type="number"
            min="0"
            step="0.5"
            placeholder="0"
          />
        </div>

        <div class="field field-checkbox">
          <label class="checkbox-label" for="tour-only-images">
            <input id="tour-only-images" v-model="onlyWithImages" type="checkbox" />
            <span>Endast turer med bilder</span>
          </label>
        </div>
      </div>
    </form>

    <div class="results-section">
      <p class="results-summary" aria-live="polite">
        Visar <strong>{{ filteredTours.length }}</strong>
        {{ filteredTours.length === 1 ? 'tur' : 'turer' }}
        <span v-if="tours.length > 0"> av {{ tours.length }}</span>
      </p>

      <ul v-if="filteredTours.length > 0" class="tour-list">
        <li v-for="tour in filteredTours" :key="tour.id" class="tour-card">
          <div class="tour-content">
            <div class="tour-top-row">
              <h3 class="tour-name">
                <RouterLink :to="`/turer/${tour.id}`">{{ tour.title }}</RouterLink>
              </h3>
              <span class="tour-distance">
                {{ formatKm(tour.distanceM) }}
              </span>
            </div>

            <p class="tour-author">
              Av {{ tour.user.displayName }} · Guide: {{ tour.guide ? tour.guide.title : '-' }}
            </p>

            <div class="tour-meta">
              <span v-if="tour.photos.length > 0" class="badge badge-images">
                {{ tour.photos.length }}
                {{ tour.photos.length === 1 ? 'bild' : 'bilder' }}
              </span>
            </div>
          </div>
        </li>
      </ul>

      <div v-else class="empty-state">
        <p class="empty-title">Inga turer matchade dina filter.</p>
        <p class="empty-subtitle">
          Prova att ändra sökordet, sänka minsta längd eller ta bort bildfiltret.
        </p>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { TurerQuery } from '@/gql/graphql'
import { formatKm } from '../lib/format'

type TourItem = TurerQuery['tours'][number]

const props = defineProps<{
  tours: TourItem[]
}>()

const searchQuery = ref('')
const minLengthKm = ref<number | string>('')
const onlyWithImages = ref(false)

const normalizedMinLength = computed(() => {
  if (minLengthKm.value === '') return 0
  const value = typeof minLengthKm.value === 'number' ? minLengthKm.value : Number(minLengthKm.value)
  return Number.isFinite(value) && value > 0 ? value : 0
})

const hasActiveFilters = computed(
  () => searchQuery.value.length > 0 || normalizedMinLength.value > 0 || onlyWithImages.value,
)

const filteredTours = computed(() => {
  const query = searchQuery.value.toLowerCase()
  const minDistanceKm = normalizedMinLength.value

  return props.tours.filter((tour) => {
    if (query) {
      const nameMatch = tour.title.toLowerCase().includes(query)
      const authorMatch = tour.user.displayName.toLowerCase().includes(query)
      if (!nameMatch && !authorMatch) {
        return false
      }
    }

    if (minDistanceKm > 0 && tour.distanceM / 1000 < minDistanceKm) {
      return false
    }

    if (onlyWithImages.value && tour.photos.length === 0) {
      return false
    }

    return true
  })
})

function resetFilters() {
  searchQuery.value = ''
  minLengthKm.value = ''
  onlyWithImages.value = false
}
</script>

<style scoped>
.tour-search-filter {
  --utpost-forest: #1f4d3a;
  --utpost-forest-dark: #16382a;
  --utpost-moss: #e8f1ec;
  --utpost-border: #d5dfd9;
  --utpost-surface: #ffffff;
  --utpost-bg: #f6f8f7;
  --utpost-text: #1b2621;
  --utpost-muted: #55665e;

  max-width: 960px;
  margin: 0 auto;
  color: var(--utpost-text);
  font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

.filter-panel {
  background: var(--utpost-bg);
  border: 1px solid var(--utpost-border);
  border-radius: 12px;
  padding: 1.25rem;
}

.filter-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1rem;
}

.filter-title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--utpost-forest-dark);
}

.reset-button {
  background: transparent;
  border: 1px solid var(--utpost-border);
  border-radius: 8px;
  padding: 0.4rem 0.75rem;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--utpost-forest);
  cursor: pointer;
}

.reset-button:hover {
  background: var(--utpost-moss);
}

.filter-controls {
  display: grid;
  grid-template-columns: 2fr 1fr auto;
  gap: 1rem;
  align-items: end;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.field label {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--utpost-text);
}

.field input[type='search'],
.field input[type='number'] {
  width: 100%;
  box-sizing: border-box;
  padding: 0.625rem 0.75rem;
  border: 1px solid var(--utpost-border);
  border-radius: 8px;
  background: var(--utpost-surface);
  font-size: 0.95rem;
  color: var(--utpost-text);
}

.field input:focus {
  outline: 2px solid var(--utpost-forest);
  outline-offset: 1px;
}

.field-checkbox {
  justify-content: center;
  padding-bottom: 0.5rem;
}

.checkbox-label {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
  user-select: none;
}

.checkbox-label input[type='checkbox'] {
  width: 1.1rem;
  height: 1.1rem;
  accent-color: var(--utpost-forest);
}

.results-section {
  margin-top: 1.25rem;
}

.results-summary {
  margin: 0 0 0.875rem;
  font-size: 0.95rem;
  color: var(--utpost-muted);
}

.tour-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 0.875rem;
}

.tour-card {
  background: var(--utpost-surface);
  border: 1px solid var(--utpost-border);
  border-radius: 12px;
  overflow: hidden;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.tour-card:hover {
  border-color: var(--utpost-forest);
  box-shadow: 0 4px 14px rgba(22, 56, 42, 0.08);
}

.tour-content {
  padding: 0.9rem 1.1rem;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.tour-top-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
}

.tour-name {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--utpost-forest-dark);
}

.tour-distance {
  flex-shrink: 0;
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--utpost-forest);
}

.tour-author {
  margin: 0;
  font-size: 0.875rem;
  color: var(--utpost-muted);
}

.tour-meta {
  margin-top: auto;
  padding-top: 0.25rem;
}

.badge-images {
  display: inline-block;
  padding: 0.2rem 0.55rem;
  border-radius: 999px;
  background: var(--utpost-moss);
  color: var(--utpost-forest-dark);
  font-size: 0.78rem;
  font-weight: 600;
}

.empty-state {
  padding: 2rem 1.25rem;
  text-align: center;
  background: var(--utpost-bg);
  border: 1px dashed var(--utpost-border);
  border-radius: 12px;
}

.empty-title {
  margin: 0 0 0.35rem;
  font-weight: 700;
  color: var(--utpost-forest-dark);
}

.empty-subtitle {
  margin: 0;
  font-size: 0.9rem;
  color: var(--utpost-muted);
}

@media (max-width: 720px) {
  .filter-controls {
    grid-template-columns: 1fr;
  }

  .field-checkbox {
    padding-bottom: 0;
  }
}
</style>
