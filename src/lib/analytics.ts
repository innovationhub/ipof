import { TOOLKIT_VERSION } from "@/lib/progress"

export const ANALYTICS_CONSENT_EVENT = "ipof:analytics-consent"
export const ANALYTICS_DEDUPE_PREFIX = "ipof:analytics:event:"

export type AnalyticsConsent = "granted" | "denied"
export type AnalyticsProviderName = "posthog" | "ga4"
export type AnalyticsScoreBand = "0-2" | "3-5" | "6-8" | "9-10"

export type AnalyticsEventMap = {
  toolkit_view: Record<never, never>
  module_view: { moduleId: string }
  module_complete: { moduleId: string; completionCount: number }
  resource_open: { resourceId: string; moduleId?: string }
  resource_download: { resourceId: string; moduleId?: string }
  quiz_start: Record<never, never>
  quiz_complete: { scoreBand: AnalyticsScoreBand; completionCount: number }
  progress_reset: { completionCount: number }
  analytics_error: {
    provider: AnalyticsProviderName
    operation: "enable" | "capture" | "disable"
    code: "provider_unavailable"
  }
}

export type AnalyticsEventName = keyof AnalyticsEventMap

export type AnalyticsEnvelope<K extends AnalyticsEventName = AnalyticsEventName> = {
  event: K
  properties: AnalyticsEventMap[K] & {
    toolkitVersion: string
    eventTime: string
  }
}

export type AnalyticsProvider = {
  name: AnalyticsProviderName
  enable: () => Promise<void>
  capture: (event: AnalyticsEnvelope) => void | Promise<void>
  disable: () => void | Promise<void>
}

export type AnalyticsDedupeStore = Pick<Storage, "getItem" | "setItem">

type PendingEvent = {
  envelope: AnalyticsEnvelope
  dedupeKey?: string
}

function safeIdentifier(value: string) {
  const normalised = value.trim().toLowerCase()
  return /^[a-z0-9][a-z0-9._:-]{0,99}$/.test(normalised)
    ? normalised
    : "invalid-id"
}

function safeCount(value: number) {
  if (!Number.isFinite(value)) return 0
  return Math.min(999, Math.max(0, Math.round(value)))
}

function safeProperties<K extends AnalyticsEventName>(
  event: K,
  properties: AnalyticsEventMap[K]
): AnalyticsEventMap[K] {
  switch (event) {
    case "module_view":
      return { moduleId: safeIdentifier((properties as AnalyticsEventMap["module_view"]).moduleId) } as AnalyticsEventMap[K]
    case "module_complete": {
      const value = properties as AnalyticsEventMap["module_complete"]
      return {
        moduleId: safeIdentifier(value.moduleId),
        completionCount: safeCount(value.completionCount),
      } as AnalyticsEventMap[K]
    }
    case "resource_open":
    case "resource_download": {
      const value = properties as AnalyticsEventMap["resource_open"]
      return {
        resourceId: safeIdentifier(value.resourceId),
        ...(value.moduleId ? { moduleId: safeIdentifier(value.moduleId) } : {}),
      } as AnalyticsEventMap[K]
    }
    case "quiz_complete": {
      const value = properties as AnalyticsEventMap["quiz_complete"]
      const scoreBand: AnalyticsScoreBand = ["0-2", "3-5", "6-8", "9-10"].includes(
        value.scoreBand
      )
        ? value.scoreBand
        : "0-2"
      return {
        scoreBand,
        completionCount: safeCount(value.completionCount),
      } as AnalyticsEventMap[K]
    }
    case "progress_reset":
      return {
        completionCount: safeCount(
          (properties as AnalyticsEventMap["progress_reset"]).completionCount
        ),
      } as AnalyticsEventMap[K]
    case "analytics_error": {
      const value = properties as AnalyticsEventMap["analytics_error"]
      return {
        provider: value.provider === "ga4" ? "ga4" : "posthog",
        operation: ["enable", "capture", "disable"].includes(value.operation)
          ? value.operation
          : "capture",
        code: "provider_unavailable",
      } as AnalyticsEventMap[K]
    }
    default:
      return {} as AnalyticsEventMap[K]
  }
}

function dedupeStorageKey(key: string) {
  return `${ANALYTICS_DEDUPE_PREFIX}${safeIdentifier(key)}`
}

export function quizScoreBand(score: number): AnalyticsScoreBand {
  if (score >= 9) return "9-10"
  if (score >= 6) return "6-8"
  if (score >= 3) return "3-5"
  return "0-2"
}

export function analyticsResourceId(url: string) {
  let hash = 2166136261
  for (const character of url) {
    hash ^= character.charCodeAt(0)
    hash = Math.imul(hash, 16777619)
  }
  return `resource-${(hash >>> 0).toString(36)}`
}

