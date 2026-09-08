"use client"

import {
  ArrowRightIcon,
  BookOpenIcon,
  Clock3Icon,
  FileTextIcon,
  HardDriveIcon,
  InfoIcon,
  ListChecksIcon,
  QuoteIcon,
} from "lucide-react"
import Image from "next/image"
import Link from "next/link"

import { ModuleCard } from "@/components/module-card"
import { ResetProgressDialog } from "@/components/reset-progress-dialog"
import { buttonVariants } from "@/components/ui/button"
import { Progress, ProgressIndicator, ProgressTrack } from "@/components/ui/progress"
import { modules, topicModules } from "@/content/course"
import { useCourseProgress } from "@/hooks/use-course-progress"
import { progressSummary } from "@/lib/progress"
import { withToolkitBasePath } from "@/lib/base-path"
import { cn } from "@/lib/utils"

const references = modules
  .find((module) => module.slug === "topic-9-ongoing-learning")
  ?.steps.find((step) => step.title === "References")

type JourneyLink = {
  title: string
  description: string
  href: string
  icon: typeof FileTextIcon
}

const BANNER_TILES = [
  { src: "/course-assets/topic1-edit.png", color: "var(--ipof-chart-1)" },
  { src: "/course-assets/topic2-edit.png", color: "var(--ipof-chart-2)" },
  { src: "/course-assets/topic3-edit.png", color: "var(--ipof-chart-3)" },
  { src: "/course-assets/topic4-edit.png", color: "var(--ipof-chart-4)" },
  { src: "/course-assets/topic5-edit.png", color: "var(--ipof-chart-5)" },
  { src: "/course-assets/topic6-edit.png", color: "var(--ipof-chart-1)" },
  { src: "/course-assets/topic7-edit.png", color: "var(--ipof-chart-2)" },
  { src: "/course-assets/topic8-edit.png", color: "var(--ipof-chart-3)" },
  { src: "/course-assets/topic9-edit.png", color: "var(--ipof-chart-4)" },
  { src: "/course-assets/course-summary.png", color: "var(--ipof-chart-5)" },
]

function JourneyLinks({
  heading,
  description,
  links,
}: {
  heading: string
  description: string
  links: JourneyLink[]
}) {
  return (
    <section aria-labelledby={`${heading.toLowerCase().replaceAll(" ", "-")}-heading`}>
      <div className="mb-4">
        <h2
          id={`${heading.toLowerCase().replaceAll(" ", "-")}-heading`}
          className="text-2xl font-bold"
        >
          {heading}
        </h2>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
          {description}
        </p>
      </div>
      <div className="divide-y rounded-xl border bg-card">
        {links.map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.title}
              href={item.href}
              className="group flex min-h-20 items-center gap-4 px-4 py-4 hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/50 sm:px-5"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted text-primary-text">
                <Icon aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{item.title}</span>
                <span className="mt-0.5 block text-sm leading-6 text-muted-foreground">
                  {item.description}
                </span>
              </span>
              <ArrowRightIcon
                aria-hidden="true"
                className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
              />
            </Link>
          )
        })}
      </div>
    </section>
  )
}

