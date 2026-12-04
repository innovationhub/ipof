import type { PostHog } from "posthog-js"

import type {
  AnalyticsEnvelope,
  AnalyticsProvider,
  AnalyticsProviderName,
} from "@/lib/analytics"

type DataLayerEntry = ArrayLike<unknown>

declare global {
  interface Window {
    dataLayer?: DataLayerEntry[]
    gtag?: (...arguments_: unknown[]) => void
    [key: `ga-disable-${string}`]: boolean | undefined
  }
}

export type AnalyticsConfiguration = {
  consentRequired: boolean
  consentOwner: "host" | "toolkit"
  posthog?: {
    key: string
    host: string
  }
  ga4?: {
    measurementId: string
  }
}

function validHttpsUrl(value?: string) {
  if (!value) return undefined
  try {
    const url = new URL(value)
    return url.protocol === "https:" ? url.origin : undefined
  } catch {
    return undefined
  }
}

export function analyticsConfiguration(): AnalyticsConfiguration {
  const posthogKey = process.env.NEXT_PUBLIC_IPOF_POSTHOG_KEY?.trim()
  const posthogHost = validHttpsUrl(process.env.NEXT_PUBLIC_IPOF_POSTHOG_HOST)
  const measurementId = process.env.NEXT_PUBLIC_IPOF_GA4_MEASUREMENT_ID?.trim()
  return {
    consentRequired:
      process.env.NEXT_PUBLIC_IPOF_ANALYTICS_CONSENT_MODE !== "not-required",
    consentOwner:
      process.env.NEXT_PUBLIC_IPOF_ANALYTICS_CONSENT_OWNER === "toolkit" ? "toolkit" : "host",
    ...(posthogKey && posthogHost
      ? { posthog: { key: posthogKey, host: posthogHost } }
      : {}),
    ...(measurementId && /^G-[A-Z0-9]+$/.test(measurementId)
      ? { ga4: { measurementId } }
      : {}),
  }
}

function loadScript(id: string, source: string) {
  const existing = document.getElementById(id) as HTMLScriptElement | null
  if (existing?.dataset.loaded === "true") return Promise.resolve()
  if (existing) existing.remove()

  return new Promise<void>((resolve, reject) => {
    const script = document.createElement("script")
    script.id = id
    script.async = true
    script.src = source
    script.addEventListener("load", () => {
      script.dataset.loaded = "true"
      resolve()
    })
    script.addEventListener("error", () => reject(new Error("analytics script unavailable")))
    document.head.append(script)
  })
}

function googleConsent(state: "granted" | "denied", command: "default" | "update" = "update") {
  window.gtag?.("consent", command, {
    analytics_storage: state,
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  })
}

function googlePageContext() {
  const location = new URL(window.location.href)
  let referrer = ""
  try { if (document.referrer) referrer = new URL(document.referrer).origin } catch { /* Ignore malformed referrers. */ }
  return { page_location: `${location.origin}${location.pathname}`, page_referrer: referrer }
}

export function createGa4Provider(measurementId: string): AnalyticsProvider {
  let loaded = false
  let permitted = false
  return {
    name: "ga4",
    async enable() {
      permitted = true
      window.dataLayer ??= []
      window.gtag ??= function gtag() {
        // Google's command queue expects the Arguments object, not a rest array.
        // eslint-disable-next-line prefer-rest-params
        window.dataLayer?.push(arguments)
      }
      googleConsent("denied", "default")
      window[`ga-disable-${measurementId}`] = false
      if (!loaded) {
        const privacySettings = {
          ...googlePageContext(),
          send_page_view: false,
          allow_google_signals: false,
          allow_ad_personalization_signals: false,
          allow_user_provided_data: false,
          allow_enhanced_conversions: false,
        }
        // Upgraded Google tag containers can configure the destination on `js`.
        // Set global restrictions first so that initial configuration inherits them.
        window.gtag("set", privacySettings)
        window.gtag("js", new Date())
        window.gtag("config", measurementId, privacySettings)
        await loadScript(
          "ipof-ga4-script",
          `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`
        )
        loaded = true
      }
      if (permitted) googleConsent("granted")
    },
    capture(envelope) {
      window.gtag?.("event", envelope.event, { ...googlePageContext(), ...envelope.properties })
    },
    disable() {
      permitted = false
      window[`ga-disable-${measurementId}`] = true
      googleConsent("denied")
    },
  }
}

export function createPostHogProvider(key: string, host: string): AnalyticsProvider {
  let instance: PostHog | undefined
  return {
    name: "posthog",
    async enable() {
      if (!instance) {
        const posthogModule = await import("posthog-js")
        instance = posthogModule.default.init(key, {
          api_host: host,
          autocapture: false,
          capture_pageview: false,
          capture_pageleave: false,
          capture_dead_clicks: false,
          capture_exceptions: false,
          capture_performance: false,
          disable_session_recording: true,
          disable_surveys: true,
          advanced_disable_flags: true,
          person_profiles: "never",
          persistence: "memory",
          disable_persistence: true,
          mask_all_text: true,
          mask_all_element_attributes: true,
          request_batching: false,
        })
      } else {
        instance.opt_in_capturing()
      }
    },
    capture(envelope) {
      instance?.capture(envelope.event, envelope.properties)
    },
    disable() {
      instance?.opt_out_capturing()
    },
  }
}

export function configuredAnalyticsProviders(
  configuration: AnalyticsConfiguration
): AnalyticsProvider[] {
  const providers: AnalyticsProvider[] = []
  if (configuration.posthog) {
    providers.push(
      createPostHogProvider(configuration.posthog.key, configuration.posthog.host)
    )
  }
  if (configuration.ga4) {
    providers.push(createGa4Provider(configuration.ga4.measurementId))
  }
  return providers
}

export function analyticsProviderOrigins(configuration: AnalyticsConfiguration) {
  const script = configuration.ga4 ? ["https://www.googletagmanager.com"] : []
  const connect = [
    ...(configuration.ga4
      ? ["https://www.google-analytics.com", "https://region1.google-analytics.com"]
      : []),
    ...(configuration.posthog ? [configuration.posthog.host] : []),
  ]
  return { script, connect }
}

export function providerName(value: unknown): AnalyticsProviderName {
  return value === "ga4" ? "ga4" : "posthog"
}

export function analyticsEnvelopeHasOnlyAllowedProperties(envelope: AnalyticsEnvelope) {
  const allowedCommon = ["toolkitVersion", "eventTime"]
  const allowedByEvent: Record<string, string[]> = {
    toolkit_view: [],
    module_view: ["moduleId"],
    module_complete: ["moduleId", "completionCount"],
    resource_open: ["resourceId", "moduleId"],
    resource_download: ["resourceId", "moduleId"],
    quiz_start: [],
    quiz_complete: ["scoreBand", "completionCount"],
    progress_reset: ["completionCount"],
    analytics_error: ["provider", "operation", "code"],
  }
  return Object.keys(envelope.properties).every((key) =>
    [...allowedCommon, ...(allowedByEvent[envelope.event] ?? [])].includes(key)
  )
}
