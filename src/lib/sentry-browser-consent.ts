import type { makeFetchTransport } from "@sentry/nextjs"

import type { AnalyticsConsent } from "@/lib/analytics"
import { readAnalyticsConsent } from "@/lib/analytics-consent"

export type Transport = ReturnType<typeof makeFetchTransport>
export type Envelope = Parameters<Transport["send"]>[0]
export type EnvelopeItem = Envelope[1][number]
export type SerializedStreamedSpanContainer = Extract<EnvelopeItem, [{ type: "span" }, unknown]>[1]

function initialConsent(): AnalyticsConsent {
  if (typeof window === "undefined" || process.env.NEXT_PUBLIC_IPOF_ANALYTICS_CONSENT_OWNER !== "toolkit") return "denied"
  try { return readAnalyticsConsent(window.localStorage) ?? "denied" } catch { return "denied" }
}

function startedAfter(value: unknown, timestamp: number) {
  return typeof value === "object" && value !== null && "start_timestamp" in value &&
    typeof value.start_timestamp === "number" && value.start_timestamp >= timestamp
}

export function createBrowserTracingConsent(
  initial: AnalyticsConsent = "denied",
  now: () => number = () => Date.now() / 1000,
) {
  let consent = initial
  // A saved grant applies from the beginning of this visit, including page load.
  let grantedAt = initial === "granted" ? 0 : Infinity

  return {
    setConsent(value: AnalyticsConsent) {
      if (value === consent) return
      consent = value
      grantedAt = value === "granted" ? now() : Infinity
    },
    sampleRate(rate: number) { return consent === "granted" ? rate : 0 },
    wrapTransport(transport: Transport): Transport {
      return {
        send(envelope: Envelope) {
          const items: EnvelopeItem[] = []
          for (const item of envelope[1]) {
            if (item[0].type === "span") {
              if (consent !== "granted") continue
              const container = item[1] as SerializedStreamedSpanContainer
              const spans = container.items.filter((span) => startedAfter(span, grantedAt))
              if (spans.length) items.push([
                { ...item[0], item_count: spans.length },
                { ...container, items: spans },
              ] as EnvelopeItem)
            } else if (item[0].type === "transaction") {
              if (consent === "granted" && startedAfter(item[1], grantedAt)) items.push(item)
            } else {
              // Error reports keep working when optional diagnostics are declined.
              items.push(item)
            }
          }
          return items.length ? transport.send([envelope[0], items] as Envelope) : Promise.resolve({})
        },
        flush: (timeout) => transport.flush(timeout),
      }
    },
  }
}

export const browserTracingConsent = createBrowserTracingConsent(initialConsent())
