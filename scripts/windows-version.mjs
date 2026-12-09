export function isSupportedWindowsRelease(release) {
  const parts = String(release || "").split(".").map((part) => Number(part) || 0);
  const major = parts[0] || 0;
  const build = parts[2] || 0;
  return major > 10 || (major === 10 && build >= 10240);
}
