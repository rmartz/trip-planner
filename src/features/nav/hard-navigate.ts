/**
 * Full-page navigation. Sign-out uses it so the next user starts with a fresh
 * React Query cache and Redux store instead of the previous user's state.
 */
export function hardNavigate(path: string): void {
  window.location.assign(path);
}
