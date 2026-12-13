export type PaginatedResults<T> = {
    total: number,
	totalPages: number,
	firstPage: number,
	lastPage: number,
    perPage: number,
    items: T[]
}
