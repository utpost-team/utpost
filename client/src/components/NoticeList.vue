<script setup lang="ts">
import type { Notice } from '../lib/notices'
import RichText from './RichText.vue'

// M9: redaktionens notiser. Innehållet kommer ur CMS:et via vårt eget GraphQL-API – komponenten
// vet inte det, och behöver inte veta det. level säger vad notisen ÄR (info eller varning);
// att en varning är gul bestäms här, i klienten.
defineProps<{ notices: Notice[] }>()

// Det förhandsgranskningen visar utöver det publicerade (bara för redaktionen).
const STATUS: Record<string, string> = { draft: 'Utkast', changed: 'Ändrad, inte publicerad' }
</script>

<template>
  <section v-if="notices.length" class="notices" aria-label="Notiser från redaktionen">
    <article v-for="notice in notices" :key="notice.id" class="notice" :class="notice.level">
      <h3>
        {{ notice.title }}
        <span v-if="STATUS[notice.status]" class="status">{{ STATUS[notice.status] }}</span>
      </h3>
      <RichText :paragraphs="notice.body" />
      <p v-if="notice.guideSlug" class="muted">
        Gäller <RouterLink :to="`/guider/${notice.guideSlug}`">den här guiden</RouterLink>
      </p>
    </article>
  </section>
</template>

<style scoped>
/* Färgerna kommer från tokens i main.css – där finns också mörkt läge. */
.notice {
  border-left: 4px solid var(--info-border);
  background: var(--info-bg);
  padding: 8px 16px;
  margin: 12px 0;
  max-width: 70ch;
}
.notice.varning {
  border-color: var(--warn-border);
  background: var(--warn-bg);
}
.notice h3 {
  margin: 4px 0;
}
.notice :deep(p) {
  margin: 4px 0;
}
.status {
  margin-left: 8px;
  padding: 1px 8px;
  border: 1px solid var(--muted);
  border-radius: 10px;
  font-size: 0.75rem;
  font-weight: normal;
}
</style>
