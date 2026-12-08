<template>
  <section class="tour-search-filter" aria-label="Sök och filtrera turer">
    <form class="filter-panel" @submit.prevent>
      <div class="filter-header">
        <h2 class="filter-title">Hitta turer i Utpost</h2>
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
            placeholder="T.ex. Kungsleden eller Anna..."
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
            <input
              id="tour-only-images"
              v-model="onlyWithImages"
              type="checkbox"
            />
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
        <li
          v-for="tour in filteredTours"
          :key="tour.id ?? getTourName(tour)"
          class="tour-card"
        >
          <button
            type="button"
            class="tour-card-button"
            @click="emit('select', tour)"
          >
            <div class="tour-media">
              <img
                v-if="getPrimaryImage(tour)"
                :src="getPrimaryImage(tour)"
                :alt="`Bild från turen ${getTourName(tour)}`"
                class="tour-image"
                loading="lazy"
              />
              <div v-else class="tour-image-placeholder" aria-hidden="true">
                Ingen bild
              </div>
            </div>

            <div class="tour-content">
              <div class="tour-top-row">
                <h3 class="tour-name">{{ getTourName(tour) }}</h3>
                <span class="tour-distance">
                  {{ formatDistance(getTourDistance(tour)) }} km
                </span>
              </div>

              <p class="tour-author">
                Av {{ getAuthorName(tour) }}
              </p>

              <p v-if="tour.description" class="tour-description">
                {{ tour.description }}
              </p>

              <div class="tour-meta">
                <span v-if="getImageCount(tour) > 0" class="badge badge-images">
                  {{ getImageCount(tour) }}
                  {{ getImageCount(tour) === 1 ? 'bild' : 'bilder' }}
                </span>
              </div>
            </div>
          </button>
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

<script setup>
import { computed, ref, watch } from 'vue'

const props = defineProps({
  tours: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits(['select', 'filter-change'])

const searchQuery = ref('')
const minLengthKm = ref(null)
const onlyWithImages = ref(false)

function getTourName(tour) {
  return tour.name || tour.title || 'Namnlös tur'
}

function getAuthorName(tour) {
  if (typeof tour.user === 'string' && tour.user.trim()) {
    return tour.user
  }
  return (
    tour.user?.name ||
    tour.user?.username ||
    tour.username ||
    tour.author ||
    'Okänd användare'
  )
}

function getTourDistance(tour) {
  const raw = tour.distanceKm ?? tour.lengthKm ?? tour.distance ?? 0
  const parsed = Number(raw)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
}

function getImageCount(tour) {
  if (Array.isArray(tour.images)) {
    return tour.images.filter(Boolean).length
  }
  if (tour.imageUrl || tour.image) {
    return 1
  }
  return tour.hasImages ? 1 : 0
}

function getPrimaryImage(tour) {
  if (Array.isArray(tour.images) && tour.images.length > 0) {
    const first = tour.images.find(Boolean)
    return typeof first === 'string' ? first : first?.url || ''
  }
  return tour.imageUrl || tour.image || ''
}

function formatDistance(distance) {
  return Number.isInteger(distance)
    ? String(distance)
    : distance.toFixed(1).replace('.', ',')
}

const normalizedMinLength = computed(() => {
  const value = Number(minLengthKm.value)
  return Number.isFinite(value) && value > 0 ? value : 0
})

const hasActiveFilters = computed(() => {
  return (
    searchQuery.value.length > 0 ||
    normalizedMinLength.value > 0 ||
    onlyWithImages.value
  )
})

const filteredTours = computed(() => {
  const query = searchQuery.value.toLowerCase()
  const minDistance = normalizedMinLength.value

  return props.tours.filter((tour) => {
    if (query) {
      const nameMatch = getTourName(tour).toLowerCase().includes(query)
      const authorMatch = getAuthorName(tour).toLowerCase().includes(query)
      if (!nameMatch && !authorMatch) {
        return false
      }
    }

    if (minDistance > 0 && getTourDistance(tour) < minDistance) {
      return false
    }

    if (onlyWithImages.value && getImageCount(tour) === 0) {
      return false
    }

    return true
  })
})

function resetFilters() {
  searchQuery.value = ''
  minLengthKm.value = null
  onlyWithImages.value = false
}

watch(
  [searchQuery, normalizedMinLength, onlyWithImages, filteredTours],
  () => {
    emit('filter-change', {
      searchQuery: searchQuery.value,
      minLengthKm: normalizedMinLength.value,
      onlyWithImages: onlyWithImages.value,
      results: filteredTours.value,
    })
  }
)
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

.tour-card-button {
  display: grid;
  grid-template-columns: 140px 1fr;
  width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  text-align: left;
  cursor: pointer;
  color: inherit;
}

.tour-media {
  background: var(--utpost-moss);
  min-height: 112px;
}

.tour-image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.tour-image-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 0.75rem;
  font-size: 0.8rem;
  color: var(--utpost-muted);
  text-align: center;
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

.tour-description {
  margin: 0.2rem 0 0;
  font-size: 0.9rem;
  line-height: 1.4;
  color: var(--utpost-text);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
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

  .tour-card-button {
    grid-template-columns: 1fr;
  }

  .tour-media {
    height: 160px;
  }
}
</style>
