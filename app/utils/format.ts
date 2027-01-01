export const formatRupiah = (value: number | string, maximumFractionDigits = 0) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits }).format(Number(value))

export const formatMoney = (value: number | string, currency = 'USD', maximumFractionDigits = 0) =>
    new Intl.NumberFormat('en-US', { style: 'currency', minimumFractionDigits: 0, maximumFractionDigits, currency }).format(Number(value))

export const formatDateTime = (value: string | Date, locale: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))