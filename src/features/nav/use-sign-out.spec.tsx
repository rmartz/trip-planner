import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

vi.mock("next/navigation");
vi.mock("@/services/auth");

import { useRouter } from "next/navigation";
import { deleteSession, signOut } from "@/services/auth";
import { useSignOut } from "./use-sign-out";

const mockReplace = vi.fn();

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

beforeEach(() => {
  vi.mocked(useRouter).mockReturnValue({
    replace: mockReplace,
  } as unknown as ReturnType<typeof useRouter>);
});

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
      expect(mockReplace).toHaveBeenCalledWith("/sign-in");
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
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
