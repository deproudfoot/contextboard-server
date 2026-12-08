import path from "path";

const RESERVED_WINDOWS_NAMES =
  /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i;

export function sqliteFilePath(databaseUrl, pathApi = path) {
  if (typeof databaseUrl !== "string" || !databaseUrl.startsWith("file:")) return null;
  let spec = databaseUrl.slice("file:".length).replace(/\\/g, "/");
  if (spec.startsWith("//")) {
    spec = spec.replace(/^\/\/(?:localhost)?\/?/, "/");
  }
  if (/^\/[A-Za-z]:\//.test(spec)) spec = spec.slice(1);
  try {
    spec = decodeURI(spec);
  } catch {
    return null;
  }
  if (!spec) return null;
  return pathApi.resolve(spec);
}

export function safeUploadPath(uploadDir, key, pathApi = path) {
  if (typeof key !== "string" || !key || key.length > 240) return null;
  const parts = key.split(/[/\\]/);
  if (!parts.length) return null;
  for (const part of parts) {
    if (!part || part === "." || part === "..") return null;
    if (part.includes(":") || part.includes("\0")) return null;
    if (RESERVED_WINDOWS_NAMES.test(part)) return null;
  }
  const resolved = pathApi.resolve(uploadDir, ...parts);
  const root = pathApi.resolve(uploadDir);
  const prefix = root.endsWith(pathApi.sep) ? root : root + pathApi.sep;
  if (resolved !== root && !resolved.startsWith(prefix)) return null;
  return resolved;
}
