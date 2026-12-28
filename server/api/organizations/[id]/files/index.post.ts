import type { H3Event } from 'h3'
import fileService from '~~/server/services/file.service'
import { requireOrganizationId } from '~~/server/utils/organization'
import { toFileResponse } from '~~/server/utils/responses/file'
import { httpError, toHttpError } from '~~/server/utils/errors'
import { readMultipart } from '~~/server/utils/multipart'

const invalidForm = (event: H3Event) => httpError(event, 400, 'errors.file.invalidForm')

// `multipart/form-data` with one or more files, under any field name.
// Answers with the list of files, and keeps none of them when one is refused
export default defineEventHandler(async (event) => {
	const organizationId = await requireOrganizationId(event)
	const { req } = event.node

	if (!getRequestHeader(event, 'content-type')?.toLowerCase().startsWith('multipart/form-data')) {
		throw httpError(event, 415, 'errors.file.notMultipart')
	}

	let form: ReturnType<typeof readMultipart>
	try {
		form = readMultipart(req)
	} catch {
		// e.g. no boundary
		throw invalidForm(event)
	}

	try {
		const files = await fileService.uploadMany(organizationId, form.files)

		setResponseStatus(event, 201)
		return files.map(toFileResponse)
	} catch (error) {
		// Discards what was not read, so the client can receive the answer
		req.resume()

		// The client cancelled or lost the connection, not a server fault
		if (req.aborted || (error as NodeJS.ErrnoException).code === 'ECONNRESET') {
			throw httpError(event, 400, 'errors.file.cancelled')
		}
		if (form.error) throw invalidForm(event)
		throw toHttpError(event, error)
	} finally {
		form.close()
	}
})
