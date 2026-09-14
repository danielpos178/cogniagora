import { isUuidString } from "@/lib/api-body"

export type LessonDifficulty = "beginner" | "intermediate" | "advanced"
export type LessonLearningStyle = "visual" | "auditory" | "kinesthetic"

export interface LessonPayload {
  title?: string
  description?: string | null
  content?: string | null
  content_path?: string | null
  xp_reward?: number
  difficulty?: LessonDifficulty
  learning_style?: LessonLearningStyle | null
  estimated_duration?: number
  tags?: string[]
  is_published?: boolean
  created_by?: string
}

export type LessonPayloadResult =
  | { ok: true; data: LessonPayload }
  | { ok: false; error: string }

const DIFFICULTIES = new Set<string>(["beginner", "intermediate", "advanced"])
const LEARNING_STYLES = new Set<string>(["visual", "auditory", "kinesthetic"])

const TITLE_MAX = 200
const DESCRIPTION_MAX = 5000
const CONTENT_MAX = 200_000
const CONTENT_PATH_MAX = 200
const TAG_MAX_LENGTH = 50
const TAGS_MAX_COUNT = 20

type FieldResult<T> = { ok: true; value: T | undefined } | { ok: false; error: string }

function optionalNullableString(
  body: Record<string, unknown>,
  key: string,
  maxLength: number,
  trim: boolean,
): FieldResult<string | null> {
  const raw = body[key]
  if (raw === undefined) return { ok: true, value: undefined }
  if (raw === null) return { ok: true, value: null }
  if (typeof raw !== "string") return { ok: false, error: `${key} must be a string` }
  const value = trim ? raw.trim() : raw
  if (value.length > maxLength) {
    return { ok: false, error: `${key} is too long (max ${maxLength} characters)` }
  }
  return { ok: true, value: value === "" && key !== "content" ? null : value }
}

function optionalIntInRange(
  body: Record<string, unknown>,
  key: string,
  min: number,
  max: number,
): FieldResult<number> {
  const raw = body[key]
  if (raw === undefined) return { ok: true, value: undefined }
  const parsed =
    typeof raw === "number" ? raw : typeof raw === "string" ? Number(raw) : NaN
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    return { ok: false, error: `${key} must be an integer between ${min} and ${max}` }
  }
  return { ok: true, value: parsed }
}

export function parseLessonPayload(
  body: Record<string, unknown>,
  options: { partial: boolean; allowCreatedBy: boolean },
): LessonPayloadResult {
  const data: LessonPayload = {}

  const rawTitle = body.title
  if (rawTitle === undefined) {
    if (!options.partial) return { ok: false, error: "title is required" }
  } else {
    if (typeof rawTitle !== "string" || rawTitle.trim() === "") {
      return { ok: false, error: "title must be a non-empty string" }
    }
    if (rawTitle.trim().length > TITLE_MAX) {
      return { ok: false, error: `title is too long (max ${TITLE_MAX} characters)` }
    }
    data.title = rawTitle.trim()
  }

  const description = optionalNullableString(body, "description", DESCRIPTION_MAX, true)
  if (!description.ok) return description
  if (description.value !== undefined) data.description = description.value

  const content = optionalNullableString(body, "content", CONTENT_MAX, false)
  if (!content.ok) return content
  if (content.value !== undefined) data.content = content.value

  const contentPath = optionalNullableString(body, "content_path", CONTENT_PATH_MAX, true)
  if (!contentPath.ok) return contentPath
  if (contentPath.value !== undefined) data.content_path = contentPath.value

  const xpReward = optionalIntInRange(body, "xp_reward", 0, 1000)
  if (!xpReward.ok) return xpReward
  if (xpReward.value !== undefined) data.xp_reward = xpReward.value

  const duration = optionalIntInRange(body, "estimated_duration", 1, 600)
  if (!duration.ok) return duration
  if (duration.value !== undefined) data.estimated_duration = duration.value

  if (body.difficulty !== undefined) {
    if (typeof body.difficulty !== "string" || !DIFFICULTIES.has(body.difficulty)) {
      return { ok: false, error: "difficulty must be beginner, intermediate or advanced" }
    }
    data.difficulty = body.difficulty as LessonDifficulty
  }

  if (body.learning_style !== undefined) {
    if (body.learning_style === null) {
      data.learning_style = null
    } else if (
      typeof body.learning_style === "string" &&
      LEARNING_STYLES.has(body.learning_style)
    ) {
      data.learning_style = body.learning_style as LessonLearningStyle
    } else {
      return { ok: false, error: "learning_style must be visual, auditory, kinesthetic or null" }
    }
  }

  if (body.tags !== undefined) {
    if (!Array.isArray(body.tags) || body.tags.some((t) => typeof t !== "string")) {
      return { ok: false, error: "tags must be an array of strings" }
    }
    const tags = body.tags
      .map((t) => (t as string).trim())
      .filter((t) => t.length > 0)
    if (tags.length > TAGS_MAX_COUNT || tags.some((t) => t.length > TAG_MAX_LENGTH)) {
      return {
        ok: false,
        error: `tags are limited to ${TAGS_MAX_COUNT} items of ${TAG_MAX_LENGTH} characters`,
      }
    }
    data.tags = [...new Set(tags)]
  }

  if (body.is_published !== undefined) {
    if (typeof body.is_published !== "boolean") {
      return { ok: false, error: "is_published must be a boolean" }
    }
    data.is_published = body.is_published
  }

  if (options.allowCreatedBy && body.created_by !== undefined) {
    if (!isUuidString(body.created_by)) {
      return { ok: false, error: "created_by must be a valid user id" }
    }
    data.created_by = body.created_by
  }

  return { ok: true, data }
}
