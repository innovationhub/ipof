import type { AnalyticsConsent } from "@/lib/analytics"

export const ANALYTICS_CONSENT_STORAGE_KEY = "ipof:analytics-consent:v1"

export function readAnalyticsConsent(storage: Pick<Storage, "getItem">): AnalyticsConsent | null {
  try {
    const value = storage.getItem(ANALYTICS_CONSENT_STORAGE_KEY)
    return value === "granted" || value === "denied" ? value : null
  } catch {
    return null
  }
}

export function saveAnalyticsConsent(storage: Pick<Storage, "setItem">, consent: AnalyticsConsent) {
  try {
    storage.setItem(ANALYTICS_CONSENT_STORAGE_KEY, consent)
  } catch {
    // The current visit still honours the choice when storage is unavailable.
  }
}
