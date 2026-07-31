import { modules } from "@/content/course"

const toolkitOrigin = "https://toolkit.local"

export function safeModuleReturnPath(value: string | null | undefined) {
  if (!value || value.length > 512) return undefined

  try {
    const url = new URL(value, toolkitOrigin)
    if (url.origin !== toolkitOrigin || url.hash) return undefined
    const match = url.pathname.match(/^\/modules\/([a-z0-9-]+)\/?$/)
    if (!match) return undefined
    if ([...url.searchParams.keys()].some((key) => key !== "step")) return undefined

    const courseModule = modules.find((module) => module.slug === match[1])
    if (!courseModule) return undefined

    const step = url.searchParams.get("step")
    if (step !== null && !/^[1-9]\d*$/.test(step)) return undefined
    if (step !== null && Number(step) > courseModule.steps.length) return undefined

    return `${url.pathname.replace(/\/$/, "")}${url.search}`
  } catch {
    return undefined
  }
}

export function glossaryHref(returnPath: string) {
  return `/glossary?returnTo=${encodeURIComponent(returnPath)}`
}
