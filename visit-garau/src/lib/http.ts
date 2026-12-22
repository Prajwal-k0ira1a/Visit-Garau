import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { AppError } from "./errors";
import { logger } from "./logger";

export type RouteContext<P extends Record<string, string> = Record<string, string>> = {
  params: Promise<P>;
};

export type HandlerContext<P extends Record<string, string>> = RouteContext<P> & { requestId: string };

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ data }, init);
}

export function errorResponse(error: AppError) {
  const body: { error: { code: string; message: string; fields?: AppError["fields"] } } = {
    error: { code: error.code, message: error.message },
  };
  if (error.fields) body.error.fields = error.fields;
  return NextResponse.json(body, { status: error.status });
}

function requestIdFrom(request: Request) {
  const given = request.headers.get("x-request-id");
  return given && /^[\w-]{1,64}$/.test(given) ? given : randomUUID();
}

/**
 * Wraps every route handler: catches errors, returns the JSON error shape,
 * logs with a requestId and never sends stack traces to the client.
 */
export function withHandler<P extends Record<string, string> = Record<string, string>>(
  fn: (request: NextRequest, ctx: HandlerContext<P>) => Promise<Response>,
) {
  return async (request: NextRequest, ctx: RouteContext<P>): Promise<Response> => {
    const requestId = requestIdFrom(request);
    let response: Response;
    try {
      response = await fn(request, { ...ctx, requestId });
    } catch (error) {
      if (error instanceof AppError) {
        if (error.status >= 500) logger.error(error.message, { requestId, code: error.code });
        response = errorResponse(error);
      } else {
        logger.error("unhandled_error", {
          requestId,
          method: request.method,
          path: new URL(request.url).pathname,
          error: error instanceof Error ? error.name : "unknown",
        });
        response = errorResponse(new AppError("internal_error", "Something went wrong", 500));
      }
    }
    response.headers.set("x-request-id", requestId);
    return response;
  };
}
