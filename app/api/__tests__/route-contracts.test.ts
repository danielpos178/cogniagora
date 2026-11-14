
import { describe, it, expect, vi, beforeEach } from "vitest"

interface MockClientState {
  client: unknown
}
const mocks = vi.hoisted((): MockClientState => ({
  client: null,
}))

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => mocks.client,
  createAdminClient: () => mocks.client,
}))

import { POST as joinPublic } from "@/app/api/groups/join-public/route"
import { POST as joinByCode } from "@/app/api/groups/join/route"
import { POST as createLiveSession } from "@/app/api/live-sessions/route"
import { POST as createLesson } from "@/app/api/admin/lessons/route"

let userSeq = 0
function freshUser() {
  userSeq += 1
  return { id: `10000000-0000-4000-8000-${String(userSeq).padStart(12, "0")}` }
}
const GROUP_ID = "22222222-2222-2222-2222-222222222222"
const OTHER_UUID = "33333333-3333-3333-3333-333333333333"

interface Captured {
  inserted: Record<string, unknown> | undefined
  rpcCalls: Array<{ fn: string; args: Record<string, unknown> }>
}

function makeClient(opts: {
  user?: { id: string } | null
  profileRole?: string | null
  membership?: { role: string } | null
  rpc?: (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>
}) {
  const captured: Captured = { inserted: undefined, rpcCalls: [] }

  const chain = (terminal: { single?: unknown; maybeSingle?: unknown }) => {

    const c: any = {}
    c.select = () => c
    c.eq = () => c
    c.insert = (obj: Record<string, unknown>) => {
      captured.inserted = obj
      return {
        select: async () => ({ data: [{ id: "lesson-1", ...obj }], error: null }),
      }
    }
    c.single = async () => terminal.single
    c.maybeSingle = async () => terminal.maybeSingle
    return c
  }

  const client = {
    auth: {
      getUser: vi.fn(async () => ({
        data: { user: opts.user ?? null },
        error: null,
      })),
    },
    rpc: vi.fn(async (fn: string, args: Record<string, unknown>) => {
      captured.rpcCalls.push({ fn, args })
      if (opts.rpc) return opts.rpc(fn, args)
      return { data: null, error: null }
    }),
    from: vi.fn((table: string) => {
      if (table === "profiles") {
        return chain({
          single: {
            data: opts.profileRole === undefined ? { role: "teacher" } : opts.profileRole === null ? null : { role: opts.profileRole },
            error: null,
          },
        })
      }
      if (table === "group_members") {
        return chain({
          maybeSingle: {
            data: opts.membership === undefined ? { role: "member" } : opts.membership,
            error: null,
          },
        })
      }
      return chain({ single: { data: null, error: null } })
    }),
  }

  mocks.client = client
  return { client, captured, user: opts.user ?? null }
}

function postRequest(body: unknown): Request {
  return new Request("http://localhost/api/test", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  })
}

async function expectError(res: Response, status: number) {
  expect(res.status).toBe(status)
  const body = (await res.json()) as { error?: unknown }
  expect(typeof body.error).toBe("string")
  expect((body.error as string).length).toBeGreaterThan(0)
  return body.error as string
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe("POST /api/groups/join-public contract", () => {
  it("returns 401 JSON when unauthenticated", async () => {
    makeClient({ user: null })
    await expectError(await joinPublic(postRequest({ groupId: GROUP_ID })), 401)
  })

  it("returns 400 for invalid JSON and for a missing groupId", async () => {
    makeClient({ user: freshUser() })
    await expectError(await joinPublic(postRequest("not json{")), 400)
    await expectError(await joinPublic(postRequest({})), 400)
  })

  it("returns 400 for a non-UUID groupId", async () => {
    makeClient({ user: freshUser() })
    await expectError(await joinPublic(postRequest({ groupId: "abc" })), 400)
  })

  it("maps RPC not-found to 404 and private-group to 403", async () => {
    makeClient({
      user: freshUser(),
      rpc: async () => ({ data: null, error: { code: "P0002", message: "group not found" } }),
    })
    await expectError(await joinPublic(postRequest({ groupId: GROUP_ID })), 404)

    makeClient({
      user: freshUser(),
      rpc: async () => ({ data: null, error: { code: "42501", message: "cannot join a private group" } }),
    })
    await expectError(await joinPublic(postRequest({ groupId: GROUP_ID })), 403)
  })

  it("returns the normalized camelCase success contract", async () => {
    makeClient({
      user: freshUser(),
      rpc: async () => ({ data: { group_id: GROUP_ID, already_member: false }, error: null }),
    })
    const res = await joinPublic(postRequest({ groupId: GROUP_ID }))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ success: true, groupId: GROUP_ID, alreadyMember: false })
  })
})

