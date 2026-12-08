<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useQuery } from '@urql/vue'
import { graphql } from '../gql'
import { formatKm } from '../lib/format'
import { useAuthStore } from '@/stores/auth'

// Hämtar bara den inloggade användarens egna turer via Query.myTours (löser skuld 20).
const ProfilTurerDocument = graphql(/* GraphQL */ `
  query ProfilTurer {
    myTours {
      id
      title
      distanceM
    }
  }
`)

const auth = useAuthStore()
const router = useRouter()

const { data, error } = useQuery({
  query: ProfilTurerDocument,
  requestPolicy: 'network-only',
  pause: computed(() => !auth.user),
})

const myTours = computed(() => data.value?.myTours ?? [])

const totalDistanceM = computed(() => myTours.value.reduce((sum, t) => sum + t.distanceM, 0))

function handleLogout() {
  auth.logout()
  router.push('/')
}
</script>

<template>
  <p v-if="!auth.user">Du är inte inloggad.</p>
  <div v-else>
    <h1>{{ auth.user.display_name }}</h1>
    <p class="muted">{{ auth.user.email }} · {{ auth.user.role }}</p>
    <h2>
      Mina turer<template v-if="data && !error"> ({{ myTours.length }})</template>
    </h2>
    <p v-if="error" role="alert">Kunde inte hämta dina turer</p>
    <p v-else-if="!data">Laddar…</p>
    <p v-else-if="myTours.length === 0">Du har inga turer än.</p>
    <template v-else>
      <p class="muted">Total sträcka: {{ formatKm(totalDistanceM) }}</p>
      <ul class="list">
        <li v-for="t in myTours" :key="t.id">
          <RouterLink :to="`/turer/${t.id}`">{{ t.title }}</RouterLink>
          · {{ formatKm(t.distanceM) }}
        </li>
      </ul>
    </template>
    <p><button type="button" @click="handleLogout">Logga ut</button></p>
  </div>
</template>
