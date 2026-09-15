
export interface RateLimitResult {
  limited: boolean

  retryAfterSeconds: number
}

export function createRateLimiter(max: number, windowMs: number) {
  const hits = new Map<string, { count: number; resetTime: number }>()

  function cleanup(now: number) {
    for (const [key, entry] of hits.entries()) {
      if (now > entry.resetTime) hits.delete(key)
    }
  }

  return function checkRateLimit(key: string): RateLimitResult {
    const now = Date.now()
    cleanup(now)

    const entry = hits.get(key)
    if (!entry || now > entry.resetTime) {
      hits.set(key, { count: 1, resetTime: now + windowMs })
      return { limited: false, retryAfterSeconds: 0 }
    }

    if (entry.count >= max) {
      return {
        limited: true,
        retryAfterSeconds: Math.max(1, Math.ceil((entry.resetTime - now) / 1000)),
      }
    }

    entry.count++
    return { limited: false, retryAfterSeconds: 0 }
  }
}

export function rateLimitedResponse(retryAfterSeconds: number) {
  return Response.json(
    { error: "Prea multe încercări. Te rugăm să aștepți puțin și să încerci din nou." },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfterSeconds) },
    },
  )
}
