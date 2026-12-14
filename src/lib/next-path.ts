/**
 * Where to go after signing in: the sign-in page's `next` parameter when it is a
 * same-origin path, else the home page. Browsers read a backslash as a slash, so
 * `/\host` is as much an off-site URL as `//host`.
 */
export function getNextPath(searchParams: URLSearchParams): string {
  const next = searchParams.get("next") ?? "";
  return /^\/(?![/\\])/.test(next) ? next : "/";
}
