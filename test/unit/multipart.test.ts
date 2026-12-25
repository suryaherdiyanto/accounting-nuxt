import type { IncomingMessage } from 'node:http'
import { Readable } from 'node:stream'
import { describe, expect, it } from 'vitest'
import { readMultipart } from '../../server/utils/multipart'

// A request as the browser would send it, cut into small chunks
async function request(form: FormData, { truncate = 0 } = {}) {
	const encoded = new Response(form)
	const body = new Uint8Array(await encoded.arrayBuffer())
	const chunks = []
	for (let start = 0; start < body.length - truncate; start += 16) {
		chunks.push(body.subarray(start, Math.min(start + 16, body.length - truncate)))
	}

	return Object.assign(Readable.from(chunks, { objectMode: false }), {
		headers: { 'content-type': encoded.headers.get('content-type')! },
	}) as unknown as IncomingMessage
}

async function readAll(req: IncomingMessage) {
	const form = readMultipart(req)
	const files: [string, string][] = []
	try {
		for await (const file of form.files) files.push([file.filename, await new Response(file.open()).text()])
		return { files, error: form.error }
	} catch {
		return { files, error: form.error }
	} finally {
		form.close()
	}
}

describe('readMultipart', () => {
	it('yields each file with its name and content, skipping fields and empty inputs', async () => {
		const form = new FormData()
		form.append('note', 'bukan berkas')
		form.append('file', new File(['satu'], 'nota pembelian é.txt'))
		form.append('kosong', new File([], ''))
		form.append('other', new File(['dua'.repeat(100)], '../../b.csv'))

		const result = await readAll(await request(form))

		expect(result.error).toBeUndefined()
		expect(result.files).toEqual([['nota pembelian é.txt', 'satu'], ['b.csv', 'dua'.repeat(100)]])
	})

	it('restores a quote the browser escaped in a file name', async () => {
		const form = new FormData()
		form.append('file', new File(['x'], 'nota "asli".txt'))

		const result = await readAll(await request(form))

		expect(result.files).toEqual([['nota "asli".txt', 'x']])
	})

	it('reports a body that was cut off', async () => {
		const form = new FormData()
		form.append('file', new File(['x'.repeat(100)], 'a.txt'))

		const result = await readAll(await request(form, { truncate: 60 }))

		expect(result.error?.message).toBe('Unexpected end of form')
	})

	it('throws on a content type it cannot parse', () => {
		const req = { headers: { 'content-type': 'multipart/form-data' } } as IncomingMessage

		expect(() => readMultipart(req)).toThrow()
	})
})
