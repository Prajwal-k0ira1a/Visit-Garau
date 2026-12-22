export type FieldErrors = Record<string, string[] | undefined>;

export class AppError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
    public readonly fields?: FieldErrors,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const badRequest = (message = "Bad request", code = "bad_request", fields?: FieldErrors) =>
  new AppError(code, message, 400, fields);
export const unauthorized = (message = "Authentication required", code = "unauthorized") =>
  new AppError(code, message, 401);
export const forbidden = (message = "You do not have permission to do this", code = "forbidden") =>
  new AppError(code, message, 403);
export const notFound = (message = "Not found", code = "not_found") => new AppError(code, message, 404);
export const conflict = (message = "Conflict", code = "conflict") => new AppError(code, message, 409);
export const tooManyRequests = (message = "Too many requests, try again later", code = "rate_limited") =>
  new AppError(code, message, 429);
