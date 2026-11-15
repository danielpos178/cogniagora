import { createClient, createAdminClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"
import { parseJsonObject, getErrorMessage, isUuidString } from "@/lib/api-body"

export async function POST(request: Request) {
  try {
    const body = await parseJsonObject(request)
    const userId = body?.userId

    if (typeof userId !== "string" || userId === "") {
      return NextResponse.json({ error: "ID-ul utilizatorului este obligatoriu." }, { status: 400 })
    }
    if (!isUuidString(userId)) {
      return NextResponse.json({ error: "ID-ul utilizatorului este invalid." }, { status: 400 })
    }

    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Neautentificat." }, { status: 401 })
    }

    if (user.id !== userId) {
      return NextResponse.json({ error: "Poți șterge doar propriul cont." }, { status: 403 })
    }

    const supabaseAdmin = createAdminClient()

    const { error } = await supabaseAdmin.auth.admin.deleteUser(userId)

    if (error) {
      console.error("Error deleting auth user:", error)
      return NextResponse.json({ error: "Nu s-a putut șterge contul." }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error: unknown) {
    console.error("Error in delete-user route:", error)
    return NextResponse.json({ error: getErrorMessage(error, "Nu s-a putut șterge contul.") }, { status: 500 })
  }
}
