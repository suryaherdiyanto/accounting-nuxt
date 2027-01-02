export type TableColumn = {
    key: string
    label: string
    sortable?: boolean
    class?: string
}

export type TableOrder = {
    column: string
    direction: 'asc' | 'desc'
}

export type TableQuery = {
    page: number
    perPage: number
    search: string | null
    sort: TableOrder | null
    // Empty string means not filtered
    filter: Record<string, string>
}