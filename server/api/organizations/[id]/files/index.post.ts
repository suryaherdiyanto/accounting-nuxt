import fileService from '~~/server/services/file.service'
import { requireOrganizationId } from '~~/server/utils/organization'
import { toFileResponse } from '~~/server/utils/responses/file'
import { toHttpError } from '~~/server/utils/errors'
import { readMultipart } from '~~/server/utils/multipart'

const invalidForm = () => createError({ statusCode: 400, message: 'Form multipart tidak valid' })

// `multipart/form-data` with one or more files, under any field name.
// Answers with the list of files, and keeps none of them when one is refused
export default defineEventHandler(async (event) => {
	const organizationId = await requireOrganizationId(event)
	const { req } = event.node

	if (!getRequestHeader(event, 'content-type')?.toLowerCase().startsWith('multipart/form-data')) {
		throw createError({ statusCode: 415, message: 'Unggahan harus berupa multipart/form-data' })
	}

	let form: ReturnType<typeof readMultipart>
	try {
		form = readMultipart(req)
	} catch {
		// e.g. no boundary
		throw invalidForm()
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
			throw createError({ statusCode: 400, message: 'Unggahan dibatalkan' })
		}
		if (form.error) throw invalidForm()
		throw toHttpError(error)
	} finally {
		form.close()
	}
})
