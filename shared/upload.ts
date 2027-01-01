// Upload rules, used by the API and by `AppFileUpload`
export const MAX_UPLOAD_SIZE = 10 * 1024 * 1024
// Per request, only multipart requests can carry more than one
export const MAX_UPLOAD_FILES = 10

export const UPLOAD_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'pdf', 'doc', 'docx', 'xls', 'xlsx', 'csv', 'txt']

// The ones a browser can show as a picture, e.g. the image of a product
export const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp']

// Same format as the native `accept` attribute
export const UPLOAD_ACCEPT = UPLOAD_EXTENSIONS.map(extension => `.${extension}`).join(',')
export const IMAGE_ACCEPT = IMAGE_EXTENSIONS.map(extension => `.${extension}`).join(',')

// A file as `POST /api/files` returns it
export interface UploadedFile {
	id: string
	filename: string
	extension: string
	size: number
}
