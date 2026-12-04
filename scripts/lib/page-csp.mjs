import { createHash } from "node:crypto"

function httpsOrigin(value) {
  if (!value) return undefined
  try {
    const url = new URL(value)
    return url.protocol === "https:" ? url.origin : undefined
  } catch {
    return undefined
  }
}

export function analyticsCsp() {
  const posthogOrigin = httpsOrigin(process.env.NEXT_PUBLIC_IPOF_POSTHOG_HOST)
  const posthog = Boolean(process.env.NEXT_PUBLIC_IPOF_POSTHOG_KEY?.trim() && posthogOrigin)
  const ga4 = /^G-[A-Z0-9]+$/.test(process.env.NEXT_PUBLIC_IPOF_GA4_MEASUREMENT_ID?.trim() ?? "")
  return {
    posthog,
    ga4,
    scriptOrigins: ga4 ? ["https://www.googletagmanager.com"] : [],
    connectOrigins: [
      ...(ga4 ? ["https://www.google-analytics.com", "https://region1.google-analytics.com"] : []),
      ...(posthog ? [posthogOrigin] : []),
    ],
  }
}

export function pageCsp(html, { frameAncestors, analytics }) {
  const inlineScripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)]
    .map((match) => match[1])
    .filter(Boolean)
  const hashes = [...new Set(inlineScripts.map((script) =>
    `'sha256-${createHash("sha256").update(script).digest("base64")}'`
  ))].sort()

  return [
    "default-src 'self'",
    ["script-src 'self'", ...analytics.scriptOrigins, ...hashes].join(" "),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "media-src 'self'",
    "frame-src 'self' https://estream.lancaster.ac.uk",
    "font-src 'self' data:",
    ["connect-src 'self'", ...analytics.connectOrigins].join(" "),
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    `frame-ancestors ${frameAncestors}`,
  ].join("; ")
}
