import { NextResponse } from "next/server"

export function POST() {
  return NextResponse.json(
    { error: "This endpoint has been removed. Use dedicated API routes instead." },
    { status: 410 }
  )
}
