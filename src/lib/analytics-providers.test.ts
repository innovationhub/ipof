import { afterEach, describe, expect, it, vi } from "vitest"

const posthog = vi.hoisted(() => ({
  capture: vi.fn(),
  init: vi.fn(),
  optIn: vi.fn(),
  optOut: vi.fn(),
}))

vi.mock("posthog-js", () => ({
  default: {
    init: posthog.init,
  },
}))

import {
  analyticsConfiguration,
  createGa4Provider,
  createPostHogProvider,
} from "@/lib/analytics-providers"

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  document.head.innerHTML = ""
  delete window.dataLayer
  delete window.gtag
  posthog.capture.mockReset()
  posthog.init.mockReset()
  posthog.optIn.mockReset()
  posthog.optOut.mockReset()
})

describe("analyticsConfiguration", () => {
  it("is disabled and consent-required by default", () => {
    expect(analyticsConfiguration()).toEqual({ consentRequired: true })
  })

  it("accepts independently configured public provider identifiers", () => {
    vi.stubEnv("NEXT_PUBLIC_IPOF_POSTHOG_KEY", "phc_public_project_key")
    vi.stubEnv("NEXT_PUBLIC_IPOF_POSTHOG_HOST", "https://eu.i.posthog.com/path")
    vi.stubEnv("NEXT_PUBLIC_IPOF_GA4_MEASUREMENT_ID", "G-TEST123")
    vi.stubEnv("NEXT_PUBLIC_IPOF_ANALYTICS_CONSENT_MODE", "not-required")

    expect(analyticsConfiguration()).toEqual({
      consentRequired: false,
      posthog: {
        key: "phc_public_project_key",
        host: "https://eu.i.posthog.com",
      },
      ga4: { measurementId: "G-TEST123" },
    })
  })

  it("rejects insecure hosts and malformed GA4 identifiers", () => {
    vi.stubEnv("NEXT_PUBLIC_IPOF_POSTHOG_KEY", "phc_key")
    vi.stubEnv("NEXT_PUBLIC_IPOF_POSTHOG_HOST", "http://analytics.example")
    vi.stubEnv("NEXT_PUBLIC_IPOF_GA4_MEASUREMENT_ID", "UA-OLD")

    expect(analyticsConfiguration()).toEqual({ consentRequired: true })
  })
})

describe("provider privacy defaults", () => {
  it("configures PostHog for explicit aggregate events only", async () => {
    posthog.init.mockReturnValue({
      capture: posthog.capture,
      opt_in_capturing: posthog.optIn,
      opt_out_capturing: posthog.optOut,
    })
    const provider = createPostHogProvider("phc_key", "https://eu.i.posthog.com")

    await provider.enable()

    expect(posthog.init).toHaveBeenCalledWith(
      "phc_key",
      expect.objectContaining({
        api_host: "https://eu.i.posthog.com",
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
    )
  })

  it("loads and configures GA4 only when enabled", async () => {
    const provider = createGa4Provider("G-TEST123")
    const enabling = provider.enable()
    const script = document.getElementById("ipof-ga4-script") as HTMLScriptElement

    expect(script.src).toBe(
      "https://www.googletagmanager.com/gtag/js?id=G-TEST123"
    )
    expect(window.dataLayer).toEqual([
      [
        "consent",
        "default",
        {
          analytics_storage: "denied",
          ad_storage: "denied",
          ad_user_data: "denied",
          ad_personalization: "denied",
        },
      ],
    ])

    script.dispatchEvent(new Event("load"))
    await enabling

    expect(window.dataLayer).toEqual(
      expect.arrayContaining([
        ["config", "G-TEST123", expect.objectContaining({ send_page_view: false })],
        [
          "consent",
          "update",
          expect.objectContaining({
            analytics_storage: "granted",
            ad_storage: "denied",
          }),
        ],
      ])
    )
  })
})