export function Dashboard() {
  const { progress } = useCourseProgress()
  const summary = progressSummary(topicModules, progress)
  const savedModule = progress.lastLocation
    ? modules.find((module) => module.slug === progress.lastLocation?.moduleSlug)
    : undefined
  const targetModule = savedModule ?? topicModules[0]
  const savedStep = savedModule?.steps.find(
    (step) => step.id === progress.lastLocation?.stepId
  )
  const primaryHref =
    savedStep && savedStep.order > 1
      ? `/modules/${targetModule.slug}/${savedStep.order}`
      : `/modules/${targetModule.slug}`
  const primaryLabel = savedModule
    ? `Resume ${savedModule.menuTitle.replace(/^Topic \d+:\s*/, "")}`
    : "Start Topic 1"

  const supportingLinks: JourneyLink[] = [
    {
      title: "Glossary",
      description: "Look up terms used throughout the training.",
      href: "/glossary",
      icon: BookOpenIcon,
    },
    ...(references
      ? [
          {
            title: "References",
            description: "View the sources cited in the course.",
            href:
              references.order > 1
                ? `/modules/topic-9-ongoing-learning/${references.order}`
                : "/modules/topic-9-ongoing-learning",
            icon: QuoteIcon,
          },
        ]
      : []),
    {
      title: "Resources",
      description: "Open downloads, practical guidance and further reading.",
      href: "/resources",
      icon: FileTextIcon,
    },
    {
      title: "About this toolkit",
      description: "Who created the training, and how it was funded.",
      href: "/about",
      icon: InfoIcon,
    },
  ]

  return (
    <div className="min-h-dvh bg-background">
      <div
        aria-hidden="true"
        className="grid h-16 grid-cols-3 border-b sm:grid-cols-5 lg:h-[88px] lg:grid-cols-10"
      >
        {BANNER_TILES.map((tile, index) => (
          <div
            key={tile.src}
            className={cn(
              "relative overflow-hidden bg-white",
              index >= 3 && index < 5 && "hidden sm:block",
              index >= 5 && "hidden lg:block"
            )}
          >
            <Image
              src={withToolkitBasePath(tile.src)}
              alt=""
              width={240}
              height={240}
              className="size-full object-cover"
              unoptimized
            />
            <span
              className="absolute inset-x-0 bottom-0 h-1"
              style={{ backgroundColor: tile.color }}
            />
          </div>
        ))}
      </div>
      <header className="border-b bg-card">
        <div className="mx-auto max-w-7xl px-5 py-8 lg:px-10 lg:py-10">
          <div className="max-w-3xl flow-root">
            <div className="float-right mb-3 ml-4 size-24 overflow-hidden rounded-full bg-white sm:-mt-6 sm:-mr-8 sm:ml-5 sm:size-44">
              <Image
                src={withToolkitBasePath("/course-assets/ipof-logo.jpg")}
                alt="Improving Peer Online Forums"
                width={500}
                height={500}
                className="size-full object-cover"
                priority
                unoptimized
              />
            </div>
            <p className="mb-3 text-sm font-semibold tracking-wide text-primary-text uppercase">
              Self-paced learning toolkit
            </p>
            <h1 className="max-w-4xl text-2xl font-bold leading-tight text-foreground sm:text-3xl">
              Mental Health Forum Moderator Training
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-muted-foreground">
              Work through ten short topics, including the course summary and final
              self-reflection, then choose whether to complete the quiz.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link className={buttonVariants({ size: "lg" })} href={primaryHref}>
              {primaryLabel}
              <ArrowRightIcon data-icon="inline-end" />
            </Link>
            <a
              href="#topics"
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              View all topics
            </a>
          </div>
          <ul className="mt-7 flex flex-col gap-2 border-t pt-5 text-sm text-muted-foreground sm:flex-row sm:flex-wrap sm:gap-x-7 sm:gap-y-3">
            <li className="flex items-center gap-2">
              <ListChecksIcon aria-hidden="true" className="size-4 text-primary-text" />
              Ten learning topics
            </li>
            <li className="flex items-center gap-2">
              <Clock3Icon aria-hidden="true" className="size-4 text-primary-text" />
              About 15 minutes each
            </li>
            <li className="flex items-center gap-2">
              <HardDriveIcon aria-hidden="true" className="size-4 text-primary-text" />
              Saves on this device
            </li>
          </ul>
        </div>
      </header>

      <div className="dashboard-layout-container">
        <div className="dashboard-layout-grid mx-auto max-w-7xl gap-10 px-5 py-8 lg:px-10">
          <div className="flex min-w-0 flex-col gap-10">
            <section id="topics" aria-labelledby="topics-heading" className="scroll-mt-5">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 id="topics-heading" className="text-2xl font-bold">
                    Learning topics
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    Each topic takes about 15 minutes. You can complete them in any order.
                  </p>
                </div>
                <ResetProgressDialog className="self-start sm:self-center" />
              </div>
              <div className="overflow-hidden rounded-xl border bg-card">
                {topicModules.map((module) => (
                  <ModuleCard key={module.slug} module={module} progress={progress} />
                ))}
              </div>
            </section>

            <JourneyLinks
              heading="Reference and support"
              description="Use these alongside any topic whenever you need them."
              links={supportingLinks}
            />
          </div>

          <aside aria-label="Course progress" className="lg:sticky lg:top-6 lg:self-start">
            <div className="overflow-hidden rounded-xl border bg-card">
              <div className="border-b border-primary/15 bg-primary/5 p-5">
                <p className="text-sm font-semibold text-primary-text">Overall progress</p>
                <div className="mt-1 flex items-end justify-between gap-4">
                  <h2 className="text-3xl font-bold tabular-nums">
                    {Math.round(summary.average)}%
                  </h2>
                  <p className="pb-1 text-sm text-muted-foreground">
                    {summary.complete} of {summary.total} topics complete
                    <span className="sr-only">
                      {summary.percentage}% of topics complete.
                    </span>
                  </p>
                </div>
              </div>
              <div className="p-5">
                <Progress value={summary.average} className="mt-4" aria-label="Overall progress">
                  <ProgressTrack className="h-2">
                    <ProgressIndicator />
                  </ProgressTrack>
                </Progress>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">
                  Based on the steps you have completed across all topics.
                </p>
                <div className="mt-5 border-t pt-5">
                  <p className="flex items-center gap-2 font-medium">
                    <HardDriveIcon aria-hidden="true" className="size-4 text-primary-text" />
                    Saved on this device
                  </p>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    Progress and reflections stay in this browser. They do not follow you to
                    another device.
                  </p>
                  {savedModule ? (
                    <Link
                      href={primaryHref}
                      className={cn(
                        buttonVariants({ variant: "outline" }),
                        "mt-4 w-full"
                      )}
                    >
                      Resume learning
                      <ArrowRightIcon data-icon="inline-end" />
                    </Link>
                  ) : null}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
