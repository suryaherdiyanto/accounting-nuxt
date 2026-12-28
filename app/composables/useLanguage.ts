export const LANGUAGE_STORAGE_KEY = 'locale'

// The language of the app, remembered in localStorage and restored by `plugins/language.client.ts`
export function useLanguage() {
    const { locale, locales, setLocale } = useI18n()

    async function setLanguage(code: typeof locale.value) {
        await setLocale(code)
        try {
            localStorage.setItem(LANGUAGE_STORAGE_KEY, code)
        } catch {}
    }

    return { language: locale, languages: locales, setLanguage }
}
