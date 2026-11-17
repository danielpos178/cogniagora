import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { parseJsonObject } from "@/lib/api-body"

type SupabaseClient = Awaited<ReturnType<typeof createClient>>

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const ASSIGNABLE_ROLES = ["admin", "member"] as const

async function getRole(
  supabase: SupabaseClient,
  groupId: string,
  userId: string,
): Promise<string | null> {
  const { data } = await supabase
    .from("group_members")
    .select("role")
    .eq("group_id", groupId)
    .eq("user_id", userId)
    .maybeSingle()
  return data?.role ?? null
}

async function countElevated(supabase: SupabaseClient, groupId: string) {
  const { data } = await supabase
    .from("group_members")
    .select("user_id, role")
    .eq("group_id", groupId)
    .in("role", ["admin", "owner"])
  return data ?? []
}

function isElevated(role: string | null): boolean {
  return role === "admin" || role === "owner"
}

function rpcError(error: unknown, fallback: string) {
  const code = (error as { code?: string } | null)?.code
  const message = (error as { message?: string } | null)?.message
  if (code === "P0002") {
    return NextResponse.json({ error: "Utilizatorul sau grupul nu a fost găsit." }, { status: 404 })
  }
  if (code === "42501") {
    return NextResponse.json(
      { error: message && /owner|admin/i.test(message) ? "Doar proprietarul poate face această modificare." : "Nu ai permisiunea necesară." },
      { status: 403 },
    )
  }
  if (code === "23505") {
    return NextResponse.json({ error: "Utilizatorul este deja membru al grupului." }, { status: 409 })
  }
  return NextResponse.json({ error: fallback }, { status: 500 })
}

async function callerMustBeElevated(supabase: SupabaseClient, groupId: string, userId: string) {
  const role = await getRole(supabase, groupId, userId)
  if (!isElevated(role)) {
    return NextResponse.json(
      { error: "Doar administratorii grupului pot face această modificare." },
      { status: 403 },
    )
  }
  return null
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: "Neautentificat." }, { status: 401 })
    }

    const body = (await parseJsonObject(request)) ?? {}
    const groupId = typeof body.groupId === "string" ? body.groupId : ""
    const userId = typeof body.userId === "string" ? body.userId : ""
    const role = typeof body.role === "string" ? body.role : "member"

    if (!UUID_RE.test(groupId) || !UUID_RE.test(userId)) {
      return NextResponse.json({ error: "Identificatori invalizi." }, { status: 400 })
    }
    if (!(ASSIGNABLE_ROLES as readonly string[]).includes(role)) {
      return NextResponse.json({ error: "Rol invalid." }, { status: 400 })
    }

    const forbidden = await callerMustBeElevated(supabase, groupId, user.id)
    if (forbidden) return forbidden

    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", userId)
      .maybeSingle()
    if (!profile) {
      return NextResponse.json({ error: "Utilizatorul nu a fost găsit." }, { status: 404 })
    }

    const { data, error } = await supabase.rpc("add_group_member", {
      p_group_id: groupId,
      p_user_id: userId,
      p_role: role,
    })

    if (error) return rpcError(error, "Membru nu a putut fi adăugat.")

    return NextResponse.json({ data }, { status: 201 })
  } catch (error) {
    console.error("Error adding group member:", error)
    return NextResponse.json({ error: "Membru nu a putut fi adăugat." }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  const supabase = await createClient()

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { groupId, userId, role } = await request.json()

    // Verificăm dacă utilizatorul curent este admin în grup
    const { data: adminCheck } = await supabase
      .from("group_members")
      .select("*")
      .eq("group_id", groupId)
      .eq("user_id", user.id)
      .eq("role", "admin")
      .single()

    if (!adminCheck) {
      return NextResponse.json({ error: "Forbidden: Only group admins can update member roles" }, { status: 403 })
    }

    // Actualizăm rolul membrului
    const { data, error } = await supabase
      .from("group_members")
      .update({ role })
      .eq("group_id", groupId)
      .eq("user_id", userId)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ data })
  } catch (error: any) {
    console.error("Error updating group member:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient()
  const url = new URL(request.url)
  const groupId = url.searchParams.get("groupId")
  const userId = url.searchParams.get("userId")

  if (!groupId || !userId) {
    return NextResponse.json({ error: "Missing required parameters" }, { status: 400 })
  }

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Dacă utilizatorul încearcă să se șteargă pe sine, permitem
    if (userId === user.id) {
      const { error } = await supabase.from("group_members").delete().eq("group_id", groupId).eq("user_id", userId)

      if (error) throw error

      return NextResponse.json({ success: true })
    }

    // Altfel, verificăm dacă utilizatorul curent este admin
    const { data: adminCheck } = await supabase
      .from("group_members")
      .select("*")
      .eq("group_id", groupId)
      .eq("user_id", user.id)
      .eq("role", "admin")
      .single()

    if (!adminCheck) {
      return NextResponse.json({ error: "Forbidden: Only group admins can remove members" }, { status: 403 })
    }

    // Ștergem membrul
    const { error } = await supabase.from("group_members").delete().eq("group_id", groupId).eq("user_id", userId)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("Error removing group member:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
