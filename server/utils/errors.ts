import type { H3Event } from 'h3'
import type { ZodError } from 'zod'
import { getLocale, messageKey, translate, type Message } from './i18n'

// Errors thrown by services, API handlers map them to HTTP responses (see `toHttpError`).
// Their messages are keys of the locale files, translated once the language of the request is known
export class NotFoundError extends Error {
	constructor(message = "errors.notFound") {
		super(message)
		this.name = "NotFoundError"
	}
}

export class ValidationError extends Error {
	// field name -> message, so the form can show the error under the input
	errors: Record<string, Message>

	constructor(errors: Record<string, Message>) {
		super(messageKey(Object.values(errors)[0] ?? "errors.invalid"))
		this.name = "ValidationError"
		this.errors = errors
	}

	static fromZod(error: ZodError) {
		const errors: Record<string, Message> = {}
		for (const issue of error.issues) {
			const field = String(issue.path[0] ?? "form")
			// keep the first message per field
			errors[field] ??= issue.code === "too_big" ? { key: issue.message, params: { max: Number(issue.maximum) } } : issue.message
		}
		return new ValidationError(errors)
	}
}

// An error response in the language of the request
export const httpError = (event: H3Event, statusCode: number, message: Message, data?: unknown) =>
	createError({ statusCode, message: translate(getLocale(event), message), data })

export const toHttpError = (event: H3Event, error: unknown) => {
	if (error instanceof NotFoundError) {
		return httpError(event, 404, error.message)
	}
	if (error instanceof ValidationError) {
		const locale = getLocale(event)
		const errors = Object.fromEntries(Object.entries(error.errors).map(([field, message]) => [field, translate(locale, message)]))

		return httpError(event, 422, Object.values(error.errors)[0] ?? "errors.invalid", { errors })
	}
	return error
}
