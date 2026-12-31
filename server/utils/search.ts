// The wildcards of LIKE are escaped to match them literally
export const escapeLike = (value: string) => value.replace(/[\\%_]/g, '\\$&')

// Matches the value anywhere in the column
export const toPattern = (search: string) => `%${escapeLike(search)}%`

// Turns a `...Searchable` into [column, pattern] pairs, only for the filled in fields
export const toFilters = <T extends Partial<Record<keyof T, string>>>(search?: T) => Object.entries<string | undefined>(search ?? {})
    .flatMap(([column, value]) => value ? [[column as keyof T, toPattern(value)] as const] : [])
