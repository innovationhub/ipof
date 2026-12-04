export function createToolkitPaths(configuredBasePath: string) {
  const basePath = configuredBasePath.replace(/\/+$/, "")

  function withToolkitBasePath(value: string) {
    if (
      !value.startsWith("/") ||
      value.startsWith("//") ||
      value === basePath ||
      value.startsWith(`${basePath}/`)
    ) {
      return value
    }
    return `${basePath}${value}`
  }

  function prefixToolkitHtml(html: string) {
    if (!basePath) return html
    return html.replace(
      /\b(href|src)="(\/(?!\/)[^"]*)"/gi,
      (_match, attribute: string, value: string) =>
        `${attribute}="${withToolkitBasePath(value)}"`
    )
  }

  return { prefixToolkitHtml, withToolkitBasePath }
}

export const { prefixToolkitHtml, withToolkitBasePath } = createToolkitPaths(
  process.env.NEXT_PUBLIC_IPOF_BASE_PATH ?? ""
)
