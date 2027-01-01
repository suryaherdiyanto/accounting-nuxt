import { randomUUID } from "crypto";
import { extname } from "path";
import { MAX_UPLOAD_FILES, MAX_UPLOAD_SIZE, UPLOAD_EXTENSIONS } from "../../shared/upload";
import type { FileManager } from "../database/schema";
import fileManagerRepo from "../repositories/filemanager.repository";
import { uploadSchema } from "../schemas/file";
import { ValidationError } from "../utils/errors";
import LocalStorage from "./drivers/local.storage";
import StorageService from "./storage.service";

const storage = new StorageService(new LocalStorage(process.env.UPLOAD_PATH || undefined))

const tooLarge = () => new ValidationError({ file: { key: "errors.file.tooLarge", params: { max: MAX_UPLOAD_SIZE / 1024 / 1024 } } })

type UploadPart = {
	filename: string,
	// Only called once the file is allowed, so a refused one isn't read
	open: () => ReadableStream<Uint8Array>
}

const upload = async (organizationId: number, { open, ...input }: UploadPart): Promise<FileManager> => {
	const result = uploadSchema.safeParse(input)
	if (!result.success) throw ValidationError.fromZod(result.error)

	const { filename } = result.data
	const extension = extname(filename).slice(1).toLowerCase()

	if (!UPLOAD_EXTENSIONS.includes(extension)) throw new ValidationError({ file: "errors.file.unsupported" })

	// Never the client's name on disk, it may contain path segments or collide
	const storedName = `${randomUUID()}.${extension}`
	const dir = String(organizationId)
	let size = 0

	const counter = new TransformStream<Uint8Array, Uint8Array>({
		transform(chunk, controller) {
			size += chunk.byteLength
			if (size > MAX_UPLOAD_SIZE) throw tooLarge()
			controller.enqueue(chunk)
		}
	})

	await storage.putStream(storedName, open().pipeThrough(counter), dir)

	try {
		if (size === 0) throw new ValidationError({ file: "errors.file.empty" })

		const file = await fileManagerRepo.create(organizationId, {
			filename: storedName,
			extension,
			size,
			path: `${dir}/${storedName}`,
			storage: "local"
		})
		if (!file) throw new Error("Gagal menyimpan berkas")

		return file
	} catch (error) {
		// No file without its record
		await storage.delete(storedName, dir)
		throw error
	}
}

// All or nothing: when one file is refused, those saved before it are removed again
const uploadMany = async (organizationId: number, parts: AsyncIterable<UploadPart>): Promise<FileManager[]> => {
	const saved: FileManager[] = []

	try {
		for await (const part of parts) {
			if (saved.length === MAX_UPLOAD_FILES) {
				throw new ValidationError({ file: { key: "errors.file.tooMany", params: { max: MAX_UPLOAD_FILES } } })
			}
			saved.push(await upload(organizationId, part))
		}
		if (!saved.length) throw new ValidationError({ file: "errors.file.none" })

		return saved
	} catch (error) {
		// `allSettled`, a failed cleanup must not hide why the upload failed
		await Promise.allSettled(saved.map(async (file) => {
			await fileManagerRepo.remove(organizationId, file.id)
			await storage.delete(file.path)
		}))
		throw error
	}
}

export default {
	uploadMany
}
