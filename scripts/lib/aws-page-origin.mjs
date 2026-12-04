import { readFileSync } from "node:fs"

import { handler as openNextHandler } from "./index.mjs"
import { errorPageCsp } from "./ipof-page-csp.mjs"

const { pages, notFound, fallback, options } = JSON.parse(
  readFileSync(new URL("./ipof-page-policies.json", import.meta.url), "utf8")
)

export async function handler(event, context) {
  const response = await openNextHandler(event, context)
  const headers = response.headers ??= {}
  const contentType = Object.entries(headers).find(([name]) =>
    name.toLowerCase() === "content-type"
  )?.[1]

  if (contentType?.startsWith("text/html")) {
    const route = event.rawPath?.replace(/\/+$/, "") || "/"
    headers["content-security-policy"] =
      response.statusCode >= 500
        ? errorPageCsp(response, options)
        : (response.statusCode === 404 ? notFound : pages[route]) ?? fallback
  }
  headers["strict-transport-security"] = "max-age=31536000"
  headers["x-content-type-options"] = "nosniff"
  headers["referrer-policy"] = "strict-origin-when-cross-origin"

  return response
}
