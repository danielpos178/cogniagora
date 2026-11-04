"use client"

import { useRef, useState, type ReactNode } from "react"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { MarkdownPreview } from "@/components/admin/markdown-preview"
import {
  applyAlign,
  applyBulletList,
  applyChecklist,
  applyCodeBlock,
  applyHeading,
  applyHorizontalRule,
  applyImage,
  applyLink,
  applyNumberedList,
  applyQuote,
  applyTable,
  applyWrap,
  isWrapped,
  type TransformResult,
} from "@/lib/markdown-toolbar"
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Code,
  CodeXml,
  Eye,
  Heading1,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  ListTodo,
  PenLine,
  Quote,
  SeparatorHorizontal,
  Strikethrough,
  Table,
  Underline,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface MarkdownEditorProps {
  id: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
}

function ToolbarButton({
  label,
  onApply,
  disabled,
  active,
  children,
}: {
  label: string
  onApply: () => void
  disabled?: boolean
  active?: boolean
  children: ReactNode
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn("h-8 w-8 shrink-0", active && "bg-accent text-accent-foreground")}
      title={label}
      aria-label={label}
      aria-pressed={active || undefined}
      disabled={disabled}

      onMouseDown={(e) => e.preventDefault()}
      onClick={onApply}
    >
      {children}
    </Button>

  )
}

function ToolbarSeparator() {
  return <div className="mx-1 h-6 w-px shrink-0 bg-border" aria-hidden />
}

export function MarkdownEditor({ id, value, onChange, placeholder, disabled }: MarkdownEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [mode, setMode] = useState<"write" | "preview">("write")
  const [sel, setSel] = useState({ start: 0, end: 0 })

  const applyTransform = (transform: (value: string, sel: { start: number; end: number }) => TransformResult) => {
    const ta = textareaRef.current
    const current = ta?.value ?? value
    const sel = {
      start: ta?.selectionStart ?? current.length,
      end: ta?.selectionEnd ?? current.length,
    }
    const result = transform(current, sel)
    onChange(result.value)
    setSel({ start: result.start, end: result.end })
    requestAnimationFrame(() => {
      const el = textareaRef.current
      if (!el) return
      el.focus()
      el.setSelectionRange(result.start, result.end)
    })
  }

  const wrap = (prefix: string, suffix: string, placeholderText: string) => () =>
    applyTransform((v, sel) => applyWrap(v, sel, prefix, suffix, placeholderText))

  return (
    <div className="overflow-hidden rounded-md border border-input bg-background shadow-sm focus-within:ring-1 focus-within:ring-ring">

      <div
        className="flex flex-wrap items-center gap-0.5 border-b bg-muted/40 p-1.5"
        role="toolbar"
        aria-label="Instrumente de formatare"
      >
        <ToolbarButton label="Îngroșat (bold)" onApply={wrap("**", "**", "text îngroșat")} disabled={disabled} active={isWrapped(value, sel, "**", "**")}>
          <Bold className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton label="Înclinat (italic)" onApply={wrap("*", "*", "text înclinat")} disabled={disabled} active={isWrapped(value, sel, "*", "*")}>
          <Italic className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton label="Tăiat (strikethrough)" onApply={wrap("~~", "~~", "text tăiat")} disabled={disabled} active={isWrapped(value, sel, "~~", "~~")}>
          <Strikethrough className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton label="Subliniat (underline)" onApply={wrap("<u>", "</u>", "text subliniat")} disabled={disabled} active={isWrapped(value, sel, "<u>", "</u>")}>
          <Underline className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarSeparator />

        <ToolbarButton label="Titlu mare (H1)" onApply={() => applyTransform((v, s) => applyHeading(v, s, 1))} disabled={disabled}>
          <Heading1 className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton label="Titlu mediu (H2)" onApply={() => applyTransform((v, s) => applyHeading(v, s, 2))} disabled={disabled}>
          <Heading2 className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton label="Titlu mic (H3)" onApply={() => applyTransform((v, s) => applyHeading(v, s, 3))} disabled={disabled}>
          <Heading3 className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarSeparator />

        <ToolbarButton label="Listă cu puncte" onApply={() => applyTransform(applyBulletList)} disabled={disabled}>
          <List className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton label="Listă numerotată" onApply={() => applyTransform(applyNumberedList)} disabled={disabled}>
          <ListOrdered className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton label="Listă de verificare" onApply={() => applyTransform(applyChecklist)} disabled={disabled}>
          <ListTodo className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton label="Citat" onApply={() => applyTransform(applyQuote)} disabled={disabled}>
          <Quote className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarSeparator />

        <ToolbarButton label="Cod pe rând" onApply={wrap("`", "`", "cod")} disabled={disabled} active={isWrapped(value, sel, "`", "`")}>
          <Code className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton label="Bloc de cod" onApply={() => applyTransform(applyCodeBlock)} disabled={disabled}>
          <CodeXml className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton label="Link" onApply={() => applyTransform(applyLink)} disabled={disabled}>
          <Link2 className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton label="Imagine" onApply={() => applyTransform(applyImage)} disabled={disabled}>
          <ImageIcon className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton label="Tabel" onApply={() => applyTransform(applyTable)} disabled={disabled}>
          <Table className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton label="Linie separatoare" onApply={() => applyTransform(applyHorizontalRule)} disabled={disabled}>
          <SeparatorHorizontal className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarSeparator />

        <ToolbarButton
          label="Aliniază la stânga"
          onApply={() => applyTransform((v, s) => applyAlign(v, s, "left"))}
          disabled={disabled}
        >
          <AlignLeft className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          label="Centrează"
          onApply={() => applyTransform((v, s) => applyAlign(v, s, "center"))}
          disabled={disabled}
        >
          <AlignCenter className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarButton
          label="Aliniază la dreapta"
          onApply={() => applyTransform((v, s) => applyAlign(v, s, "right"))}
          disabled={disabled}
        >
          <AlignRight className="h-4 w-4" />
        </ToolbarButton>

        <div className="ml-auto flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={cn("h-8 gap-1.5 px-2.5 text-xs", mode === "write" && "bg-accent text-accent-foreground")}
            aria-pressed={mode === "write"}
            disabled={disabled}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setMode("write")}
          >
            <PenLine className="h-3.5 w-3.5" />
            Scrie
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={cn("h-8 gap-1.5 px-2.5 text-xs", mode === "preview" && "bg-accent text-accent-foreground")}
            aria-pressed={mode === "preview"}
            disabled={disabled}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setMode("preview")}
          >
            <Eye className="h-3.5 w-3.5" />
            Previzualizare
          </Button>

        </div>

      </div>

      {mode === "write" ? (
        <Textarea
          id={id}
          ref={textareaRef}
          placeholder={placeholder}
          className="min-h-[300px] resize-y border-0 font-mono text-sm shadow-none focus-visible:ring-0"
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          onSelect={(e) =>
            setSel({
              start: e.currentTarget.selectionStart ?? 0,
              end: e.currentTarget.selectionEnd ?? 0,
            })
          }
        />
      ) : (
        <div className="max-h-[480px] min-h-[300px] overflow-y-auto p-4">
          {value.trim() ? (
            <MarkdownPreview content={value} />
          ) : (
            <p className="text-sm text-muted-foreground">
              Nimic de previzualizat încă — scrie conținutul în fila „Scrie”.
            </p>

          )}
        </div>

      )}
    </div>

  )
}
