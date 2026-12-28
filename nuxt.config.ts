// https://nuxt.com/docs/api/configuration/nuxt-config
import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  modules: ['@nuxtjs/google-fonts', 'nuxt-auth-utils', 'nuxt-csurf', '@nuxtjs/i18n', '@nuxt/test-utils/module'],
  i18n: {
    // The language is not part of the URL
    strategy: 'no_prefix',
    defaultLocale: 'id',
    locales: [
      { code: 'id', name: 'Indonesia', file: 'id.json' },
      { code: 'en', name: 'English', file: 'en.json' },
    ],
    // Would use a cookie, the choice is kept in localStorage (see `useLanguage`)
    detectBrowserLanguage: false,
  },
  csurf: {
    // DELETE isn't protected by default
    methodsToProtect: ['POST', 'PUT', 'PATCH', 'DELETE'],
  },
  runtimeConfig: {
    public: {
      appName: process.env.APP_NAME
    }
  },
  googleFonts: {
    families: {
      'DM Sans': [100, 200, 300, 400, 500, 600, 700, 800, 900],
      Tourney: [100, 200, 300, 400, 500, 600, 700, 800, 900]
    },
    download: true
  },
  compatibilityDate: '2025-07-15',
  routeRules: {
    '/login': { appLayout: 'login' },
    '/app/**': { appLayout: 'dashboard' },
    '/organizations/**': { appLayout: 'organization' }
  },
  components: [
    { path: '~/components', pathPrefix: false },
  ],
  devtools: { enabled: true },
  pages: true,
  css: ['~/assets/css/main.css'],
  vite: {
    plugins: [
      tailwindcss(),
    ],
    optimizeDeps: {
      include: ['preline']
    }
  },
})
