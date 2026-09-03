import { modules } from "@/content/course"

const toolkitOrigin = "https://toolkit.local"

export function safeModuleReturnPath(value: string | null | undefined) {
  if (!value || value.length > 512) return undefined

  try {
    const url = new URL(value, toolkitOrigin)
    if (url.origin !== toolkitOrigin || url.hash || url.search) return undefined
    const match = url.pathname.match(/^\/modules\/([a-z0-9-]+)(?:\/([1-9]\d*))?\/?$/)
    if (!match) return undefined

    const courseModule = modules.find((module) => module.slug === match[1])
    if (!courseModule) return undefined

    const step = match[2]
    if (step !== undefined && Number(step) > courseModule.steps.length) return undefined

    return url.pathname.replace(/\/$/, "")
  } catch {
    return undefined
  }
}

export function glossaryHref(returnPath: string) {
  return `/glossary?returnTo=${encodeURIComponent(returnPath)}`
}
