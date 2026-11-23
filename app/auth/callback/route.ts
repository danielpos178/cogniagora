import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"

function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/quiz"
  }
  return raw
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const next = safeNext(searchParams.get("next"))
  const supabase = await createClient()

  const code = searchParams.get("code")
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (error) {
      redirect(`/login?error=${encodeURIComponent(error.message)}`)
    }
    redirect(next)
  }

  const token_hash = searchParams.get("token_hash")
  const type = searchParams.get("type") as
    | "signup"
    | "invite"
    | "magiclink"
    | "recovery"
    | "email_change_current"
    | "email_change_new"
    | "sms"
    | undefined

  if (!token_hash || !type) {
    redirect("/login?error=invalid_callback")
  }

  const { error } = await supabase.auth.verifyOtp({ token_hash, type })

  if (error) {
    redirect(`/login?error=${encodeURIComponent(error.message)}`)
  }

  redirect(type === "recovery" ? "/auth/reset-password" : next)
}
