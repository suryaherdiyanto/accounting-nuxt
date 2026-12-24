// Search, sort and pagination only change the query, that isn't a page change so hide the loading bar
export default defineNuxtRouteMiddleware((to, from) => {
  if (import.meta.client && !useNuxtApp().isHydrating && to.path === from.path) {
    useLoadingIndicator().finish({ force: true })
  }
})
