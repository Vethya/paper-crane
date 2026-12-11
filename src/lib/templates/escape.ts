// Escaping for user text placed in generated LaTeX.

const TEXT_ESCAPES: Record<string, string> = {
  '\\': '\\textbackslash{}',
  '{': '\\{',
  '}': '\\}',
  '&': '\\&',
  '%': '\\%',
  $: '\\$',
  '#': '\\#',
  _: '\\_',
  '^': '\\textasciicircum{}',
  '~': '\\textasciitilde{}'
}

// Characters that are not valid raw in a URL get percent-encoded. The rest
// are escaped the way hyperref expects inside a \href target. The % of a
// percent-encoding is escaped too: templates often put \href inside another
// command's argument, where a raw % would start a comment.
const URL_ESCAPES: Record<string, string> = {
  '\\': '\\%5C',
  '{': '\\%7B',
  '}': '\\%7D',
  '^': '\\%5E',
  '~': '\\%7E',
  ' ': '\\%20',
  '%': '\\%',
  '#': '\\#',
  '&': '\\&'
}

// One pass, so the braces in \textbackslash{} are not escaped again.
export function esc(str: string): string
export function esc(str: string | undefined): string | undefined
export function esc(str: string | undefined): string | undefined {
  return str?.replace(/[\\{}&%$#_^~]/g, (char) => TEXT_ESCAPES[char])
}

export function escUrl(url: string): string {
  return url.replace(/[\\{}^~ %#&]/g, (char) => URL_ESCAPES[char])
}

// A link to url. Its visible text is the URL itself unless text is given.
export function href(url: string, text = url): string {
  return `\\href{${escUrl(url)}}{${esc(text)}}`
}

export type BoldSegment = { bold: boolean; text: string }

// Non-empty **pairs** on one line. A newline or an empty **** stays literal.
export function splitBold(text: string): BoldSegment[] {
  const parts: BoldSegment[] = []
  const pattern = /\*\*([^\n]+?)\*\*/g
  let cursor = 0

  for (const match of text.matchAll(pattern)) {
    const index = match.index ?? 0
    if (index > cursor) {
      parts.push({ bold: false, text: text.slice(cursor, index) })
    }
    parts.push({ bold: true, text: match[1] })
    cursor = index + match[0].length
  }

  if (cursor < text.length) {
    parts.push({ bold: false, text: text.slice(cursor) })
  }

  return parts
}

// Must run on text esc() already returned. This inserts \textbf{...}, and
// running esc() afterwards would turn that into \textbackslash{}textbf\{...\}.
export function boldify(escaped: string): string {
  return splitBold(escaped)
    .map((part) => (part.bold ? `\\textbf{${part.text}}` : part.text))
    .join('')
}

// Uppercase escaped text without changing the names of LaTeX commands, so
// \textbackslash{} does not become the undefined \TEXTBACKSLASH{}.
export function upper(escaped: string): string {
  return escaped.replace(/\\[a-zA-Z]+|[^\\]+/g, (part) =>
    part.startsWith('\\') ? part : part.toUpperCase()
  )
}
