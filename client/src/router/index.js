import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import { useAuthStore } from '../stores/auth'

// M10: alla vyer utom startsidan laddas först när man går till dem. () => import(...) gör att
// vite bygger en egen chunk per vy, och browsern hämtar den vid navigeringen. Startsidan hålls
// kvar i huvudbundlen: den är sidan de flesta landar på, och en extra hämtning där skulle
// skjuta upp LCP i stället för att tidigarelägga den.
const GuidesView = () => import('@/views/GuidesView.vue')
const GuideDetailView = () => import('@/views/GuideDetailView.vue')
const ToursView = () => import('@/views/ToursView.vue')
const TourDetailView = () => import('@/views/TourDetailView.vue')
const ProfileView = () => import('@/views/ProfileView.vue')
const LoginView = () => import('@/views/LoginView.vue')

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
    },
    {
      path: '/guider',
      name: 'guides',
      component: GuidesView,
    },
    {
      path: '/guider/:slug',
      name: 'guide-detail',
      component: GuideDetailView,
    },
    {
      path: '/turer',
      name: 'tours',
      component: ToursView,
    },
    {
      path: '/turer/:id',
      name: 'tour-detail',
      component: TourDetailView,
    },
    {
      path: '/profil',
      name: 'profile',
      component: ProfileView,
      meta: { requiresAuth: true },
    },
    {
      path: '/logga-in',
      name: 'login',
      component: LoginView,
    },
  ],
})

router.beforeEach((to) => {
  const auth = useAuthStore()

  if (to.meta.requiresAuth && !auth.isLoggedIn) {
    return {
      name: 'login',
      query: { till: to.fullPath },
    }
  }
})

export default router
