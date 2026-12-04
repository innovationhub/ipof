import assert from "node:assert/strict"
import { afterEach, describe, it, mock } from "node:test"
import type { ErrorEvent } from "@sentry/nextjs"

import { scrubSentryEvent, sentryOptions } from "@/lib/sentry"

describe("Sentry privacy", () => {
  afterEach(() => mock.restoreAll())

  it("removes learner data while preserving the diagnostic stack", () => {
    const event: ErrorEvent = {
      type: undefined,
      user: { email: "learner@example.com", ip_address: "192.0.2.1" },
      extra: { reflection: "Private reflection answer" },
      breadcrumbs: [{ message: "Private reflection answer" }],
      request: {
        url: "https://ipof.co.uk/quiz/?answer=private#private",
        method: "GET",
        headers: { Cookie: "private" },
        cookies: { session: "private" },
        data: "Private reflection answer",
        query_string: "answer=private",
      },
      contexts: {
        trace: { trace_id: "01234567890123456789012345678901", span_id: "0123456789012345" },
        learner: { reflection: "Private reflection answer" },
      },
      exception: { values: [{
        type: "Error",
        value: "Unable to render the page",
        stacktrace: { frames: [{
          filename: "src/components/module-reader.tsx",
          function: "ModuleReader",
          lineno: 42,
          vars: { reflection: "Private reflection answer" },
        }] },
      }] },
    }

    const result = scrubSentryEvent(event)
    assert.deepEqual(result.request, { url: "https://ipof.co.uk/quiz/", method: "GET" })
    assert.equal(result.exception?.values?.[0].stacktrace?.frames?.[0].lineno, 42)
    assert.ok(result.contexts?.trace)
    assert.ok(!JSON.stringify(result).includes("private"))
    assert.ok(!JSON.stringify(result).includes("Private reflection answer"))
    assert.ok(!JSON.stringify(result).includes("learner@example.com"))
  })

  it("disables unconfigured builds and automatic personal-data collection", () => {
    mock.property(process, "env", { ...process.env, NEXT_PUBLIC_SENTRY_DSN: undefined })
    const options = sentryOptions()
    assert.equal(options.enabled, false)
    assert.equal(options.maxBreadcrumbs, 0)
    assert.equal(options.dataCollection?.userInfo, false)
    assert.equal(options.dataCollection?.cookies, false)
    assert.deepEqual(options.dataCollection?.httpBodies, [])
    assert.equal(options.dataCollection?.urlQueryParams, false)
    assert.equal(options.dataCollection?.stackFrameVariables, false)
  })
})
