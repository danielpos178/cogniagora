
const TOPICS_MAX_COUNT = 8
const TOPIC_MAX_LENGTH = 30

export type TopicsValidation =
  | { ok: true; topics: string[] }
  | { ok: false; error: string }

export function parseTopicsInput(raw: string): string[] {
  const seen = new Set<string>()
  const topics: string[] = []
  for (const part of raw.split(",")) {
    const topic = part.trim().slice(0, TOPIC_MAX_LENGTH)
    if (!topic) continue
    const key = topic.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    topics.push(topic)
    if (topics.length >= TOPICS_MAX_COUNT) break
  }
  return topics
}

export function validateTopics(input: unknown): TopicsValidation {
  if (input === undefined || input === null) {
    return { ok: true, topics: [] }
  }
  if (!Array.isArray(input)) {
    return { ok: false, error: "Subiectele trebuie trimise ca listă de text." }
  }
  if (input.length > TOPICS_MAX_COUNT) {
    return {
      ok: false,
      error: `Poți adăuga cel mult ${TOPICS_MAX_COUNT} subiecte pe grup.`,
    }
  }

  const topics: string[] = []
  const seen = new Set<string>()
  for (const item of input) {
    if (typeof item !== "string") {
      return { ok: false, error: "Fiecare subiect trebuie să fie text." }
    }
    const topic = item.trim()
    if (!topic) continue
    if (topic.length > TOPIC_MAX_LENGTH) {
      return {
        ok: false,
        error: `Fiecare subiect poate avea cel mult ${TOPIC_MAX_LENGTH} de caractere.`,
      }
    }
    const key = topic.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    topics.push(topic)
  }
  return { ok: true, topics }
}
