export type AccountType = 'Assets' | 'Liabilities' | 'Equity' | 'Income' | 'Expenses'

// Their labels are `coa.types.{type}` in the locale files
export const accountTypes: AccountType[] = ['Assets', 'Liabilities', 'Equity', 'Income', 'Expenses']

// Full class strings so Tailwind can detect them
export const accountTypeBadges: Record<AccountType, string> = {
    Assets: 'bg-primary/10 text-primary',
    Liabilities: 'bg-warning/10 text-warning',
    Equity: 'bg-info/10 text-info',
    Income: 'bg-success/10 text-success',
    Expenses: 'bg-danger/10 text-danger',
}