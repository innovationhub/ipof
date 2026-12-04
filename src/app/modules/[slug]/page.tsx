import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { ModuleReader } from "@/components/module-reader"
import { getModule, modules } from "@/content/course"

type ModulePageProps = {
  params: Promise<{ slug: string }>
}

export const dynamicParams = false

export function generateStaticParams() {
  return modules.map((module) => ({ slug: module.slug }))
}

export async function generateMetadata({ params }: ModulePageProps): Promise<Metadata> {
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

export default async function ModulePage({ params }: ModulePageProps) {
  const { slug } = await params
  const courseModule = getModule(slug)

  if (!courseModule) notFound()

  return (
    <Suspense
      fallback={
        <div className="min-h-dvh px-5 py-8 lg:px-10">
          <p className="text-sm text-muted-foreground">Loading module...</p>
        </div>
      }
    >
      <ModuleReader module={courseModule} stepIndex={0} />
    </Suspense>
  )
}
