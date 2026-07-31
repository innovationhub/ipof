import { cn } from "@/lib/utils"
import { prefixToolkitHtml } from "@/lib/base-path"

type SafeHtmlProps = {
  html?: string
  className?: string
}

export function SafeHtml({ html, className }: SafeHtmlProps) {
  if (!html) return null

  return (
    <div
      className={cn("course-prose", className)}
      dangerouslySetInnerHTML={{ __html: prefixToolkitHtml(html) }}
    />
  )
}
