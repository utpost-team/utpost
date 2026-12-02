<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useQuery } from '@urql/vue'
import { graphql } from '../gql'
import { heroImage, HERO_WIDTH, HERO_HEIGHT } from '../lib/heroImage'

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
      heroImage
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
    <form class="row" @submit.prevent="search">
      <input v-model="query" placeholder="Sök på namn eller landskap" />
      <button type="submit" class="btn-primary">Sök</button>
    </form>
    <p v-if="error" role="alert">Kunde inte hämta guiderna</p>
    <p v-else-if="fetching || !data">Laddar…</p>
    <p v-else-if="guides.length === 0">Inga guider hittades</p>
    <div v-else class="grid">
      <div v-for="guide in guides" :key="guide.id" class="card">
        <!-- M10: 40 kort, de flesta under skärmkanten. loading="lazy" hämtar en bild först när
             kortet närmar sig skärmen. sizes: ett kort är högst ~300 px brett (gridet), hela
             bredden på en smal mobil. -->
        <img
          v-if="heroImage(guide.heroImage)"
          class="card-img"
          :src="heroImage(guide.heroImage)!.src"
          :srcset="heroImage(guide.heroImage)!.srcset"
          sizes="(max-width: 600px) calc(100vw - 64px), 300px"
          :width="HERO_WIDTH"
          :height="HERO_HEIGHT"
          loading="lazy"
          decoding="async"
          alt=""
        />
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
