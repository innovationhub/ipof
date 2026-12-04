import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { createBrowserTracingConsent, type Envelope, type EnvelopeItem, type SerializedStreamedSpanContainer, type Transport } from "@/lib/sentry-browser-consent"

function spans(...timestamps: number[]): EnvelopeItem {
  return [{ type: "span", item_count: timestamps.length, content_type: "application/vnd.sentry.items.span.v2+json" }, {
    version: 2,
    items: timestamps.map((start_timestamp) => ({
      trace_id: "01234567890123456789012345678901", span_id: "0123456789012345",
      name: "Page load", start_timestamp, end_timestamp: start_timestamp + 1,
      status: "ok", is_segment: true, attributes: {},
    })),
  }]
}

function recordingTransport() {
  const sent: Envelope[] = []
  const transport: Transport = {
    send: async (envelope) => { sent.push(envelope); return { statusCode: 200 } },
    flush: async () => true,
  }
  return { transport, sent }
}

function envelope(...items: EnvelopeItem[]): Envelope {
  return [{ event_id: "01234567890123456789012345678901", sent_at: "2026-12-04T16:00:00Z" }, items] as Envelope
}

describe("browser performance consent", () => {
  it("does not sample until allowed, and stops sampling immediately on withdrawal", () => {
    const consent = createBrowserTracingConsent()
    assert.equal(consent.sampleRate(0.1), 0)
    consent.setConsent("granted")
    assert.equal(consent.sampleRate(0.1), 0.1)
    consent.setConsent("denied")
    assert.equal(consent.sampleRate(1), 0)
  })

  it("keeps error reports while dropping queued performance data after withdrawal", async () => {
    const consent = createBrowserTracingConsent("granted")
    const { transport, sent } = recordingTransport()
    const guarded = consent.wrapTransport(transport)
    consent.setConsent("denied")
    const error: EnvelopeItem = [{ type: "event" }, { message: "Unable to render the page" }]
    await guarded.send(envelope(spans(10), error))
    assert.deepEqual(sent, [envelope(error)])
    await guarded.send(envelope(spans(11)))
    assert.equal(sent.length, 1)
  })

  it("does not revive old or declined-period spans when consent is granted again", async () => {
    let timestamp = 10
    const consent = createBrowserTracingConsent("denied", () => timestamp)
    const { transport, sent } = recordingTransport()
    const guarded = consent.wrapTransport(transport)
    consent.setConsent("granted")
    consent.setConsent("denied")
    timestamp = 30
    consent.setConsent("granted")
    await guarded.send(envelope(spans(5, 15, 25, 35)))
    const [headers, payload] = sent[0][1][0]
    assert.equal(headers.item_count, 1)
    assert.deepEqual((payload as SerializedStreamedSpanContainer).items.map(span => span.start_timestamp), [35])
  })

  it("honours a saved grant for the initial page load without resetting it on hydration", async () => {
    const consent = createBrowserTracingConsent("granted", () => 100)
    const { transport, sent } = recordingTransport()
    consent.setConsent("granted")
    await consent.wrapTransport(transport).send(envelope(spans(90)))
    assert.equal(sent.length, 1)
  })

  it("also rejects legacy transactions from before the current grant", async () => {
    const consent = createBrowserTracingConsent("denied", () => 30)
    const { transport, sent } = recordingTransport()
    consent.setConsent("granted")
    await consent.wrapTransport(transport).send(envelope(
      [{ type: "transaction" }, { type: "transaction", start_timestamp: 20 }],
      [{ type: "transaction" }, { type: "transaction", start_timestamp: 40 }],
    ))
    assert.equal(sent[0][1].length, 1)
    assert.equal((sent[0][1][0][1] as { start_timestamp: number }).start_timestamp, 40)
  })
})
