import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

vi.mock("@/services/auth");
vi.mock("./hard-navigate");

import { deleteSession, signOut } from "@/services/auth";
import { hardNavigate } from "./hard-navigate";
import { useSignOut } from "./use-sign-out";

interface QueryWrapperProps {
  children: React.ReactNode;
}

function wrapper({ children }: QueryWrapperProps) {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("useSignOut", () => {
  it("deletes the server session before signing out of Firebase", async () => {
    const calls: string[] = [];
    vi.mocked(deleteSession).mockImplementation(() => {
      calls.push("deleteSession");
      return Promise.resolve();
    });
    vi.mocked(signOut).mockImplementation(() => {
      calls.push("signOut");
      return Promise.resolve();
    });

    const { result } = renderHook(() => useSignOut(), { wrapper });
    result.current.mutate();

    await waitFor(() => {
      expect(calls).toEqual(["deleteSession", "signOut"]);
    });
  });

  it("redirects to /sign-in after signing out", async () => {
    vi.mocked(deleteSession).mockResolvedValue(undefined);
    vi.mocked(signOut).mockResolvedValue(undefined);

    const { result } = renderHook(() => useSignOut(), { wrapper });
    result.current.mutate();

    await waitFor(() => {
      expect(hardNavigate).toHaveBeenCalledWith("/sign-in");
    });
  });

  it("reports an error when the session can't be deleted", async () => {
    vi.mocked(deleteSession).mockRejectedValue(new Error("network"));

    const { result } = renderHook(() => useSignOut(), { wrapper });
    result.current.mutate();

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
  });

  it("does not redirect when sign-out fails", async () => {
    vi.mocked(deleteSession).mockRejectedValue(new Error("network"));

    const { result } = renderHook(() => useSignOut(), { wrapper });
    result.current.mutate();

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(hardNavigate).not.toHaveBeenCalled();
  });
});
