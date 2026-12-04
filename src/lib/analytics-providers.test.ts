import assert from "node:assert/strict"
import { afterEach, beforeEach, describe, it, mock } from "node:test"

import { analyticsConfiguration, createGa4Provider } from "@/lib/analytics-providers"

describe("analytics configuration", () => {
  beforeEach(() => {
    mock.property(process, "env", {
      ...process.env,
      NEXT_PUBLIC_IPOF_POSTHOG_KEY: undefined,
      NEXT_PUBLIC_IPOF_POSTHOG_HOST: undefined,
      NEXT_PUBLIC_IPOF_GA4_MEASUREMENT_ID: undefined,
      NEXT_PUBLIC_IPOF_ANALYTICS_CONSENT_MODE: undefined,
      NEXT_PUBLIC_IPOF_ANALYTICS_CONSENT_OWNER: undefined,
    })
  })
  afterEach(() => mock.restoreAll())

  it("is disabled and consent-required by default", () => {
    assert.deepEqual(analyticsConfiguration(), { consentRequired: true, consentOwner: "host" })
  })

  it("accepts independently configured public provider identifiers", () => {
    process.env.NEXT_PUBLIC_IPOF_POSTHOG_KEY = "phc_public_project_key"
    process.env.NEXT_PUBLIC_IPOF_POSTHOG_HOST = "https://eu.i.posthog.com/path"
    process.env.NEXT_PUBLIC_IPOF_GA4_MEASUREMENT_ID = "G-TEST123"
    process.env.NEXT_PUBLIC_IPOF_ANALYTICS_CONSENT_MODE = "not-required"

    assert.deepEqual(analyticsConfiguration(), {
      consentRequired: false,
      consentOwner: "host",
      posthog: { key: "phc_public_project_key", host: "https://eu.i.posthog.com" },
      ga4: { measurementId: "G-TEST123" },
    })
  })

  it("rejects insecure hosts and malformed GA4 identifiers", () => {
    process.env.NEXT_PUBLIC_IPOF_POSTHOG_KEY = "phc_key"
    process.env.NEXT_PUBLIC_IPOF_POSTHOG_HOST = "http://analytics.example"
    process.env.NEXT_PUBLIC_IPOF_GA4_MEASUREMENT_ID = "UA-OLD"

    assert.deepEqual(analyticsConfiguration(), { consentRequired: true, consentOwner: "host" })
  })
})

describe("GA4 consent and command interoperability", () => {
  let script: EventTarget
  let previousWindow: PropertyDescriptor | undefined
  let previousDocument: PropertyDescriptor | undefined

  beforeEach(() => {
    previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window")
    previousDocument = Object.getOwnPropertyDescriptor(globalThis, "document")
    Object.defineProperty(globalThis, "window", { configurable: true, value: {
      location: { href: "https://ipof.co.uk/quiz/?answer=private-query#private-fragment" },
    } })
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      value: {
        referrer: "https://example.com/private-path?answer=private-referrer",
        getElementById: () => null,
        createElement: () => Object.assign(new EventTarget(), { dataset: {} }),
        head: { append: (element: EventTarget) => { script = element } },
      },
    })
  })
  afterEach(() => {
    if (previousWindow) Object.defineProperty(globalThis, "window", previousWindow)
    else Reflect.deleteProperty(globalThis, "window")
    if (previousDocument) Object.defineProperty(globalThis, "document", previousDocument)
    else Reflect.deleteProperty(globalThis, "document")
  })

  it("queues Google's Arguments commands and privacy config before executing the tag", async () => {
    const provider = createGa4Provider("G-TEST123")
    const enabling = provider.enable()
    const commands = (window.dataLayer ?? []).map(entry => Array.from(entry))
    assert.equal(Object.prototype.toString.call(window.dataLayer?.[0]), "[object Arguments]")
    assert.deepEqual(commands.map(command => command[0]), ["consent", "set", "js", "config"])
    // The container's first configuration runs on `js`, before our `config`.
    assert.deepEqual(commands[1][1], commands[3][2])
    assert.partialDeepStrictEqual(commands[1][1], {
      send_page_view: false,
      allow_user_provided_data: false,
      allow_google_signals: false,
      page_location: "https://ipof.co.uk/quiz/",
      page_referrer: "https://example.com",
    })
    script.dispatchEvent(new Event("load"))
    await enabling
    provider.disable()
    const lastCommand = Array.from(window.dataLayer!.at(-1)!)
    assert.deepEqual(lastCommand.slice(0, 2), ["consent", "update"])
    assert.partialDeepStrictEqual(lastCommand[2], { analytics_storage: "denied" })
    assert.equal(window["ga-disable-G-TEST123"], true)
  })

  it("does not grant analytics after consent is revoked during a slow tag load", async () => {
    const provider = createGa4Provider("G-TEST123")
    const enabling = provider.enable()
    provider.disable()
    script.dispatchEvent(new Event("load"))
    await enabling
    assert.equal(window["ga-disable-G-TEST123"], true)
    const updates = (window.dataLayer ?? []).map(entry => Array.from(entry))
      .filter(command => command[0] === "consent")
    assert.ok(updates.every(command => (command[2] as { analytics_storage: string }).analytics_storage === "denied"))
  })

  it("strips URL queries and fragments after client navigation without changing course properties", async () => {
    const provider = createGa4Provider("G-TEST123")
    const enabling = provider.enable()
    script.dispatchEvent(new Event("load"))
    await enabling
    window.location.href = "https://ipof.co.uk/modules/topic-1-overview/2/?answer=private-route#private-fragment"
    const properties = { moduleId: "topic-1-overview", toolkitVersion: "0.1.0", eventTime: "2026-12-04T16:00:00Z" }
    provider.capture({ event: "module_view", properties })
    const commands = (window.dataLayer ?? []).map(entry => Array.from(entry))
    assert.deepEqual(commands.at(-1), ["event", "module_view", {
      page_location: "https://ipof.co.uk/modules/topic-1-overview/2/",
      page_referrer: "https://example.com",
      ...properties,
    }])
    assert.ok(!JSON.stringify(commands).includes("private"))
  })
})
