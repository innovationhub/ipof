import assert from "node:assert/strict"
import { describe, it, mock } from "node:test"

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
  const enable = mock.fn(async () => undefined)
  const disable = mock.fn(async () => undefined)
  const value: AnalyticsProvider = {
    name,
    enable,
    capture: async (event) => {
      events.push(event)
    },
    disable,
  }
  return { value, events, enable, disable }
}

describe("AnalyticsClient", () => {
  it("loads nothing and sends nothing before explicit consent", async () => {
    const posthog = provider("posthog")
    const client = new AnalyticsClient([posthog.value], memoryStore(), "denied")

    client.track("module_view", { moduleId: "topic-1-overview" }, "module-view:topic-1")

    assert.equal(posthog.enable.mock.callCount(), 0)
    assert.equal(posthog.events.length, 0)

    await client.setConsent("granted")

    assert.equal(posthog.enable.mock.callCount(), 1)
    assert.deepEqual(posthog.events.map((event) => event.event), ["module_view"])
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

    assert.equal(firstProvider.events.length, 1)
    assert.equal(secondProvider.events.length, 0)
    assert.equal(store.values.get(`${ANALYTICS_DEDUPE_PREFIX}toolkit-view`), "1")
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

    assert.partialDeepStrictEqual(posthog.events[0], {
      event: "resource_open",
      properties: {
        resourceId: "resource-one",
        moduleId: "topic-1-overview",
      },
    })
    assert.ok(!JSON.stringify(posthog.events[0]).includes("private learner text"))
    assert.ok(!JSON.stringify(posthog.events[0]).includes("person@example.com"))
    assert.deepEqual(Object.keys(posthog.events[0].properties).sort(), [
      "eventTime",
      "moduleId",
      "resourceId",
      "toolkitVersion",
    ])
  })

  it("reports one provider failure through the other without blocking the caller", async () => {
    const posthog = provider("posthog")
    const ga4 = provider("ga4")
    posthog.value.capture = async () => {
      throw new Error("private provider detail")
    }
    const client = new AnalyticsClient(
      [posthog.value, ga4.value],
      memoryStore(),
      "denied"
    )
    client.track("quiz_start", {}, "quiz-start")
    await client.setConsent("granted")

    assert.deepEqual(ga4.events.map((event) => event.event), [
      "quiz_start",
      "analytics_error",
    ])
    assert.ok(!JSON.stringify(ga4.events).includes("private provider detail"))
  })

  it("stops sending and clears queued events when consent is denied", async () => {
    const posthog = provider("posthog")
    const client = new AnalyticsClient([posthog.value], memoryStore(), "denied")
    await client.setConsent("granted")
    await client.setConsent("denied")
    client.track("module_view", { moduleId: "topic-2" }, "module-view:topic-2")

    assert.equal(posthog.disable.mock.callCount(), 1)
    assert.deepEqual(posthog.events, [])
  })
})

describe("analytics identifiers", () => {
  it("creates stable opaque resource identifiers", () => {
    const url = "https://example.org/private-looking/path?ignored-as-payload=true"
    assert.equal(analyticsResourceId(url), analyticsResourceId(url))
    assert.match(analyticsResourceId(url), /^resource-[a-z0-9]+$/)
    assert.ok(!analyticsResourceId(url).includes("example"))
  })

  it("uses coarse quiz score bands", () => {
    assert.deepEqual([0, 2, 3, 5, 6, 8, 9, 10].map(quizScoreBand), [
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

