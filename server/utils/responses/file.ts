import type { UploadedFile } from '../../../shared/upload'
import type { FileManager } from '../../database/schema'
import { encodeId } from '../hashid'

// What the client gets: obfuscated id, without where the file is stored
export const toFileResponse = ({ id, filename, extension, size }: FileManager): UploadedFile => ({
	id: encodeId(id),
	filename,
	extension,
	size,
})
