<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useQuery } from '@urql/vue'
import { graphql } from '../gql'
import NoticeList from '../components/NoticeList.vue'
import RichBlocks from '../components/RichBlocks.vue'

// Detaljvyn: frågan tar en variabel ($slug) och hämtar guiden samt dess notiser ur GraphQL-API:et.
// Codegen genererar typen för variablerna och svaret ur schemat.
// M9 steg 4: guidens text (body) kommer ur CMS:et som block – inte som HTML ur databasen.
const GuideDocument = graphql(/* GraphQL */ `
  query Guide($slug: String!) {
    guide(slug: $slug) {
      slug
      title
      region
      difficulty
      lengthKm
      body {
        kind
        level
        runs {
          text
          bold
          italic
          href
        }
        items {
          runs {
            text
            bold
            italic
            href
          }
        }
      }
      notices {
        id
        title
        level
        status
        body {
          runs {
            text
            bold
            italic
            href
          }
        }
      }
    }
  }
`)

const route = useRoute()
// Variablerna är reaktiva: byter adressen slug kör urql frågan igen (eller svarar ur cachen).
const variables = computed(() => ({ slug: route.params.slug as string }))
const { data, fetching, error } = useQuery({ query: GuideDocument, variables })
</script>

<template>
  <p v-if="error" role="alert">Kunde inte hämta guiden: {{ error.message }}</p>
  <p v-else-if="fetching || !data">Laddar…</p>
  <p v-else-if="!data.guide" role="alert">Det finns ingen guide som heter så.</p>
  <article v-else class="guide">
    <h1>{{ data.guide.title }}</h1>
    <p class="muted">
      {{ data.guide.region }} · {{ data.guide.difficulty }} · {{ data.guide.lengthKm }} km
    </p>
    <!-- M9: notiserna för den här guiden kommer ur CMS:et, som data. -->
    <NoticeList :notices="data.guide.notices" />
    <!-- M9 steg 4: guidens text ur CMS:et, som block. Tom lista = CMS:et svarade inte (eller är avstängt). -->
    <div v-if="data.guide.body.length" class="body">
      <RichBlocks :blocks="data.guide.body" />
    </div>
    <p v-else class="muted">Guidens text kunde inte hämtas just nu.</p>
  </article>
</template>

<style scoped>
.muted {
  color: #777;
  font-size: 14px;
}
.body {
  max-width: 70ch;
}
</style>
