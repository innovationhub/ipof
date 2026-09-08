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
      className="flex flex-col overflow-hidden rounded-xl border border-t-4 bg-card"
      style={{ borderTopColor: module.colour }}
    >
      <div
        className="aspect-[16/9] w-full shrink-0 overflow-hidden"
        style={{ backgroundColor: `${module.colour}18` }}
        aria-hidden="true"
      >
        {module.illustrationUrl ? (
          <Image
            src={withToolkitBasePath(module.illustrationUrl)}
            alt=""
            width={480}
            height={270}
            className="size-full object-contain p-4"
            sizes="(min-width: 640px) 50vw, 100vw"
            unoptimized
          />
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-lg font-semibold leading-6">
          <Link
            href={`/modules/${module.slug}`}
            className="text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {module.title}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted-foreground">{module.summary}</p>

        <Progress
          value={percent}
          aria-label={`${module.title} progress`}
          className="mt-auto pt-4"
        >
          <ProgressTrack className="h-2 bg-slate-100">
            <ProgressIndicator style={{ backgroundColor: module.colour }} />
          </ProgressTrack>
          <span className="ml-auto text-sm tabular-nums text-muted-foreground">
            {percent}%
          </span>
        </Progress>

        <div className="mt-3 flex items-center justify-between gap-3">
          <StatusBadge status={status} />
          <Link
            href={actionHref}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-primary-deep/20 bg-primary/5 px-3 text-sm font-medium text-primary-text hover:border-primary-deep/40 hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            aria-label={`${action} ${module.title}`}
          >
            {action}
            <ArrowRightIcon aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  )
}
