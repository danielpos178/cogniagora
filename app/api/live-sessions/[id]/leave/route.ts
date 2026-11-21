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

  const { error } = await supabase.rpc("leave_live_session", {
    p_session_id: id,
  })

  if (error) {
    console.error("Error leaving live session:", error)
    return NextResponse.json(
      { error: "Nu ai putut părăsi sesiunea live." },
      { status: 400 },
    )
  }

  return NextResponse.json({ success: true, left: true })
}
