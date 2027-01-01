import type { H3Event } from 'h3'
import { decodeId } from './hashid'

// Body of the product form with the id of its image decoded
export const readProductBody = async (event: H3Event) => {
	const body = await readBody(event)

	return {
		...body,
		// No file has id 0, so the service rejects an invalid one instead of saving without image
		file_id: body?.file_id ? decodeId(body.file_id) ?? 0 : null,
	}
}
