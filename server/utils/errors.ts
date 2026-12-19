// Errors thrown by services, API handlers map them to HTTP responses (see `toHttpError`)
export class NotFoundError extends Error {
	constructor(message = "Data tidak ditemukan") {
		super(message)
		this.name = "NotFoundError"
	}
}

export class ValidationError extends Error {
	// field name -> message, so the form can show the error under the input
	errors: Record<string, string>

	constructor(errors: Record<string, string>) {
		super(Object.values(errors)[0] || "Data tidak valid")
		this.name = "ValidationError"
		this.errors = errors
	}
}

export const toHttpError = (error: unknown) => {
	if (error instanceof NotFoundError) {
		return createError({ statusCode: 404, message: error.message })
	}
	if (error instanceof ValidationError) {
		return createError({ statusCode: 422, message: error.message, data: { errors: error.errors } })
	}
	return error
}
