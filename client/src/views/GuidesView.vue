<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useQuery } from '@urql/vue'
import { graphql } from '../gql'

// Guidelistan. M9 steg 4: hämtas via GraphQL i stället för REST (/api/guides), så att utdraget
// kan komma ur CMS:et: ingress är redaktionens korta text, som data. Tidigare var utdraget de
// första 180 tecknen av body_html, insatta med v-html (skuld 7 och 10) – och HTML:en klipptes
// mitt i en tagg. Titel, region och längd kommer fortfarande ur Postgres; API:et kopplar ihop dem.
const GuidesDocument = graphql(/* GraphQL */ `
  query Guides {
    guides {
      id
      slug
      title
      region
      difficulty
      lengthKm
      ingress
    }
  }
`)

const { data, fetching, error } = useQuery({ query: GuidesDocument })

// Sökningen filtrerar listan vi redan har – den gäller först när man trycker på Sök.
const query = ref('')
const applied = ref('')
const search = () => {
  applied.value = query.value.toLowerCase()
}
const guides = computed(() =>
  (data.value?.guides ?? []).filter(
    (g) =>
      g.title.toLowerCase().includes(applied.value) ||
      g.region.toLowerCase().includes(applied.value),
  ),
)
</script>

<template>
  <div>
    <h1>Guider</h1>
    <div class="searchrow">
      <input v-model="query" placeholder="Sök på namn eller landskap" />
      <button class="btn-primary" @click="search">Sök</button>
    </div>
    <p v-if="error" role="alert">Kunde inte hämta guiderna</p>
    <p v-else-if="fetching || !data">Laddar…</p>
    <p v-else-if="guides.length === 0">Inga guider hittades</p>
    <div v-else class="grid">
      <div v-for="guide in guides" :key="guide.id" class="card">
        <h3>
          <RouterLink :to="`/guider/${guide.slug}`">{{ guide.title }}</RouterLink>
        </h3>
        <p class="muted">{{ guide.region }} · {{ guide.difficulty }} · {{ guide.lengthKm }} km</p>
        <!-- Ingressen ur CMS:et, som text. Finns ingen (CMS:et avstängt eller nere) visas inget. -->
        <p v-if="guide.ingress" class="excerpt">{{ guide.ingress }}</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.card {
  border: 1px solid #ddd;
  padding: 12px;
  border-radius: 4px;
}
</style>
