import { NextResponse, type NextRequest } from "next/server"
import { createClient, createAdminClient } from "@/lib/supabase/server"
import { parseJsonObject, isUuidString } from "@/lib/api-body"

export async function POST(req: NextRequest) {
  try {

    const body = (await parseJsonObject(req)) ?? {}
    const rawUserId = body.userId
    if (rawUserId !== undefined && !isUuidString(rawUserId)) {
      return NextResponse.json({ error: "userId invalid" }, { status: 400 })
    }
    const userId: string | undefined = rawUserId

    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const targetUserId = userId || user.id

    if (targetUserId !== user.id) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single()

      if (!profile || profile.role !== "admin") {
        return NextResponse.json({ error: "Forbidden: Only admins can delete other accounts" }, { status: 403 })
      }
    }

    const admin = createAdminClient()

    const { error: rpcError } = await admin.rpc("delete_user_completely", {
      p_user_id: targetUserId,
    })
    if (rpcError) {
      console.error("delete_user_completely:", rpcError)
      return NextResponse.json({ error: "Eroare la ștergerea datelor utilizatorului" }, { status: 500 })
    }

    const { error: authError } = await admin.auth.admin.deleteUser(targetUserId)
    if (authError) {
      console.error("auth deleteUser:", authError)
      return NextResponse.json({ error: "Eroare la ștergerea contului Auth" }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (e) {
    console.error("delete-account route:", e)

    return NextResponse.json({ error: "Unexpected server error" }, { status: 500 })
  }
}
