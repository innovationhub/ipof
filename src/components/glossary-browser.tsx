"use client"

import * as React from "react"
import { ArrowLeftIcon, SearchIcon, XIcon } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"

import { Button } from "@/components/ui/button"
import { glossary, modules } from "@/content/course"
import {
  GLOSSARY_INDEX_KEYS,
  filterGlossaryTerms,
  glossaryIndexLabel,
  glossarySectionId,
  groupGlossaryTerms,
} from "@/lib/glossary"
import { safeModuleReturnPath } from "@/lib/navigation"

export function GlossaryBrowser() {
  const searchParams = useSearchParams()
  const [query, setQuery] = React.useState("")
  const searchInputRef = React.useRef<HTMLInputElement>(null)
  const returnPath = safeModuleReturnPath(searchParams.get("returnTo"))
  const returnModule = returnPath
    ? modules.find((module) => returnPath.startsWith(`/modules/${module.slug}`))
    : undefined
  const filtered = filterGlossaryTerms(glossary, query)
  const groups = groupGlossaryTerms(filtered)
  const shownGroups = new Set(groups.map((group) => group.key))
  const allGroups = new Set(groupGlossaryTerms(glossary).map((group) => group.key))
  const hasQuery = query.trim().length > 0

  function clearSearch() {
    setQuery("")
    searchInputRef.current?.focus()
  }

  return (
    <div>
      {returnPath ? (
        <Link
          href={returnPath}
          className="mb-5 inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-medium text-primary-text underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-4" />
          Back to {returnModule?.menuTitle ?? "learning"}
        </Link>
      ) : null}

      <div className="border-y bg-card">
        <form
          role="search"
          className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-end sm:justify-between sm:px-5"
          onSubmit={(event) => event.preventDefault()}
        >
          <div className="w-full max-w-2xl">
            <label htmlFor="glossary-search" className="text-sm font-semibold">
              Search glossary
            </label>
            <div className="mt-2 flex min-h-12 items-center gap-2 rounded-lg border bg-background px-3 focus-within:ring-3 focus-within:ring-ring/35">
              <SearchIcon
                aria-hidden="true"
                className="size-5 shrink-0 text-muted-foreground"
              />
              <input
                ref={searchInputRef}
                id="glossary-search"
                name="glossary-search"
                type="search"
                autoComplete="off"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="min-w-0 flex-1 self-stretch bg-transparent text-base outline-none placeholder:text-muted-foreground"
                placeholder="Search terms and definitions"
              />
              {hasQuery ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="shrink-0"
                  onClick={clearSearch}
                >
                  <XIcon aria-hidden="true" />
                  <span className="sr-only">Clear glossary search</span>
                </Button>
              ) : null}
            </div>
          </div>
          <p
            role="status"
            aria-live="polite"
            className="shrink-0 pb-1 text-sm text-muted-foreground"
          >
            {hasQuery
              ? `${filtered.length} ${filtered.length === 1 ? "result" : "results"}`
              : `${glossary.length} terms`}
          </p>
        </form>

        <nav aria-label="Glossary index" className="border-t px-3 py-2 sm:px-4">
          <p className="sr-only">
            Choose an available section to move to its definitions.
          </p>
          <div className="flex flex-wrap">
            {GLOSSARY_INDEX_KEYS.map((key) => {
              const label = glossaryIndexLabel(key)
              const exists = allGroups.has(key)
              const isShown = shownGroups.has(key)
              return isShown ? (
                <a
                  key={key}
                  href={`#${glossarySectionId(key)}`}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md px-2 text-sm font-semibold text-primary-text hover:bg-muted focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  aria-label={`Go to ${label} glossary terms`}
                >
                  {key === "symbols" ? "#" : label}
                </a>
              ) : (
                <span
                  key={key}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center px-2 text-sm text-muted-foreground/55"
                  aria-label={
                    exists && hasQuery
                      ? `${label} has no matching terms`
                      : `${label} has no glossary terms`
                  }
                  aria-disabled="true"
                >
                  {key === "symbols" ? "#" : label}
                </span>
              )
            })}
          </div>
        </nav>
      </div>

      {groups.length ? (
        <div className="glossary-reference mt-8 space-y-10">
          {groups.map((group) => {
            const label = glossaryIndexLabel(group.key)
            return (
              <section
                key={group.key}
                aria-labelledby={glossarySectionId(group.key)}
              >
                <div className="glossary-group-layout">
                  <h2
                    id={glossarySectionId(group.key)}
                    tabIndex={-1}
                    className="scroll-mt-20 text-xl font-bold text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 lg:scroll-mt-6"
                  >
                    {label}
                  </h2>
                  <dl className="border-t">
                    {group.terms.map((term) => (
                      <div
                        key={term.term}
                        className="glossary-term-row border-b py-4"
                      >
                        <dt className="min-w-0 break-words font-semibold leading-7 text-primary-text">
                          {term.term}
                        </dt>
                        <dd className="min-w-0 max-w-[70ch] break-words leading-7 text-foreground">
                          {term.definition}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </section>
            )
          })}
        </div>
      ) : (
        <div
          className="mt-8 border-y py-10 text-center"
          role="region"
          aria-label="No glossary results"
        >
          <h2 className="text-xl font-semibold">No matching terms</h2>
          <p className="mx-auto mt-2 max-w-prose leading-7 text-muted-foreground">
            Try a different word or clear the search to browse all definitions.
          </p>
          <Button type="button" variant="outline" className="mt-5" onClick={clearSearch}>
            Clear search
          </Button>
        </div>
      )}
    </div>
  )
}
