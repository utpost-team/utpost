<script setup lang="ts">
import type { Block } from '../lib/notices'
import RichText from './RichText.vue'

// M9 steg 4: guidens text som data – block i stället för en HTML-sträng ur databasen (skuld 10).
// Vi väljer elementet utifrån vad blocket ÄR: heading → h2/h3, paragraph → p, list → ul/li.
// Textbitarna ritas av RichText, som sätter in texten som text. Ingen v-html här heller.
defineProps<{ blocks: Block[] }>()

// Bara de nivåer schemat lovar. En okänd nivå blir h3 hellre än något vi inte valt.
const headingTag = (level?: number | null) => (level === 2 ? 'h2' : 'h3')
</script>

<template>
  <template v-for="(block, i) in blocks" :key="i">
    <component :is="headingTag(block.level)" v-if="block.kind === 'heading'">
      <RichText :paragraphs="[{ runs: block.runs }]" inline />
    </component>
    <RichText v-else-if="block.kind === 'paragraph'" :paragraphs="[{ runs: block.runs }]" />
    <ul v-else-if="block.kind === 'list'">
      <li v-for="(item, j) in block.items" :key="j">
        <RichText :paragraphs="[item]" inline />
      </li>
    </ul>
  </template>
</template>
