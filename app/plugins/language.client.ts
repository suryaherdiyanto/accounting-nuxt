import { LANGUAGE_STORAGE_KEY } from '~/composables/useLanguage'

export default defineNuxtPlugin({
  name: 'language',
  dependsOn: ['i18n:plugin'],
  setup(nuxtApp) {
    const { $i18n } = nuxtApp

    // Tells the API which language to answer in. `$fetch`, `useFetch` and `$csrfFetch` all end up here,
    // while `$fetch` itself can't be replaced: Nuxt keeps its own reference to it
    const { fetch } = globalThis
    globalThis.fetch = (input, init) => {
      if (typeof input !== 'string' || !input.startsWith('/api/')) return fetch(input, init)

      const headers = new Headers(init?.headers)
      headers.set('x-locale', $i18n.locale.value)
      return fetch(input, { ...init, headers })
    }

    async function restoreLanguage() {
      let saved: string | null = null
      try {
        saved = localStorage.getItem(LANGUAGE_STORAGE_KEY)
      } catch {}

      const locale = $i18n.locales.value.find(({ code }) => code === saved)
      if (locale) await $i18n.setLocale(locale.code)
    }

    // The server can't read localStorage and renders the default language, so switch once that is hydrated
    nuxtApp.hooks.hookOnce('app:suspense:resolve', restoreLanguage)

    return { provide: { restoreLanguage } }
  },
})
