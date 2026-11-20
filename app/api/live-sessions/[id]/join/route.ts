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

  const { data, error } = await supabase.rpc("join_live_session", {
    p_session_id: id,
  })

  if (error) {
    console.error("Error joining live session:", error)
    const code = (error as { code?: string }).code
    const raw = String((error as { message?: string }).message || "")
    const message =
      code === "P0002"
        ? "Sesiunea nu a fost găsită."
        : /full/i.test(raw)
          ? "Sesiunea este plină."
          : /not joinable/i.test(raw)
            ? "Sesiunea nu mai poate fi accesată (s-a încheiat sau a fost anulată)."
            : /not a member|member/i.test(raw)
              ? "Nu ești membru al grupului acestei sesiuni."
              : "Nu te-ai putut înscrie la sesiunea live."
    return NextResponse.json({ error: message }, { status: code === "P0002" ? 404 : 400 })
  }

  const result = data as { already_joined?: boolean } | null
  return NextResponse.json({
    success: true,
    alreadyJoined: result?.already_joined ?? false,
  })
}
