import "dotenv/config"
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator"
import { Pool } from "pg";
import { existsSync } from "fs";
import { readdir, readFile, rm } from "fs/promises";
import { join } from "path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import fileService from "../../server/services/file.service"
import { db } from "../../server/database";
import { fileManagers, users } from "../../server/database/schema";
import { dropTablesAndTypes } from "../../server/utils/migration";
import { ValidationError } from "../../server/utils/errors";
import { MAX_UPLOAD_FILES, MAX_UPLOAD_SIZE } from "../../shared/upload";

// Set before the service is imported, so tests don't write to the real uploads
const uploadPath = await vi.hoisted(async () => {
	const { mkdtemp } = await import("fs/promises")
	const { tmpdir } = await import("os")
	const { join } = await import("path")

	return process.env.UPLOAD_PATH = await mkdtemp(join(tmpdir(), "uploads-"))
})

const pool = new Pool({
  host: process.env.PG_TEST_HOST,
  port: Number(process.env.PG_TEST_PORT),
  user: process.env.PG_TEST_USER,
  password: process.env.PG_TEST_PASSWORD,
  database: process.env.PG_TEST_DB,
})

const source = (content: string | Uint8Array<ArrayBuffer>) => ({ open: () => new Blob([content]).stream() })
const upload = async (filename: string, part: { open: () => ReadableStream<Uint8Array> }) => {
	async function* parts() {
		yield { filename, ...part }
	}

	return (await fileService.uploadMany(1, parts()))[0]!
}
const storedFiles = async () => (await readdir(uploadPath, { recursive: true, withFileTypes: true })).filter(entry => entry.isFile())

describe("File Service", () => {
	beforeAll(async () => {
		await migrate(drizzle({ client: pool }), { migrationsFolder: './server/database/migrations', migrationsTable: '__drizzle_migrations'})
		await db.insert(users).values({ email: "test@example.com" })
	})
	afterAll(async () => {
		await dropTablesAndTypes(pool)
		await pool.end()
		await rm(uploadPath, { recursive: true, force: true })
	})

	describe("a single file", () => {
		it("should write the file and record it", async () => {
			const file = await upload("Laporan Akhir.TXT", source("halo dunia"))

			expect(file).toMatchObject({ organizationId: 1, extension: "txt", size: 10, storage: "local" })
			// The generated name, not the client's
			expect(file.filename).toMatch(/^[0-9a-f-]{36}\.txt$/)
			expect(file.path).toBe(`1/${file.filename}`)
			expect(await readFile(join(uploadPath, file.path), "utf8")).toBe("halo dunia")
		})
		it("should keep a file arriving in many chunks intact", async () => {
			const content = new Uint8Array(3 * 1024 * 1024).map((_, index) => index % 251)
			const file = await upload("besar.pdf", source(content))

			expect(file.size).toBe(content.length)
			expect(Buffer.from(content).equals(await readFile(join(uploadPath, file.path)))).toBe(true)
		})
		it("should not let the file name choose where it is written", async () => {
			const file = await upload("../../escape.txt", source("x"))

			expect(file.path).toMatch(/^1\/[0-9a-f-]{36}\.txt$/)
			expect(existsSync(join(uploadPath, file.path))).toBe(true)
		})
		it("should reject a missing file name or unsupported type without reading the file", async () => {
			const open = vi.fn(() => new Blob(["x"]).stream())

			for (const filename of ["", "virus.exe", "tanpa-ekstensi"]) {
				await expect(upload(filename, { open })).rejects.toBeInstanceOf(ValidationError)
			}
			expect(open).not.toHaveBeenCalled()
		})
		it("should stop an oversized or empty stream and leave no file", async () => {
			const before = (await storedFiles()).length

			await expect(upload("a.txt", source(new Uint8Array(MAX_UPLOAD_SIZE + 1)))).rejects.toThrow("errors.file.tooLarge")
			await expect(upload("a.txt", source(""))).rejects.toThrow("errors.file.empty")
			expect((await storedFiles()).length).toBe(before)
		})
		it("should leave no file when the upload is interrupted", async () => {
			const before = (await storedFiles()).length
			let sent = false
			const open = () => new ReadableStream<Uint8Array>({
				pull(controller) {
					if (sent) return controller.error(new Error("koneksi terputus"))
					sent = true
					controller.enqueue(new Uint8Array(1024))
				}
			})

			await expect(upload("a.txt", { open })).rejects.toThrow("koneksi terputus")
			expect((await storedFiles()).length).toBe(before)
		})
	})

	describe("uploadMany", () => {
		async function* parts(...names: string[]) {
			for (const filename of names) yield { filename, ...source(filename) }
		}
		const recorded = () => db.$count(fileManagers)

		it("should save every file", async () => {
			const files = await fileService.uploadMany(1, parts("a.txt", "b.csv"))

			expect(files.map(file => file.extension)).toEqual(["txt", "csv"])
			expect(await readFile(join(uploadPath, files[1]!.path), "utf8")).toBe("b.csv")
		})
		it("should keep nothing when one file is refused", async () => {
			const before = { files: (await storedFiles()).length, records: await recorded() }

			await expect(fileService.uploadMany(1, parts("a.txt", "virus.exe"))).rejects.toThrow("errors.file.unsupported")
			expect({ files: (await storedFiles()).length, records: await recorded() }).toEqual(before)
		})
		it("should refuse an empty or too long list", async () => {
			const before = await recorded()
			const names = Array.from({ length: MAX_UPLOAD_FILES + 1 }, (_, index) => `${index}.txt`)

			await expect(fileService.uploadMany(1, parts())).rejects.toThrow("errors.file.none")
			await expect(fileService.uploadMany(1, parts(...names))).rejects.toThrow("errors.file.tooMany")
			expect(await recorded()).toBe(before)
		})
	})
})
