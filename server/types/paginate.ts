export type PaginatedResults<T> = {
    total: number,
    perPage: number,
    items: T[]
}