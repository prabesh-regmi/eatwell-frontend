import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { RequireAuth } from "@/components/require-auth";
import { useAuthStore } from "@/stores/auth-store";

const replace = vi.fn();

vi.mock("nextjs-toploader/app", () => ({
  useRouter: () => ({ replace, push: vi.fn(), prefetch: vi.fn() }),
}));

vi.mock("@/components/layout/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="app-shell">{children}</div>
  ),
}));

vi.mock("@/lib/api/client", () => ({
  apiFetch: vi.fn(),
}));

import { apiFetch } from "@/lib/api/client";

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

const completeUser = {
  id: "u1",
  email: "user@example.com",
  role: "USER" as const,
  first_name: "Pat",
  last_name: "User",
  phone: "555",
  delivery_address: "Addr",
  photo_url: null,
  profile_completed: true,
  sponsor_client_id: null,
  permissions: [],
  times_visited: 0,
};

describe("RequireAuth", () => {
  beforeEach(() => {
    replace.mockReset();
    vi.mocked(apiFetch).mockReset();
    useAuthStore.setState({ accessToken: null, status: "bootstrapping" });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("redirects to login when anonymous", async () => {
    useAuthStore.setState({ accessToken: null, status: "anonymous" });
    renderWithQuery(
      <RequireAuth>
        <div>Secret</div>
      </RequireAuth>,
    );
    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/login");
    });
    expect(screen.queryByText("Secret")).not.toBeInTheDocument();
  });

  it("shows shell children when authenticated with completed profile", async () => {
    useAuthStore.getState().setSession("token");
    vi.mocked(apiFetch).mockResolvedValueOnce(completeUser);
    renderWithQuery(
      <RequireAuth>
        <div>Secret</div>
      </RequireAuth>,
    );
    expect(await screen.findByTestId("app-shell")).toBeInTheDocument();
    expect(screen.getByText("Secret")).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalledWith("/login");
  });

  it("redirects incomplete profile to complete-profile", async () => {
    useAuthStore.getState().setSession("token");
    vi.mocked(apiFetch).mockResolvedValueOnce({
      ...completeUser,
      profile_completed: false,
    });
    renderWithQuery(
      <RequireAuth>
        <div>Secret</div>
      </RequireAuth>,
    );
    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/complete-profile");
    });
  });

  it("clears session and redirects to login when /auth/me fails", async () => {
    useAuthStore.getState().setSession("token");
    vi.mocked(apiFetch).mockRejectedValueOnce(new Error("boom"));
    renderWithQuery(
      <RequireAuth>
        <div>Secret</div>
      </RequireAuth>,
    );
    await waitFor(() => {
      expect(replace).toHaveBeenCalledWith("/login");
    });
    expect(useAuthStore.getState().status).toBe("anonymous");
    expect(screen.queryByText("Secret")).not.toBeInTheDocument();
  });
});
