const PLACEHOLDER_ORIGIN = "http://placeholder.invalid";

/**
 * Where to go after signing in: the sign-in page's `next` parameter when it is a
 * same-origin path, else the home page.
 *
 * Parses `next` rather than inspecting the raw string, because the URL parser
 * turns backslashes into slashes, drops tabs and newlines, and resolves dot
 * segments, so several spellings end up as the off-site URL `//host`.
 */
export function getNextPath(searchParams: URLSearchParams): string {
  const next = searchParams.get("next") ?? "";
  if (!next.startsWith("/") || !URL.canParse(next, PLACEHOLDER_ORIGIN)) {
    return "/";
  }
  const { hash, origin, pathname, search } = new URL(next, PLACEHOLDER_ORIGIN);
  return origin === PLACEHOLDER_ORIGIN && !pathname.startsWith("//")
    ? `${pathname}${search}${hash}`
    : "/";
}
