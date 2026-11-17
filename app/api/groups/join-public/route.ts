import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"
import { createRateLimiter, rateLimitedResponse } from "@/lib/rate-limit"
import { parseJsonObject } from "@/lib/api-body"

const checkRateLimit = createRateLimiter(5, 60 * 1000)

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function rpcErrorCode(error: unknown): string | undefined {
  return (error as { code?: string } | null)?.code
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: "Neautentificat." }, { status: 401 })
    }

    const rate = checkRateLimit(user.id)
    if (rate.limited) {
      return rateLimitedResponse(rate.retryAfterSeconds)
    }

    const requestData = await parseJsonObject(request)
    if (!requestData) {
      return NextResponse.json({ error: "Format de cerere invalid." }, { status: 400 })
    }

    const groupId = typeof requestData.groupId === "string" ? requestData.groupId : ""
    if (!groupId || !UUID_RE.test(groupId)) {
      return NextResponse.json({ error: "Identificator de grup invalid." }, { status: 400 })
    }

    const { data, error } = await supabase.rpc("join_public_group", {
      p_group_id: groupId,
    })

    if (error) {
      const code = rpcErrorCode(error)
      if (code === "P0002") {
        return NextResponse.json({ error: "Grupul nu a fost găsit." }, { status: 404 })
      }
      if (code === "42501") {
        return NextResponse.json(
          { error: "Acest grup este privat. Te poți alătura doar cu un cod de invitație." },
          { status: 403 },
        )
      }
      console.error("Error joining public group:", error)
      return NextResponse.json({ error: "Nu te-ai putut alătura grupului." }, { status: 500 })
    }

    const result = data as { already_member?: boolean } | null

    return NextResponse.json({
      success: true,
      groupId,
      alreadyMember: result?.already_member ?? false,
    })
  } catch (error) {
    console.error("Error processing request:", error)
    return NextResponse.json({ error: "Cerere invalidă." }, { status: 400 })
  }
}
