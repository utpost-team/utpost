<script setup lang="ts">
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

function handleLogout() {
  auth.logout()
  router.push('/logga-in')
}
</script>

<template>
  <header class="topbar">
    <RouterLink to="/" class="logo">Utpost</RouterLink>
    <nav>
      <RouterLink to="/guider">Guider</RouterLink>
      <RouterLink to="/turer">Turer</RouterLink>

      <template v-if="auth.isLoggedIn">
        <RouterLink to="/profil" class="muted"
          >Inloggad som {{ auth.user?.display_name }}</RouterLink
        >
        <button @click="handleLogout">Logga ut</button>
      </template>
      <template v-else>
        <RouterLink to="/logga-in">Logga in</RouterLink>
      </template>
    </nav>
  </header>
</template>

<style scoped>
.topbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  padding: 16px 0;
  border-bottom: 1px solid var(--border);
}
.logo {
  font-weight: 700;
  font-size: 1.25rem;
  text-decoration: none;
  color: inherit;
}
nav {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
}
nav a.router-link-active {
  font-weight: 600;
}
</style>
