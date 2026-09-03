"use client"

import Image from "next/image"
import Link from "next/link"
import { ArrowRightIcon, Clock3Icon } from "lucide-react"

import {
  Progress,
  ProgressIndicator,
  ProgressTrack,
} from "@/components/ui/progress"
import { StatusBadge } from "@/components/status-badge"
import type { CourseModule } from "@/content/course"
import { withToolkitBasePath } from "@/lib/base-path"
import { modulePercent, moduleStatus, type ProgressState } from "@/lib/progress"

export function ModuleCard({
  module,
  progress,
}: {
  module: CourseModule
  progress: ProgressState
}) {
  const percent = modulePercent(module, progress)
  const status = moduleStatus(module, progress)
  const action = status === "complete" ? "Review" : status === "in-progress" ? "Resume" : "Start"
  const resumeStep =
    progress.lastLocation?.moduleSlug === module.slug
      ? module.steps.find((step) => step.id === progress.lastLocation?.stepId)
      : undefined
  const actionHref =
    resumeStep && resumeStep.order > 1
      ? `/modules/${module.slug}/${resumeStep.order}`
      : `/modules/${module.slug}`

  return (
    <article
      className="grid gap-4 border-b border-s-4 border-border px-4 py-5 last:border-b-0 sm:grid-cols-[6rem_minmax(0,1fr)_auto] sm:items-center sm:px-5"
      style={{ borderInlineStartColor: module.colour }}
    >
      <div
        className="flex h-18 items-center justify-center overflow-hidden rounded-lg"
        style={{ backgroundColor: `${module.colour}18` }}
        aria-hidden="true"
      >
        {module.illustrationUrl ? (
          <Image
            src={withToolkitBasePath(module.illustrationUrl)}
            alt=""
            width={120}
            height={80}
            className="h-full w-full object-contain p-2"
            sizes="96px"
            unoptimized
          />
        ) : null}
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Link
            href={`/modules/${module.slug}`}
            className="text-lg font-semibold text-foreground underline-offset-4 hover:underline"
          >
            {module.title}
          </Link>
          <StatusBadge status={status} />
        </div>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
          {module.summary}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
            <Clock3Icon aria-hidden="true" className="size-4" />
            About {module.estimatedMinutes} minutes
          </span>
          <Progress
            value={percent}
            aria-label={`${module.title} progress`}
            className="min-w-40 flex-1"
          >
            <ProgressTrack className="h-2 bg-slate-100">
              <ProgressIndicator style={{ backgroundColor: module.colour }} />
            </ProgressTrack>
            <span className="ml-auto text-sm tabular-nums text-muted-foreground">
              {percent}%
            </span>
          </Progress>
        </div>
      </div>
      <Link
        href={actionHref}
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-primary-deep/20 bg-primary/5 px-3 text-sm font-medium text-primary-text hover:border-primary-deep/40 hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:border-transparent sm:bg-transparent sm:justify-start"
        aria-label={`${action} ${module.title}`}
      >
        {action}
        <ArrowRightIcon aria-hidden="true" />
      </Link>
    </article>
  )
}
