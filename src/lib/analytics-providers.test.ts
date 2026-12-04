import assert from "node:assert/strict"
import { afterEach, beforeEach, describe, it, mock } from "node:test"

import { analyticsConfiguration } from "@/lib/analytics-providers"

describe("analytics configuration", () => {
  beforeEach(() => {
    mock.property(process, "env", {
      ...process.env,
      NEXT_PUBLIC_IPOF_POSTHOG_KEY: undefined,
      NEXT_PUBLIC_IPOF_POSTHOG_HOST: undefined,
      NEXT_PUBLIC_IPOF_GA4_MEASUREMENT_ID: undefined,
      NEXT_PUBLIC_IPOF_ANALYTICS_CONSENT_MODE: undefined,
    })
  })
  afterEach(() => mock.restoreAll())

  it("is disabled and consent-required by default", () => {
    assert.deepEqual(analyticsConfiguration(), { consentRequired: true })
  })

  it("accepts independently configured public provider identifiers", () => {
    process.env.NEXT_PUBLIC_IPOF_POSTHOG_KEY = "phc_public_project_key"
    process.env.NEXT_PUBLIC_IPOF_POSTHOG_HOST = "https://eu.i.posthog.com/path"
    process.env.NEXT_PUBLIC_IPOF_GA4_MEASUREMENT_ID = "G-TEST123"
    process.env.NEXT_PUBLIC_IPOF_ANALYTICS_CONSENT_MODE = "not-required"

    assert.deepEqual(analyticsConfiguration(), {
      consentRequired: false,
      posthog: { key: "phc_public_project_key", host: "https://eu.i.posthog.com" },
      ga4: { measurementId: "G-TEST123" },
    })
  })

  it("rejects insecure hosts and malformed GA4 identifiers", () => {
    process.env.NEXT_PUBLIC_IPOF_POSTHOG_KEY = "phc_key"
    process.env.NEXT_PUBLIC_IPOF_POSTHOG_HOST = "http://analytics.example"
    process.env.NEXT_PUBLIC_IPOF_GA4_MEASUREMENT_ID = "UA-OLD"

    assert.deepEqual(analyticsConfiguration(), { consentRequired: true })
  })
})
