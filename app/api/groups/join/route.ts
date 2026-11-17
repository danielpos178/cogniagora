import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"
import { createRateLimiter, rateLimitedResponse } from "@/lib/rate-limit"
import { parseJsonObject } from "@/lib/api-body"

const checkRateLimit = createRateLimiter(5, 60 * 1000)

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

    const inviteCode =
      typeof requestData.inviteCode === "string"
        ? requestData.inviteCode.trim().toUpperCase().replace(/[\s-]/g, "")
        : ""

    if (!inviteCode) {
      return NextResponse.json({ error: "Codul de invitație este obligatoriu." }, { status: 400 })
    }

    const { data, error } = await supabase.rpc("join_group", {
      p_invite_code: inviteCode,
    })

    if (error) {
      if (rpcErrorCode(error) === "P0002") {
        return NextResponse.json(
          { error: "Cod de invitație invalid. Verifică codul și încearcă din nou." },
          { status: 404 },
        )
      }
      console.error("Error joining group:", error)
      return NextResponse.json({ error: "Nu te-ai putut alătura grupului." }, { status: 500 })
    }

    const result = data as { group_id?: string; already_member?: boolean } | null

    return NextResponse.json({
      success: true,
      groupId: result?.group_id,
      alreadyMember: result?.already_member ?? false,
    })
  } catch (error) {
    console.error("Error processing request:", error)
    return NextResponse.json({ error: "Cerere invalidă." }, { status: 400 })
  }
}
