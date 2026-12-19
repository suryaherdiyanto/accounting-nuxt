export type AccountType = 'Assets' | 'Liabilities' | 'Equity' | 'Income' | 'Expenses'

export const accountTypeLabels: Record<AccountType, string> = {
    Assets: 'Aset',
    Liabilities: 'Kewajiban',
    Equity: 'Ekuitas',
    Income: 'Pendapatan',
    Expenses: 'Beban',
}

export const accountTypeOptions = (Object.keys(accountTypeLabels) as AccountType[]).map(value => ({
    value,
    label: accountTypeLabels[value],
}))

// Full class strings so Tailwind can detect them
export const accountTypeBadges: Record<AccountType, string> = {
    Assets: 'bg-primary/10 text-primary',
    Liabilities: 'bg-warning/10 text-warning',
    Equity: 'bg-info/10 text-info',
    Income: 'bg-success/10 text-success',
    Expenses: 'bg-danger/10 text-danger',
}

export const formatRupiah = (value: number | string) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(value))

export const formatDateTime = (value: string | Date) =>
    new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