export class AnalyticsClient {
  private consent: AnalyticsConsent
  private enabledProviders: AnalyticsProvider[] = []
  private pending: PendingEvent[] = []
  private inMemoryDedupe = new Set<string>()
  private enabling?: Promise<void>

  constructor(
    private providers: AnalyticsProvider[],
    private dedupeStore?: AnalyticsDedupeStore,
    initialConsent: AnalyticsConsent = "denied"
  ) {
    this.consent = initialConsent
  }

  getConsent() {
    return this.consent
  }

  async setConsent(consent: AnalyticsConsent) {
    if (consent === this.consent && (consent === "denied" || this.enabledProviders.length > 0)) {
      return
    }
    this.consent = consent

    if (consent === "denied") {
      this.pending = []
      const enabled = [...this.enabledProviders]
      this.enabledProviders = []
      await Promise.all(
        enabled.map(async (provider) => {
          try {
            await provider.disable()
          } catch {
            this.logFailure(provider.name, "disable")
          }
        })
      )
      return
    }

    if (!this.enabling) {
      this.enabling = this.enableProviders().finally(() => {
        this.enabling = undefined
      })
    }
    await this.enabling
  }

  track<K extends Exclude<AnalyticsEventName, "analytics_error">>(
    event: K,
    properties: AnalyticsEventMap[K],
    dedupeKey?: string
  ) {
    const envelope = {
      event,
      properties: {
        ...safeProperties(event, properties),
        toolkitVersion: TOOLKIT_VERSION,
        eventTime: new Date().toISOString(),
      },
    } as AnalyticsEnvelope
    const pending = { envelope, dedupeKey }

    if (this.consent !== "granted" || this.enabledProviders.length === 0) {
      if (!this.pending.some((item) => item.dedupeKey && item.dedupeKey === dedupeKey)) {
        this.pending.push(pending)
      }
      return
    }

    void this.dispatch(pending)
  }

  private async enableProviders() {
    const results = await Promise.all(
      this.providers.map(async (provider) => {
        try {
          await provider.enable()
          return { provider, failed: false }
        } catch {
          this.logFailure(provider.name, "enable")
          return { provider, failed: true }
        }
      })
    )
    const enabled = results
      .filter((result) => !result.failed)
      .map((result) => result.provider)
    if (this.consent !== "granted") {
      await Promise.all(
        enabled.map(async (provider) => {
          try {
            await provider.disable()
          } catch {
            this.logFailure(provider.name, "disable")
          }
        })
      )
      return
    }
    this.enabledProviders = enabled
    for (const result of results) {
      if (result.failed) {
        await this.reportProviderFailure(result.provider.name, "enable")
      }
    }
    const pending = this.pending
    this.pending = []
    for (const event of pending) {
      await this.dispatch(event)
    }
  }

  private hasDedupeKey(key?: string) {
    if (!key) return false
    const storageKey = dedupeStorageKey(key)
    if (this.inMemoryDedupe.has(storageKey)) return true
    try {
      return this.dedupeStore?.getItem(storageKey) === "1"
    } catch {
      return false
    }
  }

  private markDedupeKey(key?: string) {
    if (!key) return
    const storageKey = dedupeStorageKey(key)
    this.inMemoryDedupe.add(storageKey)
    try {
      this.dedupeStore?.setItem(storageKey, "1")
    } catch {
      // Session storage is optional; in-memory dedupe remains available.
    }
  }

  private async dispatch(event: PendingEvent) {
    if (this.consent !== "granted" || this.enabledProviders.length === 0) return
    if (this.hasDedupeKey(event.dedupeKey)) return
    this.markDedupeKey(event.dedupeKey)

    await Promise.all(
      this.enabledProviders.map(async (provider) => {
        try {
          await provider.capture(event.envelope)
        } catch {
          this.logFailure(provider.name, "capture")
          await this.reportProviderFailure(provider.name, "capture")
        }
      })
    )
  }

  private async reportProviderFailure(
    failedProvider: AnalyticsProviderName,
    operation: AnalyticsEventMap["analytics_error"]["operation"]
  ) {
    const envelope: AnalyticsEnvelope<"analytics_error"> = {
      event: "analytics_error",
      properties: {
        provider: failedProvider,
        operation,
        code: "provider_unavailable",
        toolkitVersion: TOOLKIT_VERSION,
        eventTime: new Date().toISOString(),
      },
    }
    await Promise.all(
      this.enabledProviders
        .filter((provider) => provider.name !== failedProvider)
        .map(async (provider) => {
          try {
            await provider.capture(envelope)
          } catch {
            this.logFailure(provider.name, "capture")
          }
        })
    )
  }

  private logFailure(
    provider: AnalyticsProviderName,
    operation: AnalyticsEventMap["analytics_error"]["operation"]
  ) {
    if (process.env.NODE_ENV !== "production") {
      console.debug(`[analytics] ${provider} ${operation} unavailable`)
    }
  }
}
