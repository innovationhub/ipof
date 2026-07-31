import { describe, expect, it, vi } from "vitest"

import {
  ANALYTICS_DEDUPE_PREFIX,
  AnalyticsClient,
  analyticsResourceId,
  quizScoreBand,
  type AnalyticsEnvelope,
  type AnalyticsProvider,
} from "@/lib/analytics"

function memoryStore() {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value)
    },
    values,
  }
}

function provider(name: "posthog" | "ga4") {
  const events: AnalyticsEnvelope[] = []
  const value: AnalyticsProvider = {
    name,
    enable: vi.fn(async () => undefined),
    capture: vi.fn(async (event) => {
      events.push(event)
    }),
    disable: vi.fn(async () => undefined),
  }
  return { value, events }
}

describe("AnalyticsClient", () => {
  it("loads nothing and sends nothing before explicit consent", async () => {
    const posthog = provider("posthog")
    const client = new AnalyticsClient([posthog.value], memoryStore(), "denied")

    client.track("module_view", { moduleId: "topic-1-overview" }, "module-view:topic-1")

    expect(posthog.value.enable).not.toHaveBeenCalled()
    expect(posthog.events).toEqual([])

    await client.setConsent("granted")

    expect(posthog.value.enable).toHaveBeenCalledOnce()
    expect(posthog.events.map((event) => event.event)).toEqual(["module_view"])
  })

  it("deduplicates governed events across client reloads in one tab session", async () => {
    const store = memoryStore()
    const firstProvider = provider("posthog")
    const first = new AnalyticsClient([firstProvider.value], store, "denied")
    first.track("toolkit_view", {}, "toolkit-view")
    await first.setConsent("granted")

    const secondProvider = provider("posthog")
    const second = new AnalyticsClient([secondProvider.value], store, "denied")
    second.track("toolkit_view", {}, "toolkit-view")
    await second.setConsent("granted")

    expect(firstProvider.events).toHaveLength(1)
    expect(secondProvider.events).toHaveLength(0)
    expect(store.values.get(`${ANALYTICS_DEDUPE_PREFIX}toolkit-view`)).toBe("1")
  })

  it("whitelists event properties and excludes arbitrary learner data", async () => {
    const posthog = provider("posthog")
    const client = new AnalyticsClient([posthog.value], memoryStore(), "denied")
    client.track(
      "resource_open",
      {
        resourceId: "RESOURCE-ONE",
        moduleId: "Topic-1-Overview",
        reflectionText: "private learner text",
        quizAnswer: "answer-id",
        email: "person@example.com",
      } as never,
      "resource-open:one"
    )

    await client.setConsent("granted")

    expect(posthog.events[0]).toMatchObject({
      event: "resource_open",
      properties: {
        resourceId: "resource-one",
        moduleId: "topic-1-overview",
      },
    })
    expect(JSON.stringify(posthog.events[0])).not.toContain("private learner text")
    expect(JSON.stringify(posthog.events[0])).not.toContain("person@example.com")
    expect(Object.keys(posthog.events[0].properties).sort()).toEqual([
      "eventTime",
      "moduleId",
      "resourceId",
      "toolkitVersion",
    ])
  })

  it("reports one provider failure through the other without blocking the caller", async () => {
    const posthog = provider("posthog")
    const ga4 = provider("ga4")
    posthog.value.capture = vi.fn(async () => {
      throw new Error("private provider detail")
    })
    const client = new AnalyticsClient(
      [posthog.value, ga4.value],
      memoryStore(),
      "denied"
    )
    await client.setConsent("granted")

    client.track("quiz_start", {}, "quiz-start")

    await vi.waitFor(() => {
      expect(ga4.events.map((event) => event.event)).toEqual([
        "quiz_start",
        "analytics_error",
      ])
    })
    expect(JSON.stringify(ga4.events)).not.toContain("private provider detail")
  })

  it("stops sending and clears queued events when consent is denied", async () => {
    const posthog = provider("posthog")
    const client = new AnalyticsClient([posthog.value], memoryStore(), "denied")
    await client.setConsent("granted")
    await client.setConsent("denied")
    client.track("module_view", { moduleId: "topic-2" }, "module-view:topic-2")

    expect(posthog.value.disable).toHaveBeenCalledOnce()
    expect(posthog.events).toEqual([])
  })
})

describe("analytics identifiers", () => {
  it("creates stable opaque resource identifiers", () => {
    const url = "https://example.org/private-looking/path?ignored-as-payload=true"
    expect(analyticsResourceId(url)).toBe(analyticsResourceId(url))
    expect(analyticsResourceId(url)).toMatch(/^resource-[a-z0-9]+$/)
    expect(analyticsResourceId(url)).not.toContain("example")
  })

  it("uses coarse quiz score bands", () => {
    expect([0, 2, 3, 5, 6, 8, 9, 10].map(quizScoreBand)).toEqual([
      "0-2",
      "0-2",
      "3-5",
      "3-5",
      "6-8",
      "6-8",
      "9-10",
      "9-10",
    ])
  })
})

