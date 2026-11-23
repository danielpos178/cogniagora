
import { describe, it, expect, vi, beforeEach } from "vitest"

const mocks = vi.hoisted(() => ({
  exchangeCodeForSession: vi.fn(),
  verifyOtp: vi.fn(),
}))

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: {
      exchangeCodeForSession: mocks.exchangeCodeForSession,
      verifyOtp: mocks.verifyOtp,
    },
  }),
}))

import { GET } from "@/app/auth/callback/route"

function callbackRequest(query: string): Request {
  return new Request(`http://localhost:3000/auth/callback?${query}`)
}

async function expectRedirectTo(promise: Promise<unknown>, pathname: string) {
  try {
    await promise
    expect.unreachable("expected redirect to be thrown")
  } catch (error) {
    const digest = (error as { digest?: string }).digest ?? ""
    expect(digest).toContain("NEXT_REDIRECT")
    expect(digest).toContain(pathname)
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.exchangeCodeForSession.mockResolvedValue({ error: null })
  mocks.verifyOtp.mockResolvedValue({ error: null })
})

describe("GET /auth/callback", () => {
  it("PKCE flow: exchanges the code and redirects to the validated next path", async () => {
    await expectRedirectTo(
      GET(callbackRequest("code=abc123&next=/auth/reset-password")),
      "/auth/reset-password",
    )
    expect(mocks.exchangeCodeForSession).toHaveBeenCalledWith("abc123")
  })

  it("PKCE flow: defaults to /quiz when next is missing", async () => {
    await expectRedirectTo(GET(callbackRequest("code=abc123")), "/quiz")
  })

  it("PKCE flow: rejects absolute and protocol-relative next values (no open redirect)", async () => {
    await expectRedirectTo(
      GET(callbackRequest(`code=abc123&next=${encodeURIComponent("https://evil.com/phish")}`)),
      "/quiz",
    )
    await expectRedirectTo(
      GET(callbackRequest(`code=abc123&next=${encodeURIComponent("//evil.com/phish")}`)),
      "/quiz",
    )
  })

  it("PKCE flow: exchange failure redirects to /login with the error", async () => {
    mocks.exchangeCodeForSession.mockResolvedValue({
      error: { message: "code expired" },
    })
    await expectRedirectTo(GET(callbackRequest("code=bad")), "/login?error=code%20expired")
  })

  it("token_hash recovery flow lands on the new-password form, not /quiz", async () => {
    await expectRedirectTo(
      GET(callbackRequest("token_hash=tok&type=recovery")),
      "/auth/reset-password",
    )
    expect(mocks.verifyOtp).toHaveBeenCalledWith({ token_hash: "tok", type: "recovery" })
  })

  it("token_hash signup flow keeps the /quiz default and honors a safe next", async () => {
    await expectRedirectTo(GET(callbackRequest("token_hash=tok&type=signup")), "/quiz")
    await expectRedirectTo(
      GET(callbackRequest("token_hash=tok&type=signup&next=/dashboard")),
      "/dashboard",
    )
  })

  it("missing code and token_hash redirects to /login?error=invalid_callback", async () => {
    await expectRedirectTo(GET(callbackRequest("")), "/login?error=invalid_callback")
  })

  it("verifyOtp failure redirects to /login with the error message", async () => {
    mocks.verifyOtp.mockResolvedValue({ error: { message: "token expired" } })
    await expectRedirectTo(
      GET(callbackRequest("token_hash=tok&type=recovery")),
      "/login?error=token%20expired",
    )
  })
})
