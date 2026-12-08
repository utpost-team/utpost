<script setup lang="ts">
import { useQuery } from '@urql/vue'
import { graphql } from '../gql'
import TourSearchFilter from '../components/TourSearchFilter.vue'

// Turlistan via GraphQL (M5). Via REST hämtade /api/tours alla mätpunkter för en tabell med
// fem kolumner; nu ber frågan om det tabellen behöver. Det här är samma fråga som mäts i README
// (Mätning före/efter) och i integrationstestet: 135 databasfrågor i M4, 4 med DataLoader.
const TurerDocument = graphql(/* GraphQL */ `
  query Turer {
    tours {
      id
      title
      distanceM
      startedAt
      user {
        displayName
      }
      guide {
        title
        slug
      }
      photos {
        id
      }
    }
  }
`)

const { data, fetching, error } = useQuery({ query: TurerDocument })
</script>

<template>
  <p v-if="error" role="alert">Kunde inte hämta turerna</p>
  <p v-else-if="fetching || !data">Laddar…</p>
  <p v-else-if="data.tours.length === 0">Inga turer än</p>
  <div v-else>
    <h1>Turer</h1>
    <TourSearchFilter :tours="data.tours" />
  </div>
</template>
