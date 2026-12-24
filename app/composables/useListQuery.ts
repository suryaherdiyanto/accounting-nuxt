import type { LocationQueryValue } from 'vue-router'
import type { TableOrder } from '~/components/AppTable.vue'

// List state (search, order, page) kept in the URL, so it survives a refresh and can be shared
export function useListQuery(sortableColumns: string[] = []) {
    const route = useRoute()
    const router = useRouter()

    const first = (value: LocationQueryValue | LocationQueryValue[] | undefined) =>
        (Array.isArray(value) ? value[0] : value) ?? ''

    // The URL can be edited by hand, invalid values fall back to the default
    const page = computed({
        get: () => {
            const value = Number(first(route.query.page))
            return Number.isInteger(value) && value > 0 ? value : 1
        },
        set: (value) => { router.push({ query: withPage(value) }) },
    })

    const search = computed(() => first(route.query.search))

    const order = computed<TableOrder | null>(() => {
        const column = first(route.query.sort)
        if (!sortableColumns.includes(column)) return null

        return { column, direction: first(route.query.order) === 'desc' ? 'desc' : 'asc' }
    })

    // Default values are left out to keep the URL clean
    const withPage = (value: number) => ({ ...route.query, page: value > 1 ? String(value) : undefined })

    // Replace instead of push, so typing doesn't fill up the browser history
    function setSearch(keyword: string) {
        router.replace({ query: { ...withPage(1), search: keyword || undefined } })
    }

    function setOrder(value: TableOrder | null) {
        router.replace({ query: { ...withPage(1), sort: value?.column, order: value?.direction } })
    }

    // For a page number past the end, e.g. from an old link
    function clampPage(totalPages: number) {
        if (totalPages > 0 && page.value > totalPages) router.replace({ query: withPage(totalPages) })
    }

    return { page, search, order, setSearch, setOrder, clampPage }
}
