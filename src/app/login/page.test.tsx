import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import LoginPage from "@/app/login/page";
import { useAuthStore } from "@/stores/auth-store";

const push = vi.fn();
const replace = vi.fn();

vi.mock("nextjs-toploader/app", () => ({
  useRouter: () => ({ push, replace, prefetch: vi.fn() }),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push, replace, prefetch: vi.fn() }),
  usePathname: () => "/login",
}));

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...rest
  }: {
    children: React.ReactNode;
    href: string;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("next/image", () => ({
  default: (props: { alt?: string }) => {
    // eslint-disable-next-line @next/next/no-img-element
    return <img alt={props.alt ?? ""} />;
  },
}));

vi.mock("@/lib/api/client", () => ({
  ApiError: class ApiError extends Error {
    status: number;
    body: unknown;
    constructor(status: number, body: unknown) {
      super(
        typeof body === "object" && body && "detail" in body
          ? String((body as { detail: unknown }).detail)
          : `Request failed (${status})`,
      );
      this.status = status;
      this.body = body;
    }
  },
  apiFetch: vi.fn(),
}));

import { apiFetch } from "@/lib/api/client";

describe("LoginPage", () => {
  beforeEach(() => {
    push.mockReset();
    replace.mockReset();
    vi.mocked(apiFetch).mockReset();
    useAuthStore.setState({ accessToken: null, status: "anonymous" });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("shows validation errors when submitting empty form", async () => {
    const user = userEvent.setup();
    render(<LoginPage />);
    expect(await screen.findByRole("button", { name: /sign in/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /sign in/i }));
    expect(await screen.findByText(/valid email/i)).toBeInTheDocument();
    expect(screen.getByText(/at least 8 characters/i)).toBeInTheDocument();
    expect(apiFetch).not.toHaveBeenCalled();
  });

  it("submits credentials and stores session on success", async () => {
    const user = userEvent.setup();
    vi.mocked(apiFetch).mockResolvedValueOnce({
      access_token: "access-xyz",
      token_type: "bearer",
      expires_in: 900,
    });
    render(<LoginPage />);
    await user.type(screen.getByPlaceholderText("you@company.com"), "admin@example.com");
    await user.type(screen.getByPlaceholderText(/your password/i), "Password123!");
    await user.click(screen.getByRole("button", { name: /sign in/i }));
    await waitFor(() => {
      expect(apiFetch).toHaveBeenCalled();
    });
    expect(useAuthStore.getState().accessToken).toBe("access-xyz");
    expect(push).toHaveBeenCalledWith("/");
  });

  it("shows server error when login fails", async () => {
    const user = userEvent.setup();
    const { ApiError } = await import("@/lib/api/client");
    vi.mocked(apiFetch).mockRejectedValueOnce(new ApiError(401, { detail: "Invalid credentials" }));
    render(<LoginPage />);
    await user.type(screen.getByPlaceholderText("you@company.com"), "admin@example.com");
    await user.type(screen.getByPlaceholderText(/your password/i), "Password123!");
    await user.click(screen.getByRole("button", { name: /sign in/i }));
    expect(await screen.findByText(/invalid credentials/i)).toBeInTheDocument();
  });
});
