// Pages that sign a visitor in. Their flows create the session themselves.
const AUTH_PAGES = ["/sign-in", "/sign-up", "/forgot-password"];

/** Whether a path is one of the pages that sign a visitor in. */
export function isAuthPage(pathname: string): boolean {
  return AUTH_PAGES.some((page) => pathname.startsWith(page));
}
