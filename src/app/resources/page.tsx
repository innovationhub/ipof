import type { Metadata } from "next"
import Link from "next/link"
import { DownloadIcon, ExternalLinkIcon, FileTextIcon } from "lucide-react"

import { AnalyticsResourceLink } from "@/components/analytics-resource-link"
import { buttonVariants } from "@/components/ui/button"
import { allResources } from "@/content/course"
import { analyticsResourceId } from "@/lib/analytics"
import { withToolkitBasePath } from "@/lib/base-path"

type ListedResource = ReturnType<typeof allResources>[number]

export const metadata: Metadata = {
  title: "Resources",
  description: "Course downloads and reviewed external references.",
}

function formatFileSize(sizeBytes?: number) {
  if (!sizeBytes) return null
  return `${Math.ceil(sizeBytes / 1024)} KB`
}

function resourceSourceHref(resource: ListedResource) {
  const step =
    resource.sourceStepOrder && resource.sourceStepOrder > 1
      ? `/${resource.sourceStepOrder}`
      : ""
  const anchor = resource.sourceResourceId ? `#resource-${resource.sourceResourceId}` : ""
  return `/modules/${resource.moduleSlug}${step}${anchor}`
}

export default function ResourcesPage() {
  const resources = allResources()
  const downloads = resources.filter((resource) => resource.kind === "local-download")
  const externalLinks = resources.filter((resource) => resource.kind === "external")

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 lg:px-10">
      <div className="mb-8 max-w-3xl">
        <h1 className="text-3xl font-bold leading-tight sm:text-4xl">Resources</h1>
        <p className="mt-3 leading-7 text-muted-foreground">
          Download course documents or open further reading below. External links open in a
          new tab.
        </p>
        <nav aria-label="On this page" className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <a href="#downloads" className="text-primary-text underline underline-offset-2">
            Downloads ({downloads.length})
          </a>
          <a href="#further-reading" className="text-primary-text underline underline-offset-2">
            Further reading ({externalLinks.length})
          </a>
        </nav>
      </div>

      <div className="space-y-10">
        <ResourceList
          heading="Downloads"
          description="Documents you can save and read offline."
          resources={downloads}
        />
        <ResourceList
          heading="Further reading"
          description="External guidance and research checked before publication."
          resources={externalLinks}
        />
      </div>
    </div>
  )
}

function ResourceList({
  heading,
  description,
  resources,
}: {
  heading: string
  description: string
  resources: ListedResource[]
}) {
  const headingId = `${heading.toLowerCase().replaceAll(" ", "-")}-heading`

  return (
    <section id={headingId.replace("-heading", "")} aria-labelledby={headingId} className="scroll-mt-5">
      <h2
        id={headingId}
        className="text-2xl font-bold"
      >
        {heading}
      </h2>
      <p className="mt-1 text-sm leading-6 text-muted-foreground">{description}</p>
      <ul className="mt-4 divide-y border-y">
        {resources.map((resource) => {
          const isDownload = resource.kind === "local-download"
          return (
            <li
              key={`${resource.title}-${resource.url}`}
              className="py-5"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <h3 className="flex min-w-0 items-start gap-2 font-semibold">
                    <FileTextIcon
                      aria-hidden="true"
                      className="mt-0.5 size-5 shrink-0 text-primary-text"
                    />
                    <span className="break-words">{resource.title}</span>
                  </h3>
                  <AnalyticsResourceLink
                    className={buttonVariants({
                      variant: "resource",
                      className: "shrink-0",
                    })}
                    href={withToolkitBasePath(resource.url)}
                    download={isDownload || undefined}
                    target={isDownload ? undefined : "_blank"}
                    rel={isDownload ? undefined : "noopener noreferrer"}
                    event={isDownload ? "resource_download" : "resource_open"}
                    resourceId={analyticsResourceId(resource.url)}
                    moduleId={resource.moduleSlug}
                  >
                    {isDownload ? (
                      <DownloadIcon data-icon="inline-start" />
                    ) : (
                      <ExternalLinkIcon data-icon="inline-start" />
                    )}
                    {isDownload ? "Download" : "Open"}
                  </AnalyticsResourceLink>
                </div>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  {isDownload
                    ? [resource.format, formatFileSize(resource.sizeBytes)]
                        .filter(Boolean)
                        .join(" · ")
                    : "External link"}
                  {" · In "}
                  <Link
                    className="text-primary-text underline underline-offset-2"
                    href={resourceSourceHref(resource)}
                  >
                    {resource.moduleTitle}
                  </Link>
                </p>
                {resource.accessibleSummaryHtml ? (
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    An accessible text version is available in the linked topic.
                  </p>
                ) : null}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
