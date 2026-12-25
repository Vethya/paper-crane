// Template tags that lay out generated LaTeX. User text passes through them,
// so each step must take time in proportion to the length of the text. A
// pattern such as /\s+$/ does not: on a long run of spaces it retries from
// every space.

/** Removes the smallest indentation that the lines share. */
function dedent(text: string): string {
  let indent = Infinity
  // This pattern cannot fail, so each run of whitespace is read only once.
  for (const { 0: run, index } of text.matchAll(/^[^\S\n]*/gm)) {
    const next = text[index + run.length]
    const isBlankLine = next === undefined || next === '\n'
    if (!isBlankLine) indent = Math.min(indent, run.length)
  }
  if (indent === 0 || indent === Infinity) return text
  return text.replace(new RegExp(`^.{${indent}}`, 'gm'), '')
}

function layout(
  strings: TemplateStringsArray,
  values: unknown[],
  toText: (value: unknown, before: string) => string
): string {
  let text = strings[0]
  values.forEach((value, i) => {
    text += toText(value, text) + strings[i + 1]
  })
  return dedent(text).trim()
}

function isPrintable(value: unknown): boolean {
  return value != null && !Number.isNaN(value) && typeof value !== 'boolean'
}

// Puts each item of a list, or each line of a text, on a line of its own with
// the indentation of the first one. After other text they stay on one line.
function printList(value: unknown, before: string): string {
  const items =
    typeof value === 'string' && value.includes('\n')
      ? value.split('\n')
      : value
  if (!Array.isArray(items)) return isPrintable(items) ? String(items) : ''

  const space = before.slice(before.trimEnd().length)
  const indent = space.slice(Math.max(space.lastIndexOf('\n'), 0))
  const separator = indent === '' || indent === '\n' ? ' ' : indent
  return items.filter(isPrintable).join(separator)
}

/** Fills in the values as they are and removes the shared indentation. */
export function stripIndent(
  strings: TemplateStringsArray,
  ...values: unknown[]
): string {
  return layout(strings, values, String)
}

/** Like stripIndent, but prints lists line by line and skips empty values. */
export function source(
  strings: TemplateStringsArray,
  ...values: unknown[]
): string {
  return layout(strings, values, printList)
}
