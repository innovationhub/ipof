import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { ModuleReader } from "@/components/module-reader"
import { getModule, modules } from "@/content/course"

type ModuleStepPageProps = {
  params: Promise<{ slug: string; step: string }>
}

export const dynamicParams = false

export function generateStaticParams() {
  return modules.flatMap((module) =>
    module.steps.slice(1).map((_, index) => ({
      slug: module.slug,
      step: String(index + 2),
    }))
  )
}

export async function generateMetadata({ params }: ModuleStepPageProps): Promise<Metadata> {
  const { slug } = await params
  const courseModule = getModule(slug)

  if (!courseModule) {
    return {
      title: "Module not found",
    }
  }

  return {
    title: courseModule.title,
    description: courseModule.summary,
  }
}

export default async function ModuleStepPage({ params }: ModuleStepPageProps) {
  const { slug, step } = await params
  const courseModule = getModule(slug)

  if (!courseModule) notFound()

  const stepNumber = Number(step)
  if (!Number.isInteger(stepNumber) || stepNumber < 2 || stepNumber > courseModule.steps.length) {
    notFound()
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-dvh px-5 py-8 lg:px-10">
          <p className="text-sm text-muted-foreground">Loading module...</p>
        </div>
      }
    >
      <ModuleReader module={courseModule} stepIndex={stepNumber - 1} />
    </Suspense>
  )
}
