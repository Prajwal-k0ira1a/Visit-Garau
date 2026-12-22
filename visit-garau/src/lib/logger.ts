type Level = "debug" | "info" | "warn" | "error";
type Fields = Record<string, unknown>;

/**
 * Small JSON logger: one line per entry with level, msg, time and requestId.
 * Never pass passwords, tokens, token hashes or database URLs in `fields`.
 */
function write(level: Level, msg: string, fields: Fields = {}) {
  if (process.env.NODE_ENV === "test" && level !== "error" && !process.env.LOG_IN_TESTS) return;
  const line = JSON.stringify({ level, msg, time: new Date().toISOString(), ...fields });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export const logger = {
  debug: (msg: string, fields?: Fields) => write("debug", msg, fields),
  info: (msg: string, fields?: Fields) => write("info", msg, fields),
  warn: (msg: string, fields?: Fields) => write("warn", msg, fields),
  error: (msg: string, fields?: Fields) => write("error", msg, fields),
};
