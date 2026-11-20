import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Identificator de sesiune invalid." }, { status: 400 })
  }
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: "Neautentificat." }, { status: 401 })
  }

  const { data: session, error: sessionError } = await supabase
    .from("live_sessions")
    .select("id, status, created_by, group_id")
    .eq("id", id)
    .maybeSingle()

  if (sessionError) {
    console.error("Error fetching live session:", sessionError)
    return NextResponse.json({ error: "Nu s-a putut încărca sesiunea." }, { status: 500 })
  }
  if (!session) {
    return NextResponse.json({ error: "Sesiunea nu a fost găsită." }, { status: 404 })
  }
  if (session.status === "cancelled" || session.status === "ended") {
    return NextResponse.json(
      { error: "Sesiunea nu mai poate fi anulată." },
      { status: 400 },
    )
  }

  if (session.created_by !== user.id) {
    const { data: membership } = await supabase
      .from("group_members")
      .select("role")
      .eq("group_id", session.group_id)
      .eq("user_id", user.id)
      .maybeSingle()

    if (membership?.role !== "owner" && membership?.role !== "admin") {
      return NextResponse.json(
        { error: "Doar organizatorul sesiunii sau un administrator al grupului o poate anula." },
        { status: 403 },
      )
    }
  }

  const { data: updated, error: updateError } = await supabase
    .from("live_sessions")
    .update({ status: "cancelled", updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id")
    .single()

  if (updateError || !updated) {
    console.error("Error cancelling live session:", updateError)
    return NextResponse.json(
      { error: "Sesiunea nu a putut fi anulată." },
      { status: updateError?.code === "PGRST116" ? 403 : 500 },
    )
  }

  return NextResponse.json({ success: true, cancelled: true })
}
