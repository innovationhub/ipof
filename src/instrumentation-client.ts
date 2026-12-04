import * as Sentry from "@sentry/nextjs"

import { sentryOptions } from "@/lib/sentry"
import { browserTracingConsent } from "@/lib/sentry-browser-consent"

const options = sentryOptions()
Sentry.init({
  ...options,
  integrations: (defaults) => [
    ...defaults.filter((integration) => !["BrowserSession", "BrowserTracing"].includes(integration.name)),
    Sentry.browserTracingIntegration({ linkPreviousTrace: "off" }),
  ],
  tracesSampler: () => browserTracingConsent.sampleRate(options.tracesSampleRate ?? 0.1),
  transport: (transportOptions: Parameters<typeof Sentry.makeFetchTransport>[0]) =>
    browserTracingConsent.wrapTransport(Sentry.makeFetchTransport(transportOptions)),
})

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart
