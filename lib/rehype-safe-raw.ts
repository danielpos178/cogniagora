
interface HastNode {
  type: string
  tagName?: string
  properties?: Record<string, unknown>
  children?: HastNode[]
}

const DROP_WITH_SUBTREE = new Set([
  "script",
  "style",
  "iframe",
  "object",
  "embed",
  "applet",
  "frame",
  "frameset",
  "form",
  "input",
  "button",
  "textarea",
  "select",
  "option",
  "link",
  "meta",
  "base",
  "title",
  "svg",
  "math",
  "video",
  "audio",
  "source",
  "track",
  "noscript",
  "template",
  "slot",
])

const SAFE_ALIGN_VALUES = new Set(["left", "center", "right", "justify"])
const UNSAFE_URL = /^\s*(javascript|vbscript|data\s*:\s*text\/html)\s*:/i
const URL_ATTRIBUTES = new Set(["href", "src", "xlinkhref", "poster", "action"])

function cleanAttributes(properties: Record<string, unknown>): void {
  for (const key of Object.keys(properties)) {
    const lower = key.toLowerCase()
    const value = properties[key]

    if (lower.startsWith("on") || lower === "style" || lower === "srcdoc") {
      delete properties[key]
      continue
    }
    if (URL_ATTRIBUTES.has(lower) && typeof value === "string" && UNSAFE_URL.test(value)) {
      delete properties[key]
      continue
    }
    if (lower === "align" && !(typeof value === "string" && SAFE_ALIGN_VALUES.has(value))) {
      delete properties[key]
    }
  }
}

function sanitizeChildren(node: HastNode): void {
  if (!node.children) return

  const kept: HastNode[] = []
  for (const child of node.children) {
    if (child.type === "element" && child.tagName) {
      if (DROP_WITH_SUBTREE.has(child.tagName.toLowerCase())) {
        continue
      }
      if (child.properties) cleanAttributes(child.properties)
    }
    sanitizeChildren(child)
    kept.push(child)
  }
  node.children = kept
}

export function rehypeSafeRaw() {
  return (tree: HastNode) => {
    sanitizeChildren(tree)
  }
}
