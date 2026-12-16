/** The uid the server session belongs to, or undefined with no valid session. */
export async function getSessionUid(): Promise<string | undefined> {
  const response = await fetch("/api/auth/session");
  if (!response.ok) throw new Error("Failed to read session");
  const { uid } = (await response.json()) as { uid?: string };
  return uid;
}
