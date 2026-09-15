
export const markdownTableComponents = {
  table: ({ children }: { children?: React.ReactNode }) => (
    <div className="my-4 overflow-x-auto rounded-lg border border-border">
      <table className="w-full border-collapse text-sm">{children}</table>

    </div>

  ),
  thead: ({ children }: { children?: React.ReactNode }) => (
    <thead className="bg-muted/60">{children}</thead>

  ),
  tbody: ({ children }: { children?: React.ReactNode }) => <tbody>{children}</tbody>,

  tr: ({ children }: { children?: React.ReactNode }) => (
    <tr className="border-b border-border/60 last:border-b-0">{children}</tr>

  ),
  th: ({ children }: { children?: React.ReactNode }) => (
    <th className="px-3 py-2 text-left font-semibold text-foreground align-top">{children}</th>

  ),
  td: ({ children }: { children?: React.ReactNode }) => (
    <td className="px-3 py-2 align-top text-foreground/90">{children}</td>

  ),
}