describe("POST /api/groups/join contract", () => {
  it("returns 400 when the invite code is missing", async () => {
    makeClient({ user: freshUser() })
    await expectError(await joinByCode(postRequest({})), 400)
  })

  it("maps an invalid invite code (P0002) to a 404 Romanian message", async () => {
    makeClient({
      user: freshUser(),
      rpc: async () => ({ data: null, error: { code: "P0002", message: "invalid invite code" } }),
    })
    const message = await expectError(await joinByCode(postRequest({ inviteCode: "ZZZZZZ" })), 404)
    expect(message).toContain("Cod de invitație invalid")
  })

  it("normalizes invite codes and returns alreadyMember from snake_case RPC data", async () => {
    const { captured } = makeClient({
      user: freshUser(),
      rpc: async () => ({ data: { group_id: GROUP_ID, already_member: true }, error: null }),
    })
    const res = await joinByCode(postRequest({ inviteCode: " ab12-cd34 " }))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ success: true, groupId: GROUP_ID, alreadyMember: true })
    expect(captured.rpcCalls[0]?.args).toMatchObject({ p_invite_code: "AB12CD34" })
  })
})

describe("POST /api/live-sessions contract", () => {
  const future = new Date(Date.now() + 60 * 60 * 1000).toISOString()

  it("returns 401 when unauthenticated", async () => {
    makeClient({ user: null })
    await expectError(
      await createLiveSession(postRequest({ groupId: GROUP_ID, title: "Sesiune", startsAt: future })),
      401,
    )
  })

  it("returns 400 when title/startsAt validation fails", async () => {
    makeClient({ user: freshUser() })
    await expectError(
      await createLiveSession(postRequest({ groupId: GROUP_ID, startsAt: future })),
      400,
    )
    await expectError(
      await createLiveSession(
        postRequest({ groupId: GROUP_ID, title: "Sesiune", startsAt: new Date(Date.now() - 3600_000).toISOString() }),
      ),
      400,
    )
    await expectError(
      await createLiveSession(
        postRequest({ groupId: GROUP_ID, title: "Sesiune", startsAt: future, maxParticipants: 1 }),
      ),
      400,
    )
  })

  it("returns 403 when the user is not a group member", async () => {
    makeClient({ user: freshUser(), membership: null })
    await expectError(
      await createLiveSession(postRequest({ groupId: GROUP_ID, title: "Sesiune", startsAt: future })),
      403,
    )
  })

  it("returns 400 (not 500) for wrong-typed fields instead of crashing", async () => {
    makeClient({ user: freshUser() })
    await expectError(
      await createLiveSession(postRequest({ groupId: 42, title: ["x"], startsAt: 123 })),
      400,
    )
  })
})

describe("POST /api/admin/lessons contract", () => {
  it("returns 401 when unauthenticated and 403 for non-teacher/non-admin", async () => {
    makeClient({ user: null })
    await expectError(await createLesson(postRequest({ title: "Lecție" })), 401)

    makeClient({ user: freshUser(), profileRole: "user" })
    await expectError(await createLesson(postRequest({ title: "Lecție" })), 403)
  })

  it("returns 400 for invalid lesson payloads", async () => {
    makeClient({ user: freshUser(), profileRole: "teacher" })
    await expectError(await createLesson(postRequest({ title: 42 })), 400)
    await expectError(await createLesson(postRequest({ title: "Ok", xp_reward: -1 })), 400)
    await expectError(await createLesson(postRequest("not json")), 400)
  })

  it("whitelists fields and forces created_by for teachers (no mass-assignment)", async () => {
    const { captured, user } = makeClient({ user: freshUser(), profileRole: "teacher" })
    const res = await createLesson(
      postRequest({
        title: "Lecție nouă",
        xp_reward: 25,
        difficulty: "intermediate",
        created_by: OTHER_UUID,
        id: "11111111-1111-1111-1111-111111111111",
        created_at: "2000-01-01T00:00:00Z",
        role: "admin",
      }),
    )
    expect(res.status).toBe(201)
    const body = (await res.json()) as { data: unknown[] }
    expect(Array.isArray(body.data)).toBe(true)

    const inserted = captured.inserted as Record<string, unknown>
    expect(inserted.title).toBe("Lecție nouă")
    expect(inserted.xp_reward).toBe(25)
    expect(inserted.created_by).toBe(user?.id)
    expect(inserted).not.toHaveProperty("id")
    expect(inserted).not.toHaveProperty("role")
  })
})
