"use client"

import {
  DownloadIcon,
  ExternalLinkIcon,
  FileTextIcon,
  PlayCircleIcon,
} from "lucide-react"

import { AnalyticsResourceLink } from "@/components/analytics-resource-link"
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { buttonVariants } from "@/components/ui/button"
import { LearningActivity } from "@/components/learning-activity"
import { ReflectionBox } from "@/components/reflection-box"
import { SafeHtml } from "@/components/safe-html"
import type { CourseStep } from "@/content/course"
import { withToolkitBasePath } from "@/lib/base-path"
import { analyticsResourceId } from "@/lib/analytics"

type SupportingResource = NonNullable<CourseStep["supportingResources"]>[number]
type RenderableResource = CourseStep | SupportingResource

function formatFileSize(sizeBytes?: number) {
  if (!sizeBytes) return null
  return `${Math.ceil(sizeBytes / 1024)} KB`
}

function ResourcePanel({
  moduleSlug,
  resource,
}: {
  moduleSlug: string
  resource: RenderableResource
}) {
  const [openValues, setOpenValues] = useState<string[]>([])
  const panelRef = useRef<HTMLDivElement>(null)
  const resourceHash = `#resource-${resource.id}`

  const openAccessibleVersion = useCallback(
    ({ updateHash = false }: { updateHash?: boolean } = {}) => {
      setOpenValues(["accessible-version"])
      if (updateHash && window.location.hash !== resourceHash) {
        window.history.pushState(null, "", resourceHash)
      }
      window.requestAnimationFrame(() => {
        panelRef.current?.scrollIntoView({ block: "start" })
      })
    },
    [resourceHash]
  )

  useEffect(() => {
    function openFromHash() {
      if (window.location.hash === resourceHash) openAccessibleVersion()
    }

    openFromHash()
    window.addEventListener("hashchange", openFromHash)
    return () => window.removeEventListener("hashchange", openFromHash)
  }, [openAccessibleVersion, resourceHash])

  useEffect(() => {
    function openFromSamePageLink(event: globalThis.MouseEvent) {
      const target = event.target
      if (!(target instanceof Element)) return
      const link = target.closest<HTMLAnchorElement>(`a[href="${resourceHash}"]`)
      if (!link) return

      event.preventDefault()
      openAccessibleVersion({ updateHash: true })
    }

    document.addEventListener("click", openFromSamePageLink)
    return () => document.removeEventListener("click", openFromSamePageLink)
  }, [openAccessibleVersion, resourceHash])

  const isDownload = resource.resourceKind === "local-download"
  const fileDetails = [
    resource.resourceFormat,
    formatFileSize(resource.resourceSizeBytes),
  ]
    .filter(Boolean)
    .join(" · ")

  return (
    <Alert ref={panelRef} id={`resource-${resource.id}`} className="scroll-mt-24">
      <FileTextIcon aria-hidden="true" />
      <AlertTitle>{resource.title}</AlertTitle>
      <AlertDescription className="mt-3">
        {fileDetails ? (
          <p className="mb-3 text-sm text-muted-foreground">{fileDetails}</p>
        ) : null}
        <AnalyticsResourceLink
          className={buttonVariants({ variant: "resource" })}
          href={resource.url ? withToolkitBasePath(resource.url) : undefined}
          download={isDownload || undefined}
          target={isDownload ? undefined : "_blank"}
          rel={isDownload ? undefined : "noopener noreferrer"}
          event={isDownload ? "resource_download" : "resource_open"}
          resourceId={analyticsResourceId(resource.url ?? resource.id)}
          moduleId={moduleSlug}
        >
          {isDownload ? (
            <DownloadIcon data-icon="inline-start" />
          ) : (
            <ExternalLinkIcon data-icon="inline-start" />
          )}
          {resource.label ?? "Open resource"}
        </AnalyticsResourceLink>
        {resource.accessibleSummaryHtml ? (
          <Accordion className="mt-4" value={openValues} onValueChange={setOpenValues}>
            <AccordionItem value="accessible-version">
              <AccordionTrigger>Read the accessible version</AccordionTrigger>
              <AccordionContent>
                <SafeHtml html={resource.accessibleSummaryHtml} />
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        ) : null}
      </AlertDescription>
    </Alert>
  )
}

