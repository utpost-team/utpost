<script setup lang="ts">
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const email = ref('')
const password = ref('')
const error = ref<string | null>(null)
const busy = ref(false)

// Efter inloggning: tillbaka dit användaren var på väg (?till=/turer/1/bild), annars startsidan.
// Bara relativa adresser – en "till" som pekar på en annan sajt ignoreras (open redirect).
const next = () => {
  const till = route.query.till
  return typeof till === 'string' && till.startsWith('/') && !till.startsWith('//') ? till : '/'
}

const submit = async () => {
  error.value = null
  busy.value = true
  try {
    await auth.login({ email: email.value, password: password.value })
    router.push(next())
  } catch (err) {
    error.value = (err as Error).message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="login">
    <h1>Logga in</h1>
    <form class="stack" @submit.prevent="submit">
      <label>
        E-post
        <input v-model="email" type="email" autocomplete="username" required />
      </label>
      <label>
        Lösenord
        <input v-model="password" type="password" autocomplete="current-password" required />
      </label>
      <p v-if="error" role="alert" class="error">{{ error }}</p>
      <button type="submit" class="btn-primary" :disabled="busy">Logga in</button>
    </form>
  </div>
</template>

<style scoped>
.login {
  max-width: 360px;
}
label {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
</style>
