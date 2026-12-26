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

    // Default values are left out to keep the URL clean
    const withPage = (value: number) => ({ ...route.query, page: value > 1 ? String(value) : undefined })

    // Replace instead of push, so typing doesn't fill up the browser history
    function setSearch(keyword: string) {
        listQuery.search = keyword
        router.replace({ query: { ...withPage(1), search: keyword || undefined } })
    }

    function setOrder(value: TableOrder | null) {
        listQuery.sort = value
        router.replace({ query: { ...withPage(1), sort: value?.column, order: value?.direction } })
    }

    watch(
        () => listQuery.page,
        (value) => {
            router.replace({ query: withPage(value) })
        }
    )

    return { listQuery, setSearch, setOrder }
}
