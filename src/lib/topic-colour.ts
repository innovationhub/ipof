import { topicModules } from "@/content/course"

const TOPIC_COLOUR_VARS = [
  "--ipof-chart-1",
  "--ipof-chart-2",
  "--ipof-chart-3",
  "--ipof-chart-4",
  "--ipof-chart-5",
] as const

export function topicColour(slug: string) {
  const index = topicModules.findIndex((module) => module.slug === slug)
  if (index === -1) return undefined
  return `var(${TOPIC_COLOUR_VARS[index % TOPIC_COLOUR_VARS.length]})`
}