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

type AnalyticsContextValue = {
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
  track: () => undefined,
})

function validConsent(value: unknown): value is AnalyticsConsent {
  return value === "granted" || value === "denied"
}

export function AnalyticsProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [client] = React.useState(() => {
    const configuration = analyticsConfiguration()
    return new AnalyticsClient(
      configuredAnalyticsProviders(configuration),
      typeof window === "undefined" ? undefined : window.sessionStorage,
      configuration.consentRequired ? "denied" : "granted"
    )
  })

  React.useEffect(() => {
    window.ipofAnalytics = {
      getConsent: () => client.getConsent(),
      setConsent: (consent) => client.setConsent(consent),
    }
    function updateConsent(event: Event) {
      const consent = (event as CustomEvent<unknown>).detail
      if (validConsent(consent)) void client.setConsent(consent)
    }
    window.addEventListener(ANALYTICS_CONSENT_EVENT, updateConsent)
    if (client.getConsent() === "granted") void client.setConsent("granted")

    return () => {
      window.removeEventListener(ANALYTICS_CONSENT_EVENT, updateConsent)
      delete window.ipofAnalytics
    }
  }, [client])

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
      track: (event, properties, dedupeKey) =>
        client.track(event, properties, dedupeKey),
    }),
    [client]
  )

  return <AnalyticsContext.Provider value={value}>{children}</AnalyticsContext.Provider>
}

export function useAnalytics() {
  return React.useContext(AnalyticsContext)
}
