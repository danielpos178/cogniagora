
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"
import { NextRequest } from "next/server"

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  profileSingle: vi.fn(),
}))

vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({
    auth: { getUser: mocks.getUser },
    from: () => ({
      select: () => ({
        eq: () => ({ single: mocks.profileSingle }),
      }),
    }),
  }),
}))

process.env.NEXT_PUBLIC_SUPABASE_URL = "http://localhost:54321"
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-key"

import { updateSession } from "@/lib/supabase/proxy"
import { proxy } from "@/proxy"

const CONFIRMED_USER = {
  id: "user-1",
  email_confirmed_at: "2026-01-01T00:00:00.000Z",
}
const UNCONFIRMED_USER = { id: "user-1", email_confirmed_at: null }

function request(path: string): NextRequest {
  return new NextRequest(`http://localhost:3000${path}`)
}

function expectRedirect(response: Response, pathname: string) {
  expect(response.status).toBe(307)
  expect(response.headers.get("location")).toContain(pathname)
}

function expectPassThrough(response: Response) {
  expect(response.status).toBe(200)
}

describe("updateSession (proxy/middleware)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.profileSingle.mockResolvedValue({
      data: { learning_style: "visual" },
      error: null,
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("redirects unauthenticated users from protected pages to /login", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null })
    const res = await updateSession(request("/dashboard"))
    expectRedirect(res, "/login")
  })

  it("lets unauthenticated users pass on public paths", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null })
    for (const path of ["/", "/login", "/register", "/documentatie", "/termeni"]) {
      expectPassThrough(await updateSession(request(path)))
    }
  })

  it("does not redirect unauthenticated API requests (routes return 401 JSON)", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null })
    expectPassThrough(await updateSession(request("/api/groups")))
  })

  it("lets unauthenticated users reach the forgot/reset password pages", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null })
    expectPassThrough(await updateSession(request("/auth/forgot-password")))
    expectPassThrough(await updateSession(request("/auth/reset-password")))
  })

  it("lets a recovery session reach reset-password without the quiz redirect", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: CONFIRMED_USER }, error: null })
    mocks.profileSingle.mockResolvedValue({
      data: { learning_style: null },
      error: null,
    })
    expectPassThrough(await updateSession(request("/auth/reset-password")))
  })

  it("lets the auth callback through without a session", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null })
    expectPassThrough(await updateSession(request("/auth/callback?code=abc")))
  })

  it("redirects signed-in users away from /login and /register to /dashboard", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: CONFIRMED_USER }, error: null })
    expectRedirect(await updateSession(request("/login")), "/dashboard")
    expectRedirect(await updateSession(request("/register")), "/dashboard")
  })

  it("passes signed-in users with a completed quiz through", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: CONFIRMED_USER }, error: null })
    expectPassThrough(await updateSession(request("/dashboard")))
  })

  it("redirects confirmed users without a learning style to /quiz", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: CONFIRMED_USER }, error: null })
    mocks.profileSingle.mockResolvedValue({
      data: { learning_style: null },
      error: null,
    })
    expectRedirect(await updateSession(request("/dashboard")), "/quiz")
  })

  it("redirects to /quiz when the profile lookup errors", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: CONFIRMED_USER }, error: null })
    mocks.profileSingle.mockResolvedValue({
      data: null,
      error: { code: "PGRST116", message: "no rows" },
    })
    expectRedirect(await updateSession(request("/grupuri")), "/quiz")
  })

  it("skips the quiz check for unconfirmed users and for /quiz itself", async () => {
    mocks.profileSingle.mockResolvedValue({
      data: { learning_style: null },
      error: null,
    })

    mocks.getUser.mockResolvedValue({ data: { user: UNCONFIRMED_USER }, error: null })
    expectPassThrough(await updateSession(request("/dashboard")))

    mocks.getUser.mockResolvedValue({ data: { user: CONFIRMED_USER }, error: null })
    expectPassThrough(await updateSession(request("/quiz")))
  })

  it("passes API requests through for signed-in users without a quiz check", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: CONFIRMED_USER }, error: null })
    mocks.profileSingle.mockResolvedValue({
      data: { learning_style: null },
      error: null,
    })
    expectPassThrough(await updateSession(request("/api/groups")))
    expect(mocks.profileSingle).not.toHaveBeenCalled()
  })

  it("passes through when getUser throws instead of breaking every request", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    mocks.getUser.mockRejectedValue(new Error("network down"))
    expectPassThrough(await updateSession(request("/dashboard")))
  })

  it("the root proxy export delegates to the same logic", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null })
    expectRedirect(await proxy(request("/progres")), "/login")
  })
})
