import { on } from 'node:events'
import type { IncomingMessage } from 'node:http'
import { pipeline, Readable } from 'node:stream'
import busboy from 'busboy'
import { MAX_UPLOAD_FILES } from '../../shared/upload'

// The request body as a stream that can be given up on: piping `req` itself would destroy it,
// and its socket, before the response is sent
const toReadable = (req: IncomingMessage) => {
	// Leaving a `for await` early only ever calls the iterator's `return`, which keeps the request open
	async function* chunks() {
		for await (const chunk of req.iterator({ destroyOnReturn: false })) yield chunk
	}

	return Readable.from(chunks(), { objectMode: false })
}

// The files of a `multipart/form-data` request, one at a time and without buffering them.
// Throws when the content type can't be parsed
export const readMultipart = (req: IncomingMessage) => {
	const parser = busboy({
		headers: req.headers,
		// Otherwise non-ASCII file names arrive garbled
		defParamCharset: 'utf8',
		// One file more than allowed, so the service can refuse it instead of it being silently dropped.
		// Other fields aren't used
		limits: { files: MAX_UPLOAD_FILES + 1, fields: 20, fieldSize: 1024 },
	})

	let error: Error | undefined
	parser.on('error', (cause: Error) => error = cause)
	// A file still waiting for its turn when the request fails must not crash the process
	parser.on('file', (_field, stream) => stream.on('error', () => {}))

	const events = on(parser, 'file', { close: ['close'] })
	const source = toReadable(req)
	pipeline(source, parser, () => {})

	async function* files() {
		for await (const [, stream, { filename }] of events) {
			// A file input left empty in an HTML form
			if (!filename) {
				stream.resume()
				continue
			}

			// Browsers send a quote in a file name as %22
			yield { filename: (filename as string).replaceAll('%22', '"'), open: () => Readable.toWeb(stream) as ReadableStream<Uint8Array> }
		}
	}

	return {
		files: files(),
		// Set when the body itself is broken
		get error() { return error },
		close: () => { source.destroy() },
	}
}
