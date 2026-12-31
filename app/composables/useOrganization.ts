export type CurrentOrganization = {
    id: string
    name: string
    logo: string | null
    // Of its country
    dialCode: string
    currency: { code: string, symbol: string } | null
}

// The organization of the current `/app/{id}` page, set by the auth middleware before the page opens
export function useOrganization() {
    const organization = useState<CurrentOrganization | null>('organization', () => null)

    // e.g. '/coa' -> '/app/{id}/coa'
    const appPath = (path: string) => `/app/${organization.value?.id}${path}`

    return { organization, appPath }
}
