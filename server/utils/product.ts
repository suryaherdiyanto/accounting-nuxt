import type { H3Event } from 'h3'
import { decodeId } from './hashid'

// Body of the product form with the ids of its image and categories decoded
export const readProductBody = async (event: H3Event) => {
	const body = await readBody(event)

	return {
		...body,
		// No file has id 0, so the service rejects an invalid one instead of saving without image
		file_id: body?.file_id ? decodeId(body.file_id) ?? 0 : null,
		// Same for the categories, anything else than a list is rejected by the service
		category_ids: Array.isArray(body?.category_ids) ? body.category_ids.map((id: unknown) => decodeId(id) ?? 0) : body?.category_ids,
	}
}
