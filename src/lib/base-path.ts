const configuredBasePath = process.env.NEXT_PUBLIC_IPOF_BASE_PATH ?? ""

export const toolkitBasePath =
  configuredBasePath === "/"
    ? ""
    : configuredBasePath.replace(/\/+$/, "")

export function withToolkitBasePath(value: string) {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    (toolkitBasePath && value.startsWith(`${toolkitBasePath}/`))
  ) {
    return value
  }
  return `${toolkitBasePath}${value}`
}

export function prefixToolkitHtml(html: string) {
  if (!toolkitBasePath) return html
  return html.replace(
    /\b(href|src)="(\/(?!\/)[^"]*)"/gi,
    (_match, attribute: string, value: string) =>
      `${attribute}="${withToolkitBasePath(value)}"`
  )
}
