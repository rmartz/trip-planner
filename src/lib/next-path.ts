/**
 * Where to go after signing in: the sign-in page's `next` parameter when it is a
 * same-origin path, else the home page. Browsers read a backslash as a slash and
 * drop tabs and newlines, so `/\host` and a `/`, tab, `/host` are as much off-site
 * URLs as `//host`.
 */
export function getNextPath(searchParams: URLSearchParams): string {
  const next = searchParams.get("next") ?? "";
  return /^\/(?![/\\])[^\t\n\r]*$/.test(next) ? next : "/";
}
