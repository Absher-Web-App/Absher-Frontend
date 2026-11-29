import { ApiError } from './apiError.ts'

export function isConflict(error: unknown): boolean {
  return error instanceof ApiError
    ? error.details.kind === 'http' && error.details.status === 409
    : typeof error === 'object' && error !== null && 'status' in error && error.status === 409
}
