import type { Metadata } from "next"
import { Suspense } from "react"

import { GlossaryBrowser } from "@/components/glossary-browser"

export const metadata: Metadata = {
  title: "Glossary",
  description: "Definitions for terms used in the Mental Health Forum Moderator Training.",
}

export default function GlossaryPage() {
  return (
    <div className="glossary-layout-container mx-auto max-w-6xl px-5 py-8 lg:px-10">
      <div className="mb-7 max-w-3xl">
        <h1 className="text-3xl font-bold leading-tight sm:text-4xl">Course glossary</h1>
        <p className="mt-3 leading-7 text-muted-foreground">
          Look up terms used in the course.
        </p>
      </div>
      <Suspense
        fallback={
          <div className="h-40 border-y bg-muted" aria-hidden="true" />
        }
      >
        <GlossaryBrowser />
      </Suspense>
    </div>
  )
}
