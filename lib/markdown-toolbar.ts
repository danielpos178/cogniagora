
export interface TextSelection {
  start: number
  end: number
}

export interface TransformResult {
  value: string
  start: number
  end: number
}

function replaceRange(
  value: string,
  sel: TextSelection,
  replacement: string,
  innerStartOffset: number,
  innerEndOffset: number,
): TransformResult {
  const next = value.slice(0, sel.start) + replacement + value.slice(sel.end)
  return {
    value: next,
    start: sel.start + innerStartOffset,
    end: sel.start + innerEndOffset,
  }
}

interface WrappedSpan {

  open: number

  close: number
}

function findWrappedSpan(
  value: string,
  sel: TextSelection,
  prefix: string,
  suffix: string,
): WrappedSpan | null {
  const selected = value.slice(sel.start, sel.end)

  if (
    selected.length >= prefix.length + suffix.length &&
    selected.startsWith(prefix) &&
    selected.endsWith(suffix)
  ) {
    return { open: sel.start, close: sel.end - suffix.length }
  }

  const isSingleCharMarker = prefix.length === 1 && prefix === suffix
  const open = sel.start > 0 ? value.lastIndexOf(prefix, sel.start - 1) : -1
  if (open === -1) return null

  if (isSingleCharMarker) {
    if (value[open - 1] === prefix || value[open + 1] === prefix) return null
  }

  const close = value.indexOf(suffix, Math.max(sel.end, open + prefix.length))
  if (close === -1) return null
  if (isSingleCharMarker && value[close + 1] === suffix) return null

  const innerStart = open + prefix.length
  if (sel.start >= innerStart && sel.end <= close) {
    return { open, close }
  }
  return null
}

export function isWrapped(
  value: string,
  sel: TextSelection,
  prefix: string,
  suffix: string,
): boolean {
  return findWrappedSpan(value, sel, prefix, suffix) !== null
}

export function applyWrap(
  value: string,
  sel: TextSelection,
  prefix: string,
  suffix: string,
  placeholder: string,
): TransformResult {
  const span = findWrappedSpan(value, sel, prefix, suffix)

  if (span) {
    const inner = value.slice(span.open + prefix.length, span.close)
    const next = value.slice(0, span.open) + inner + value.slice(span.close + suffix.length)

    const mapPos = (pos: number): number => {
      if (pos <= span.open) return pos
      if (pos < span.open + prefix.length) return span.open
      if (pos <= span.close) return pos - prefix.length
      if (pos < span.close + suffix.length) return span.open + inner.length
      return pos - prefix.length - suffix.length
    }

    return { value: next, start: mapPos(sel.start), end: mapPos(sel.end) }
  }

  const selected = value.slice(sel.start, sel.end)
  const inner = selected || placeholder
  const replacement = `${prefix}${inner}${suffix}`
  return replaceRange(
    value,
    sel,
    replacement,
    prefix.length,
    prefix.length + inner.length,
  )
}

function expandLines(
  value: string,
  sel: TextSelection,
): { start: number; end: number; lines: string[] } {
  const start = value.lastIndexOf("\n", Math.max(0, sel.start - 1)) + 1
  const newline = value.indexOf("\n", sel.end)
  const end = newline === -1 ? value.length : newline
  return { start, end, lines: value.slice(start, end).split("\n") }
}

function applyLineTransform(
  value: string,
  sel: TextSelection,
  transform: (lines: string[]) => string[],
): TransformResult {
  const { start, end, lines } = expandLines(value, sel)
  const transformed = transform(lines)
  const replacement = transformed.join("\n")
  return {
    value: value.slice(0, start) + replacement + value.slice(end),
    start,
    end: start + replacement.length,
  }
}

const LIST_MARKER = /^\s*(?:[-*+]|\d+[.)])\s+/
const CHECKBOX_MARKER = /^\s*(?:[-*+]|\d+[.)])\s+\[[ xX]\]\s+/

export function applyLinePrefix(
  value: string,
  sel: TextSelection,
  prefixFor: (index: number) => string,
  stripPattern: RegExp,
): TransformResult {
  return applyLineTransform(value, sel, (lines) => {
    const allPrefixed = lines.every((line) => line.trim() !== "" && stripPattern.test(line))
    if (allPrefixed) {
      return lines.map((line) => line.replace(stripPattern, ""))
    }
    return lines.map((line, i) => {
      if (line.trim() === "") return line
      return `${prefixFor(i)}${line.replace(stripPattern, "")}`
    })
  })
}

export function applyBulletList(value: string, sel: TextSelection): TransformResult {
  return applyLinePrefix(value, sel, () => "- ", LIST_MARKER)
}

export function applyNumberedList(value: string, sel: TextSelection): TransformResult {
  return applyLinePrefix(value, sel, (i) => `${i + 1}. `, LIST_MARKER)
}

export function applyChecklist(value: string, sel: TextSelection): TransformResult {
  return applyLinePrefix(value, sel, () => "- [ ] ", CHECKBOX_MARKER)
}

export function applyQuote(value: string, sel: TextSelection): TransformResult {
  return applyLinePrefix(value, sel, () => "> ", /^> ?/)
}

