import type * as Sentry from "@sentry/nextjs"

import { TOOLKIT_VERSION } from "@/lib/progress"

function withoutQuery(value?: string) {
  return value?.split(/[?#]/, 1)[0]
}

export function scrubSentryEvent(event: Sentry.ErrorEvent): Sentry.ErrorEvent {
  delete event.user
  delete event.extra
  delete event.breadcrumbs
  if (event.request) {
    event.request = {
      url: withoutQuery(event.request.url),
      method: event.request.method,
    }
  }
  if (event.contexts) {
    const allowed = new Set(["trace", "runtime", "os", "browser", "device", "react", "nextjs", "cloud"])
    event.contexts = Object.fromEntries(
      Object.entries(event.contexts).filter(([name]) => allowed.has(name))
    )
  }
  for (const exception of event.exception?.values ?? []) {
    for (const frame of exception.stacktrace?.frames ?? []) {
      delete frame.vars
    }
  }
  return event
}

export function sentryOptions(): Parameters<typeof Sentry.init>[0] {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN?.trim()
  return {
    dsn,
    enabled: Boolean(dsn),
    environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ?? process.env.NODE_ENV,
    release: process.env.NEXT_PUBLIC_SENTRY_RELEASE ?? `ipof@${TOOLKIT_VERSION}`,
    tracesSampleRate: process.env.NODE_ENV === "development" ? 1 : 0.1,
    maxBreadcrumbs: 0,
    integrations: (defaults) => defaults.filter((integration) => integration.name !== "BrowserSession"),
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      stackFrameVariables: false,
      databaseQueryData: false,
      queues: false,
      graphQL: { document: false, variables: false },
      genAI: { inputs: false, outputs: false },
      mcp: { inputs: false, outputs: false },
    },
    beforeSend: scrubSentryEvent,
    beforeSendLog: () => null,
    beforeSendMetric: () => null,
  }
}
