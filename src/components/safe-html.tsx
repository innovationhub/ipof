import { cn } from "@/lib/utils"
import { prefixToolkitHtml } from "@/lib/base-path"

type SafeHtmlProps = {
  html?: string
  className?: string
}

const trailingStandaloneImageParagraph =
  /(?:\s*<p>\s*(?:<br\s*\/?>\s*)*<img\b[^>]*>\s*(?:<br\s*\/?>\s*)*<\/p>\s*)$/i

function normalizeMigratedHtml(html: string) {
  return html
    .replace(/<p>\s*(?:<span[^>]*>\s*<\/span>\s*)+<\/p>/gi, "")
    .replace(/<p>\s*(?:&nbsp;|\u00a0|\s|<br\s*\/?>)*<\/p>/gi, "")
    .replace(
      /(?:\s*<p>\s*-\s*([\s\S]*?)<\/p>)+/gi,
      (match) => {
        const items = [...match.matchAll(/<p>\s*-\s*([\s\S]*?)<\/p>/gi)]
          .map((item) => item[1]?.trim())
          .filter(Boolean)

        if (items.length === 0) return match
        return `<ul>${items.map((item) => `<li>${item}</li>`).join("")}</ul>`
      }
    )
    .replace(/<p>\s*(?:<br\s*\/?>\s*)+/gi, "<p>")
    .replace(/(?:<br\s*\/?>\s*){2,}/gi, "</p><p>")
    .replace(/(?:<br\s*\/?>\s*)+(?:&nbsp;|\u00a0)\s*/gi, "")
    .replace(/(?:&nbsp;|\u00a0)\s*(?:<br\s*\/?>\s*)+/gi, " ")
    .replace(/<li>([\s\S]*?)(?:<br\s*\/?>\s*(?:&nbsp;|\u00a0)\s*)+<\/li>/gi, "<li>$1</li>")
    .replace(/<p>\s*(?:&nbsp;|\u00a0|\s|<br\s*\/?>)*<\/p>/gi, "")
}

function splitTrailingImage(html: string) {
  const match = html.match(trailingStandaloneImageParagraph)
  if (!match?.index) return null

  const copyHtml = html.slice(0, match.index).trim()
  const imageHtml = match[0].trim()
  if (!copyHtml) return null

  return { copyHtml, imageHtml }
}

export function SafeHtml({ html, className }: SafeHtmlProps) {
  if (!html) return null
  const normalizedHtml = normalizeMigratedHtml(html)

  const trailingImage = splitTrailingImage(normalizedHtml)
  if (trailingImage) {
    return (
      <div className={cn("course-prose course-prose-with-aside-image", className)}>
        <div
          className="course-prose-copy"
          dangerouslySetInnerHTML={{
            __html: prefixToolkitHtml(trailingImage.copyHtml),
          }}
        />
        <div
          className="course-prose-aside-image"
          dangerouslySetInnerHTML={{
            __html: prefixToolkitHtml(trailingImage.imageHtml),
          }}
        />
      </div>
    )
  }

  return (
    <div
      className={cn("course-prose", className)}
      dangerouslySetInnerHTML={{ __html: prefixToolkitHtml(normalizedHtml) }}
    />
  )
}
