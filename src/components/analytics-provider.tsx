"use client"

import * as React from "react"
import { usePathname } from "next/navigation"

import {
  ANALYTICS_CONSENT_EVENT,
  AnalyticsClient,
  type AnalyticsConsent,
  type AnalyticsEventMap,
  type AnalyticsEventName,
} from "@/lib/analytics"
import {
  analyticsConfiguration,
  configuredAnalyticsProviders,
} from "@/lib/analytics-providers"
import { readAnalyticsConsent, saveAnalyticsConsent } from "@/lib/analytics-consent"
import { browserTracingConsent } from "@/lib/sentry-browser-consent"

type AnalyticsContextValue = {
  enabled: boolean
  consentOwner: "host" | "toolkit"
  consent: AnalyticsConsent
  consentReady: boolean
  hasConsentChoice: boolean
  setConsent: (consent: AnalyticsConsent) => Promise<void>
  track: <K extends Exclude<AnalyticsEventName, "analytics_error">>(
    event: K,
    properties: AnalyticsEventMap[K],
    dedupeKey?: string
  ) => void
}

declare global {
  interface Window {
    ipofAnalytics?: {
      getConsent: () => AnalyticsConsent
      setConsent: (consent: AnalyticsConsent) => Promise<void>
    }
  }
}

const AnalyticsContext = React.createContext<AnalyticsContextValue>({
  enabled: false,
  consentOwner: "host",
  consent: "denied",
  consentReady: false,
  hasConsentChoice: false,
  setConsent: async () => undefined,
  track: () => undefined,
})

function validConsent(value: unknown): value is AnalyticsConsent {
  return value === "granted" || value === "denied"
}

function sessionStorageIfAvailable() {
  try {
    return typeof window === "undefined" ? undefined : window.sessionStorage
  } catch {
    return undefined
  }
}

export function AnalyticsProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [configuration] = React.useState(analyticsConfiguration)
  const [client] = React.useState(() => {
    return new AnalyticsClient(
      configuredAnalyticsProviders(configuration),
      sessionStorageIfAvailable(),
      configuration.consentRequired ? "denied" : "granted"
    )
  })
  const [consent, setConsentState] = React.useState(client.getConsent())
  const [consentReady, setConsentReady] = React.useState(false)
  const [hasConsentChoice, setHasConsentChoice] = React.useState(false)
  const setConsent = React.useCallback(async (value: AnalyticsConsent) => {
    if (!validConsent(value)) return
    browserTracingConsent.setConsent(value)
    if (configuration.consentOwner === "toolkit") {
      try { saveAnalyticsConsent(window.localStorage, value) } catch { /* Storage may be disabled. */ }
      setHasConsentChoice(true)
    }
    setConsentState(value)
    await client.setConsent(value)
  }, [client, configuration.consentOwner])

  React.useEffect(() => {
    window.ipofAnalytics = {
      getConsent: () => client.getConsent(),
      setConsent,
    }
    function updateConsent(event: Event) {
      const consent = (event as CustomEvent<unknown>).detail
      if (validConsent(consent)) void setConsent(consent)
    }
    window.addEventListener(ANALYTICS_CONSENT_EVENT, updateConsent)
    let initialConsent = client.getConsent()
    let saved: AnalyticsConsent | null = null
    if (configuration.consentOwner === "toolkit") {
      try { saved = readAnalyticsConsent(window.localStorage) } catch { /* Storage may be disabled. */ }
      if (saved) initialConsent = saved
    }
    let active = true
    browserTracingConsent.setConsent(initialConsent)
    void client.setConsent(initialConsent).then(() => {
      if (!active) return
      setHasConsentChoice(Boolean(saved))
      setConsentState(client.getConsent())
      setConsentReady(true)
    })

    return () => {
      active = false
      window.removeEventListener(ANALYTICS_CONSENT_EVENT, updateConsent)
      delete window.ipofAnalytics
    }
  }, [client, configuration.consentOwner, setConsent])

  React.useEffect(() => {
    client.track("toolkit_view", {}, "toolkit-view")
    const normalisedPathname =
      pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname
    const moduleMatch = normalisedPathname.match(/^\/modules\/([^/]+)/)
    if (moduleMatch) {
      client.track(
        "module_view",
        { moduleId: moduleMatch[1] },
        `module-view:${moduleMatch[1]}`
      )
    }
    if (normalisedPathname === "/quiz") {
      client.track("quiz_start", {}, "quiz-start")
    }
  }, [client, pathname])

  const value = React.useMemo<AnalyticsContextValue>(
    () => ({
      enabled: Boolean(configuration.ga4 || configuration.posthog),
      consentOwner: configuration.consentOwner,
      consent,
      consentReady,
      hasConsentChoice,
      setConsent,
      track: (event, properties, dedupeKey) =>
        client.track(event, properties, dedupeKey),
    }),
    [client, configuration, consent, consentReady, hasConsentChoice, setConsent]
  )

  return <AnalyticsContext.Provider value={value}>{children}</AnalyticsContext.Provider>
}

export function useAnalytics() {
  return React.useContext(AnalyticsContext)
}
