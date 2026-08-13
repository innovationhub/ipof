import type { CourseStep } from "@/content/course"

export const REFLECTION_DOWNLOAD_TITLE = "Mental Health Forum Moderator Training Toolkit"

type ReflectionPrompt = NonNullable<CourseStep["prompts"]>[number]
export type ReflectionDownloadFormat = "txt" | "pdf"

export const reflectionDownloadFormats: {
  value: ReflectionDownloadFormat
  label: string
  extension: string
  mimeType: string
}[] = [
  {
    value: "txt",
    label: "Plain text (.txt)",
    extension: "txt",
    mimeType: "text/plain;charset=utf-8",
  },
  {
    value: "pdf",
    label: "PDF (.pdf)",
    extension: "pdf",
    mimeType: "application/pdf",
  },
]

export function reflectionKey(moduleSlug: string, stepId: string, promptId: string) {
  return `${moduleSlug}:${stepId}:${promptId}`
}

type FormatReflectionDownloadOptions = {
  moduleTitle: string
  stepTitle: string
  prompts: readonly ReflectionPrompt[]
  reflectionDrafts: Record<string, string>
  moduleSlug: string
  stepId: string
}

function reflectionAnswers({
  prompts,
  reflectionDrafts,
  moduleSlug,
  stepId,
}: FormatReflectionDownloadOptions) {
  return prompts.map((prompt, index) => ({
    label: `Prompt ${index + 1}`,
    prompt: prompt.prompt,
    answer:
      reflectionDrafts[reflectionKey(moduleSlug, stepId, prompt.id)]?.trim() ||
      "Not answered",
  }))
}

export function formatReflectionDownload(options: FormatReflectionDownloadOptions) {
  const answers = reflectionAnswers(options)
    .map(({ label, prompt, answer }) => [label, prompt, "", answer].join("\n"))
    .join("\n\n---\n\n")

  return [
    REFLECTION_DOWNLOAD_TITLE,
    `Topic: ${options.moduleTitle}`,
    `Reflection: ${options.stepTitle}`,
    "",
    answers,
    "",
    "This file was downloaded from this browser. The toolkit does not add your name.",
  ].join("\n")
}

function pdfSafeText(value: string) {
  return value
    .replace(/[^\t\n\r -~]/g, "?")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
}

function wrapPdfLine(line: string, maxLength = 88) {
  if (line.length <= maxLength) return [line]

  const wrapped: string[] = []
  let current = ""
  for (const word of line.split(/\s+/)) {
    if (!word) continue
    const next = current ? `${current} ${word}` : word
    if (next.length > maxLength && current) {
      wrapped.push(current)
      current = word
    } else {
      current = next
    }
  }
  if (current) wrapped.push(current)
  return wrapped.length ? wrapped : [line]
}

function chunkLines(lines: string[], size: number) {
  const chunks: string[][] = []
  for (let index = 0; index < lines.length; index += size) {
    chunks.push(lines.slice(index, index + size))
  }
  return chunks.length ? chunks : [[]]
}

function formatReflectionPdf(options: FormatReflectionDownloadOptions) {
  const lines = formatReflectionDownload(options)
    .split("\n")
    .flatMap((line) => wrapPdfLine(line))
  const pages = chunkLines(lines, 48)
  const pageIds = pages.map((_, index) => 4 + index * 2)
  const contentIds = pages.map((_, index) => 5 + index * 2)
  const objects: string[] = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ]

  for (const [index, pageLines] of pages.entries()) {
    const content = [
      "BT",
      "/F1 11 Tf",
      "50 790 Td",
      "14 TL",
      ...pageLines.map((line) => `(${pdfSafeText(line)}) Tj T*`),
      "ET",
    ].join("\n")

    objects[pageIds[index] - 1] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentIds[index]} 0 R >>`
    objects[contentIds[index] - 1] =
      `<< /Length ${content.length} >>\nstream\n${content}\nendstream`
  }

  const bodyParts: string[] = []
  const offsets = [0]
  let length = "%PDF-1.4\n".length
  for (const [index, object] of objects.entries()) {
    offsets.push(length)
    const part = `${index + 1} 0 obj\n${object}\nendobj\n`
    bodyParts.push(part)
    length += part.length
  }

  const xrefOffset = length
  const xref = [
    "xref",
    `0 ${objects.length + 1}`,
    "0000000000 65535 f ",
    ...offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n `),
  ].join("\n")
  const trailer = [
    "trailer",
    `<< /Size ${objects.length + 1} /Root 1 0 R >>`,
    "startxref",
    String(xrefOffset),
    "%%EOF",
  ].join("\n")

  return `%PDF-1.4\n${bodyParts.join("")}${xref}\n${trailer}`
}

export function formatReflectionFile(
  options: FormatReflectionDownloadOptions,
  format: ReflectionDownloadFormat
) {
  if (format === "pdf") return formatReflectionPdf(options)
  return formatReflectionDownload(options)
}
