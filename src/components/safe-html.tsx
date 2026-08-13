import { cn } from "@/lib/utils"
import { prefixToolkitHtml } from "@/lib/base-path"

type SafeHtmlProps = {
  html?: string
  className?: string
}

const trailingStandaloneImageParagraph =
  /(?:\s*<p>\s*(?:<br\s*\/?>\s*)*<img\b[^>]*>\s*(?:<br\s*\/?>\s*)*<\/p>\s*)$/i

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

  const trailingImage = splitTrailingImage(html)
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
      dangerouslySetInnerHTML={{ __html: prefixToolkitHtml(html) }}
    />
  )
}
