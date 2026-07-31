"use client"

import * as React from "react"

import { useAnalytics } from "@/components/analytics-provider"
import type { AnalyticsEventName } from "@/lib/analytics"

export function AnalyticsResourceLink({
  event,
  resourceId,
  moduleId,
  children,
  ...properties
}: React.ComponentPropsWithoutRef<"a"> & {
  event: Extract<AnalyticsEventName, "resource_open" | "resource_download">
  resourceId: string
  moduleId?: string
}) {
  const { track } = useAnalytics()
  return (
    <a
      {...properties}
      onClick={(clickEvent) => {
        properties.onClick?.(clickEvent)
        if (!clickEvent.defaultPrevented) {
          track(
            event,
            { resourceId, ...(moduleId ? { moduleId } : {}) },
            `${event}:${resourceId}`
          )
        }
      }}
    >
      {children}
    </a>
  )
}

