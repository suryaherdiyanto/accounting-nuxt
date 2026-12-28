export type CurrentOrganization = {
    id: string
    name: string
}

// The organization of the current `/app/{id}` page, set by the auth middleware before the page opens
export function useOrganization() {
    const organization = useState<CurrentOrganization | null>('organization', () => null)

    // e.g. '/coa' -> '/app/{id}/coa'
    const appPath = (path: string) => `/app/${organization.value?.id}${path}`

    return { organization, appPath }
}
