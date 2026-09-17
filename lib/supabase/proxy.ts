import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  let user = null
  try {
    const {
      data: { user: dataUser },
    } = await supabase.auth.getUser()
    user = dataUser
  } catch (error) {
    console.error("Middleware auth error:", error)

    return supabaseResponse
  }

  if (!user) {

    if (request.nextUrl.pathname.startsWith("/auth/callback")) {
      return supabaseResponse
    }

    const isPublicPath =
      request.nextUrl.pathname === "/" ||
      request.nextUrl.pathname.startsWith("/login") ||
      request.nextUrl.pathname.startsWith("/register") ||
      request.nextUrl.pathname.startsWith("/auth/") ||
      request.nextUrl.pathname.startsWith("/documentatie") ||
      request.nextUrl.pathname.startsWith("/termeni")

    if (!request.nextUrl.pathname.startsWith("/api/") && !isPublicPath) {
      const url = request.nextUrl.clone()
      url.pathname = "/login"
      return NextResponse.redirect(url)
    }
  } else {

    if (request.nextUrl.pathname.startsWith("/login") || request.nextUrl.pathname.startsWith("/register")) {
      return NextResponse.redirect(new URL("/dashboard", request.url))
    }

    if (
      request.nextUrl.pathname.startsWith("/api/") ||
      request.nextUrl.pathname === "/quiz" ||
      request.nextUrl.pathname === "/auth/reset-password"
    ) {
      return supabaseResponse
    }

    if (user.email_confirmed_at) {
      try {
        const { data: profile, error } = await supabase
          .from("profiles")
          .select("learning_style")
          .eq("id", user.id)
          .single()

        if (error || !profile || profile.learning_style === null) {

          if (request.nextUrl.pathname !== "/quiz") {
            return NextResponse.redirect(new URL("/quiz", request.url))
          }
        }
      } catch (error) {
        console.error("Error checking profile:", error)
      }
    }
  }

  return supabaseResponse
}
