// The message of a failed request, to show to the user
export function getErrorMessage(error: any, fallback = 'Terjadi kesalahan, silakan coba lagi') {
    // The only 403 is a rejected CSRF token, reloading the page gets a new one
    if (error?.statusCode === 403) return 'Halaman sudah kedaluwarsa, silakan muat ulang halaman'

    return error?.data?.message || fallback
}
