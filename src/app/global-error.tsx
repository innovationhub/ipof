"use client"

import * as Sentry from "@sentry/nextjs"
import { useEffect, useRef } from "react"

import { Button } from "@/components/ui/button"
import { withToolkitBasePath } from "@/lib/base-path"

import "./globals.css"

export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    Sentry.captureException(error)
    heading.current?.focus()
  }, [error])

  return (
    <html lang="en">
      <head><title>Unable to load page | Moderator Training</title></head>
      <body>
        <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-5 px-6 py-12">
          <h1 ref={heading} tabIndex={-1} className="text-3xl font-semibold outline-none">
            We couldn’t load this page
          </h1>
          <p>Try again, or return to the toolkit homepage.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Button onClick={retry}>Try again</Button>
            <a href={withToolkitBasePath("/")} className="text-primary underline focus-visible:outline-2 focus-visible:outline-offset-4">
              Return to the homepage
            </a>
          </div>
        </main>
      </body>
    </html>
  )
}