function MediaPlayer({ moduleSlug, step }: { moduleSlug: string; step: CourseStep }) {
  const [failed, setFailed] = useState(false)
  const markFailed = useCallback(() => setFailed(true), [])
  const checkMedia = useCallback((media: HTMLMediaElement | null) => {
    // The browser can record a load error before React hydrates the player.
    if (media?.error) markFailed()
  }, [markFailed])

  if (step.embedMediaUrl) {
    return (
      <div className="flex flex-col gap-3">
        <iframe
          className="aspect-video w-full rounded-xl border bg-slate-950"
          src={step.embedMediaUrl}
          title={step.title}
          allow="autoplay; fullscreen"
          allowFullScreen
          loading="lazy"
        />
        {step.externalMediaUrl ? (
          <AnalyticsResourceLink
            className="w-fit font-medium underline"
            href={step.externalMediaUrl}
            target="_blank"
            rel="noopener noreferrer"
            event="resource_open"
            resourceId={analyticsResourceId(step.externalMediaUrl)}
            moduleId={moduleSlug}
          >
            Open the video on Lancaster eStream
            <ExternalLinkIcon data-icon="inline-end" />
          </AnalyticsResourceLink>
        ) : null}
      </div>
    )
  }

  if (step.externalMediaUrl) {
    return (
      <Alert>
        <PlayCircleIcon aria-hidden="true" />
        <AlertTitle>Video hosted on Lancaster eStream</AlertTitle>
        <AlertDescription className="mt-3">
          <AnalyticsResourceLink
            className={buttonVariants({ variant: "resource" })}
            href={step.externalMediaUrl}
            target="_blank"
            rel="noopener noreferrer"
            event="resource_open"
            resourceId={analyticsResourceId(step.externalMediaUrl)}
            moduleId={moduleSlug}
          >
            <ExternalLinkIcon data-icon="inline-start" />
            Watch on Lancaster eStream
          </AnalyticsResourceLink>
        </AlertDescription>
      </Alert>
    )
  }

  if (!step.mediaUrl || failed) {
    return (
      <Alert>
        <PlayCircleIcon aria-hidden="true" />
        <AlertTitle>{failed ? "Media could not be loaded" : "Media unavailable"}</AlertTitle>
        <AlertDescription>
          {failed && step.mediaUrl ? (
            <a
              className="font-medium underline"
              href={withToolkitBasePath(step.mediaUrl)}
              download
            >
              Download the media file instead
            </a>
          ) : (
            "A playable media file is not available for this source step."
          )}
        </AlertDescription>
      </Alert>
    )
  }

  const track = step.captionsUrl ? (
    <track
      kind="captions"
      src={withToolkitBasePath(step.captionsUrl)}
      srcLang="en"
      label="English"
      default
    />
  ) : null

  if (step.mediaFormat === "audio") {
    return (
      <audio
        ref={checkMedia}
        src={withToolkitBasePath(step.mediaUrl)}
        className="w-full"
        controls
        preload="metadata"
        aria-label={step.title}
        onError={markFailed}
      >
        {track}
        Your browser does not support the audio element.
      </audio>
    )
  }

  return (
    <video
      ref={checkMedia}
      src={withToolkitBasePath(step.mediaUrl)}
      className="aspect-video w-full rounded-xl border bg-slate-950"
      controls
      preload="metadata"
      playsInline
      aria-label={step.title}
      onError={markFailed}
    >
      {track}
      Your browser does not support the video element.
    </video>
  )
}

export function StepRenderer({
  moduleSlug,
  step,
}: {
  moduleSlug: string
  step: CourseStep
}) {
  function withSupportingResources(content: ReactNode) {
    if (!step.supportingResources?.length) return content

    return (
      <div className="flex flex-col gap-5">
        {content}
        <section aria-label="Supporting resources" className="space-y-4">
          {step.supportingResources.map((resource) => (
            <ResourcePanel
              key={resource.id}
              moduleSlug={moduleSlug}
              resource={resource}
            />
          ))}
        </section>
      </div>
    )
  }

  if (step.kind === "title") {
    return withSupportingResources(
      <SafeHtml html={step.html} className="course-title-image" />
    )
  }

  if (step.kind === "accordion" || step.kind === "slides") {
    return withSupportingResources(
      <div className="flex flex-col gap-5">
        <SafeHtml html={step.html} />
        <Accordion>
          {(step.items ?? []).map((item) => (
            <AccordionItem key={item.id} value={item.id}>
              <AccordionTrigger className="text-lg">{item.title}</AccordionTrigger>
              <AccordionContent>
                <SafeHtml html={item.html} className="course-prose-accordion" />
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    )
  }

  if (step.kind === "media") {
    return withSupportingResources(
      <div className="flex flex-col gap-5">
        <SafeHtml html={step.html} />
        <MediaPlayer moduleSlug={moduleSlug} step={step} />
        {step.transcript ? (
          <Accordion>
            <AccordionItem value="transcript">
              <AccordionTrigger>Transcript</AccordionTrigger>
              <AccordionContent>
                <SafeHtml html={step.transcript} />
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        ) : null}
      </div>
    )
  }

  if (step.kind === "reflection") {
    return withSupportingResources(
      <div className="grid gap-6">
        <SafeHtml html={step.html} />
        <ReflectionBox moduleSlug={moduleSlug} step={step} />
      </div>
    )
  }

  if (step.kind === "summary") {
    return withSupportingResources(
      <Alert className="border-green-200 bg-green-50/80 text-green-950">
        <FileTextIcon aria-hidden="true" />
        <AlertTitle>Key points</AlertTitle>
        <AlertDescription>
          <SafeHtml html={step.html} />
        </AlertDescription>
      </Alert>
    )
  }

  if (step.kind === "resource") {
    return <ResourcePanel moduleSlug={moduleSlug} resource={step} />
  }

  if (step.kind === "activity") {
    return withSupportingResources(<LearningActivity step={step} />)
  }

  if (step.kind === "quiz") {
    return withSupportingResources(<SafeHtml html={step.html} />)
  }

  return withSupportingResources(<SafeHtml html={step.html} />)
}
