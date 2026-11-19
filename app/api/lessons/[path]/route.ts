import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import path from "path"
import fs from "fs/promises"

const CONTENT_DIR = path.join(process.cwd(), "content", "lessons")

const CONTENT_PATH_REGEX = /^[a-zA-Z0-9_-]+$/

async function ensureContentDir() {
  try {
    await fs.mkdir(CONTENT_DIR, { recursive: true })
  } catch (error) {
    console.error("Error creating content directory:", error)
  }
}

function getLessonFilePath(contentPath: string) {
  return path.join(CONTENT_DIR, `${contentPath}.md`)
}

const rateLimitMap = new Map<string, { count: number; resetTime: number }>()
const RATE_LIMIT_MAX = 20
const RATE_LIMIT_WINDOW_MS = 60 * 1000

function cleanupRateLimitMap() {
  const now = Date.now()
  for (const [userId, entry] of rateLimitMap.entries()) {
    if (now > entry.resetTime) {
      rateLimitMap.delete(userId)
    }
  }
}

function isRateLimited(userId: string): boolean {
  const now = Date.now()
  const entry = rateLimitMap.get(userId)

  if (!entry || now > entry.resetTime) {
    rateLimitMap.set(userId, { count: 1, resetTime: now + RATE_LIMIT_WINDOW_MS })
    return false
  }

  if (entry.count >= RATE_LIMIT_MAX) {
    return true
  }

  entry.count++
  return false
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ path: string }> }) {
  const { path: contentPath } = await params
  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  cleanupRateLimitMap()
  if (isRateLimited(user.id)) {
    return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 })
  }

  const searchParams = request.nextUrl.searchParams
  let style = searchParams.get("style") || "visual"

  if (!style || style === "null") {

    const { data: profile } = await supabase.from("profiles").select("learning_style").eq("id", user.id).single()

    style = profile?.learning_style || "visual"
  }

  if (!contentPath || !CONTENT_PATH_REGEX.test(contentPath)) {
    return NextResponse.json({ error: "Invalid lesson path" }, { status: 400 })
  }

  try {

    const { data: lesson, error: dbError } = await supabase
      .from("lessons")
      .select("content")
      .eq("content_path", contentPath)
      .single()

    if (!dbError && lesson && lesson.content) {
      return NextResponse.json(
        { content: lesson.content, style },
        {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "X-Content-Type-Options": "nosniff",
          },
        },
      )
    }

    await ensureContentDir()
    const filePath = getLessonFilePath(contentPath)

    try {
      const fileContent = await fs.readFile(filePath, "utf-8")
      return NextResponse.json(
        { content: fileContent, style },
        {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "X-Content-Type-Options": "nosniff",
          },
        },
      )
    } catch {

    }

    return NextResponse.json({ error: "Lesson not found" }, { status: 404 })
  } catch (error) {
    console.error("Error fetching lesson content:", error)
    return NextResponse.json({ error: "Failed to fetch lesson content" }, { status: 500 })
  }
}
