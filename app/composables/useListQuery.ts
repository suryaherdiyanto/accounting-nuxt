export function useListQuery() {
    const route = useRoute()
    const router = useRouter()
    const listQuery = reactive<TableQuery>({
        page: 1,
        search: null,
        perPage: 15,
        sort: null,
    })

    listQuery.page = Number(route.query.page) || 1

    listQuery.search = String(route.query.search || '')

    if (route.query.sort && route.query.order) {
        listQuery.sort = { column: String(route.query.sort), direction: String(route.query.order) === 'desc' ? 'desc' : 'asc' }
    }

    // Default values are left out to keep the URL clean.
    // Replace instead of push, so typing doesn't fill up the browser history
    const syncUrl = () => router.replace({
        query: {
            ...route.query,
            page: listQuery.page > 1 ? String(listQuery.page) : undefined,
            search: listQuery.search || undefined,
            sort: listQuery.sort?.column,
            order: listQuery.sort?.direction,
        },
    })

    function setSearch(keyword: string) {
        listQuery.search = keyword
        listQuery.page = 1
        syncUrl()
    }

    function setOrder(value: TableOrder | null) {
        listQuery.sort = value
        listQuery.page = 1
        syncUrl()
    }

    watch(() => listQuery.page, syncUrl)

    return { listQuery, setSearch, setOrder }
}