export function applyHeading(
  value: string,
  sel: TextSelection,
  level: 1 | 2 | 3,
): TransformResult {
  const prefix = `${"#".repeat(level)} `
  const headingPattern = /^\s{0,3}#{1,6}\s+/
  return applyLineTransform(value, sel, (lines) => {
    const nonEmpty = lines.filter((line) => line.trim() !== "")

    const alreadyHeading =
      nonEmpty.length > 0 && nonEmpty.every((line) => line.startsWith(prefix))
    return lines.map((line) => {
      if (line.trim() === "") return line
      const stripped = line.replace(headingPattern, "").replace(LIST_MARKER, "")
      return alreadyHeading ? stripped : `${prefix}${stripped}`
    })
  })
}

export type TextAlign = "left" | "center" | "right"

const ALIGN_OPEN = /^<div\s+align="(left|center|right|justify)">$/i

function trimBlankEdges(lines: string[]): string[] {
  const out = [...lines]
  while (out.length && out[0].trim() === "") out.shift()
  while (out.length && out[out.length - 1].trim() === "") out.pop()
  return out
}

function lineIndexAt(value: string, pos: number): number {
  return value.slice(0, Math.max(0, pos)).split("\n").length - 1
}

function lineOffset(lines: string[], index: number): number {
  let offset = 0
  for (let i = 0; i < index; i++) offset += lines[i].length + 1
  return offset
}

export function applyAlign(
  value: string,
  sel: TextSelection,
  direction: TextAlign,
): TransformResult {
  const lines = value.split("\n")
  const startLine = lineIndexAt(value, sel.start)
  const endLine = lineIndexAt(value, sel.end > sel.start ? sel.end - 1 : sel.end)

  let wrapStart = -1
  for (let i = startLine; i >= 0; i--) {
    if (ALIGN_OPEN.test(lines[i].trim())) {
      wrapStart = i
      break
    }
    if (lines[i].trim() === "</div>") break
  }
  let wrapEnd = -1
  if (wrapStart !== -1) {
    for (let i = endLine; i < lines.length; i++) {
      if (ALIGN_OPEN.test(lines[i].trim())) {
        wrapStart = -1
        break
      }
      if (lines[i].trim() === "</div>") {
        wrapEnd = i
        break
      }
    }
  }

  if (wrapStart !== -1 && wrapEnd !== -1) {
    const existingDir = ALIGN_OPEN.exec(lines[wrapStart].trim())![1].toLowerCase()
    const inner = trimBlankEdges(lines.slice(wrapStart + 1, wrapEnd))
    const innerLines = inner.length ? inner : ["text aliniat"]

    const replacement =
      existingDir === direction
        ? innerLines
        : [`<div align="${direction}">`, "", ...innerLines, "", "</div>"]

    const nextLines = [...lines.slice(0, wrapStart), ...replacement, ...lines.slice(wrapEnd + 1)]
    const innerFirstLine = replacement.length === innerLines.length ? wrapStart : wrapStart + 2
    const start = lineOffset(nextLines, innerFirstLine)
    const end = start + innerLines.join("\n").length
    return { value: nextLines.join("\n"), start, end }
  }

  return applyLineTransform(value, sel, (selectedLines) => {
    const inner = trimBlankEdges(selectedLines)
    const body = inner.length ? inner.join("\n") : "text aliniat"
    return [`<div align="${direction}">`, "", body, "", "</div>"]
  })
}

export function applyCodeBlock(value: string, sel: TextSelection): TransformResult {
  const selected = value.slice(sel.start, sel.end) || "cod aici"
  const replacement = `\n\n\`\`\`\n${selected}\n\`\`\`\n\n`
  const result = replaceRange(value, sel, replacement, 5, 5 + selected.length)
  return result
}

export function applyHorizontalRule(value: string, sel: TextSelection): TransformResult {
  return replaceRange(value, sel, "\n\n---\n\n", 6, 6)
}

const SAMPLE_TABLE = [
  "| Coloana 1 | Coloana 2 |",
  "| --- | --- |",
  "| Celulă 1 | Celulă 2 |",
  "| Celulă 3 | Celulă 4 |",
].join("\n")

export function applyTable(value: string, sel: TextSelection): TransformResult {
  const replacement = `\n\n${SAMPLE_TABLE}\n\n`
  return replaceRange(value, sel, replacement, 2, 2)
}

export function applyLink(value: string, sel: TextSelection): TransformResult {
  const selected = value.slice(sel.start, sel.end)
  const isUrl = /^https?:\/\/\S+$/i.test(selected.trim())

  if (isUrl) {
    const replacement = `[${selected}](${selected})`
    return replaceRange(
      value,
      sel,
      replacement,
      1,
      1 + selected.length,
    )
  }

  const label = selected || "text link"
  const url = "https://exemplu.ro"
  const replacement = `[${label}](${url})`
  return replaceRange(
    value,
    sel,
    replacement,
    replacement.indexOf(url),
    replacement.length - 1,
  )
}

export function applyImage(value: string, sel: TextSelection): TransformResult {
  const selected = value.slice(sel.start, sel.end)
  const alt = selected || "descriere imagine"
  const url = "https://exemplu.ro/imagine.jpg"
  const replacement = `![${alt}](${url})`
  return replaceRange(
    value,
    sel,
    replacement,
    replacement.indexOf(url),
    replacement.length - 1,
  )
}
