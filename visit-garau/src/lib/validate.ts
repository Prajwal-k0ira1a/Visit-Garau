import { z } from "zod";
import { badRequest } from "./errors";

/**
 * Reads the JSON body and validates it with a zod schema.
 * Returns typed data, or throws 400 "validation_error" with field errors.
 * With allowEmpty, an empty body is treated as {}.
 */
export async function parseBody<T extends z.ZodType>(
  request: Request,
  schema: T,
  options: { allowEmpty?: boolean } = {},
): Promise<z.infer<T>> {
  let raw: unknown;
  const text = await request.text();
  if (text.trim() === "") {
    if (!options.allowEmpty) throw badRequest("Request body is required", "invalid_json");
    raw = {};
  } else {
    try {
      raw = JSON.parse(text);
    } catch {
      throw badRequest("Request body must be valid JSON", "invalid_json");
    }
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    const flat = z.flattenError(result.error);
    const fields: Record<string, string[]> = { ...flat.fieldErrors } as Record<string, string[]>;
    if (flat.formErrors.length) fields._ = flat.formErrors;
    throw badRequest("Invalid request body", "validation_error", fields);
  }
  return result.data;
}
