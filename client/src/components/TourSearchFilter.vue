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
const searchInputRef = ref<HTMLInputElement | null>(null)

const normalizedMinLength = computed(() => {
  if (minLengthKm.value === '') return 0
  const value =
    typeof minLengthKm.value === 'number' ? minLengthKm.value : Number(minLengthKm.value)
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
  searchInputRef.value?.focus()
}
</script>

<template>
  <section class="stack" aria-label="Sök och filtrera turer">
    <form class="card filter-form" @submit.prevent>
      <fieldset class="filter-fieldset">
        <legend>Filtrera turer</legend>
        <div class="row filter-controls">
          <div class="field">
            <label for="tour-search-input">Sök på tur eller användare</label>
            <input
              id="tour-search-input"
              ref="searchInputRef"
              v-model.trim="searchQuery"
              type="search"
              placeholder="T.ex. Fjällvandring eller Anna"
              autocomplete="off"
            />
          </div>

          <div class="field">
            <label for="tour-min-distance">Minsta längd (km)</label>
            <input
              id="tour-min-distance"
              v-model.number="minLengthKm"
              type="number"
              inputmode="decimal"
              min="0"
              step="0.5"
              placeholder="0"
            />
          </div>

          <label class="checkbox-label" for="tour-only-images">
            <input id="tour-only-images" v-model="onlyWithImages" type="checkbox" />
            <span>Endast turer med bilder</span>
          </label>

          <button type="button" :disabled="!hasActiveFilters" @click="resetFilters">
            Rensa filter
          </button>
        </div>
      </fieldset>
    </form>

    <p class="muted results-summary" role="status" aria-live="polite">
      Visar {{ filteredTours.length }} av {{ tours.length }}
      {{ tours.length === 1 ? 'tur' : 'turer' }}
    </p>

    <div v-if="filteredTours.length > 0" class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Tur</th>
            <th>Av</th>
            <th>Guide</th>
            <th>Längd</th>
            <th>Bilder</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="tour in filteredTours" :key="tour.id">
            <td>
              <RouterLink :to="`/turer/${tour.id}`">{{ tour.title }}</RouterLink>
            </td>
            <td>{{ tour.user.displayName }}</td>
            <td>{{ tour.guide ? tour.guide.title : '-' }}</td>
            <td>{{ formatKm(tour.distanceM) }}</td>
            <td>{{ tour.photos.length }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else class="card empty-filter">
      <p>Inga turer matchar filtret.</p>
    </div>
  </section>
</template>

<style scoped>
.filter-form {
  background: var(--surface);
}

.filter-fieldset {
  border: 0;
  margin: 0;
  padding: 0;
}

.filter-fieldset legend {
  font-weight: 600;
  margin-bottom: 8px;
}

.filter-controls {
  align-items: flex-end;
  gap: 12px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.field label {
  font-size: 0.9rem;
  color: var(--muted);
}

.checkbox-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 0;
  cursor: pointer;
}

.results-summary {
  margin: 0;
}

.empty-filter p {
  margin-top: 0;
}
</style>
