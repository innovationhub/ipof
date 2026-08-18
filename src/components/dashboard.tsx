"use client"

import {
  ArrowRightIcon,
  BookOpenIcon,
  Clock3Icon,
  FileCheck2Icon,
  FileQuestionIcon,
  FileTextIcon,
  HardDriveIcon,
  InfoIcon,
  ListChecksIcon,
  QuoteIcon,
} from "lucide-react"
import Link from "next/link"

import { ModuleCard } from "@/components/module-card"
import { ResetProgressDialog } from "@/components/reset-progress-dialog"
import { buttonVariants } from "@/components/ui/button"
import { Progress, ProgressIndicator, ProgressTrack } from "@/components/ui/progress"
import { modules, topicModules } from "@/content/course"
import { useCourseProgress } from "@/hooks/use-course-progress"
import { progressSummary } from "@/lib/progress"
import { cn } from "@/lib/utils"

const courseSummary = modules.find((module) => module.slug === "topic-10-course-summary")
const finalModule = modules.find(
  (module) => module.slug === "quiz-and-final-self-reflection"
)
const finalReflection = finalModule?.steps.find((step) => step.kind === "reflection")
const references = modules
  .find((module) => module.slug === "topic-9-ongoing-learning")
  ?.steps.find((step) => step.title === "References")

type JourneyLink = {
  title: string
  description: string
  href: string
  icon: typeof FileTextIcon
}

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
  const primaryHref = `/modules/${targetModule.slug}${
    savedStep ? `?step=${savedStep.order}` : ""
  }`
  const primaryLabel = savedModule
    ? `Resume ${savedModule.menuTitle.replace(/^Topic \d+:\s*/, "")}`
    : "Start Topic 1"

  const afterTopicLinks: JourneyLink[] = [
    ...(courseSummary
      ? [
          {
            title: "Course Summary",
            description: "Review the main points from all nine topics.",
            href: `/modules/${courseSummary.slug}`,
            icon: FileCheck2Icon,
          },
        ]
      : []),
    ...(finalModule && finalReflection
      ? [
          {
            title: "Final self-reflection",
            description: "Record what you will take forward from the training.",
            href: `/modules/${finalModule.slug}?step=${finalReflection.order}`,
            icon: FileTextIcon,
          },
        ]
      : []),
    {
      title: "Final quiz",
      description: "Check your understanding with ten questions.",
      href: "/quiz",
      icon: FileQuestionIcon,
    },
  ]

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
            href: `/modules/topic-9-ongoing-learning?step=${references.order}`,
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
      <header className="border-b bg-card">
        <div className="mx-auto max-w-7xl px-5 py-8 lg:px-10 lg:py-10">
          <p className="mb-3 text-sm font-semibold tracking-wide text-primary-text uppercase">
            Self-paced learning toolkit
          </p>
          <h1 className="max-w-4xl text-3xl font-bold leading-tight text-foreground sm:text-4xl">
            Mental Health Forum Moderator Training
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-muted-foreground">
            Work through nine short topics, then use the course summary, final
            self-reflection and quiz.
          </p>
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
              Nine learning topics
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
              heading="After the topics"
              description="These sections are always available; you do not need to complete every topic first."
              links={afterTopicLinks}
            />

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
