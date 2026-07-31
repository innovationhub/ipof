import type { GlossaryTerm } from "@/content/course"

export const GLOSSARY_INDEX_KEYS = [
  "symbols",
  ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""),
] as const

export type GlossaryIndexKey = (typeof GLOSSARY_INDEX_KEYS)[number]

export function glossaryIndexKey(term: string): GlossaryIndexKey {
  const firstCharacter = term.trim().charAt(0).toUpperCase()
  return /^[A-Z]$/.test(firstCharacter)
    ? (firstCharacter as GlossaryIndexKey)
    : "symbols"
}

export function glossaryIndexLabel(key: GlossaryIndexKey) {
  return key === "symbols" ? "Symbols" : key
}

export function glossarySectionId(key: GlossaryIndexKey) {
  return `glossary-section-${key.toLowerCase()}`
}

export function filterGlossaryTerms(terms: GlossaryTerm[], query: string) {
  const normalisedQuery = query.trim().toLocaleLowerCase("en-GB")
  if (!normalisedQuery) return terms

  return terms.filter((term) =>
    `${term.term} ${term.definition}`
      .toLocaleLowerCase("en-GB")
      .includes(normalisedQuery)
  )
}

export function groupGlossaryTerms(terms: GlossaryTerm[]) {
  const groups = new Map<GlossaryIndexKey, GlossaryTerm[]>()
  for (const term of terms) {
    const key = glossaryIndexKey(term.term)
    groups.set(key, [...(groups.get(key) ?? []), term])
  }

  return GLOSSARY_INDEX_KEYS.flatMap((key) => {
    const groupedTerms = groups.get(key)
    return groupedTerms?.length ? [{ key, terms: groupedTerms }] : []
  })
}
