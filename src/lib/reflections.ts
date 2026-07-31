import type { CourseStep } from "@/content/course"

export const REFLECTION_DOWNLOAD_TITLE = "Mental Health Forum Moderator Training Toolkit"

type ReflectionPrompt = NonNullable<CourseStep["prompts"]>[number]

export function reflectionKey(moduleSlug: string, stepId: string, promptId: string) {
  return `${moduleSlug}:${stepId}:${promptId}`
}

export function formatReflectionDownload({
  moduleTitle,
  stepTitle,
  prompts,
  reflectionDrafts,
  moduleSlug,
  stepId,
}: {
  moduleTitle: string
  stepTitle: string
  prompts: readonly ReflectionPrompt[]
  reflectionDrafts: Record<string, string>
  moduleSlug: string
  stepId: string
}) {
  const answers = prompts
    .map((prompt, index) => {
      const answer = reflectionDrafts[reflectionKey(moduleSlug, stepId, prompt.id)]?.trim()
      return [
        `Prompt ${index + 1}`,
        prompt.prompt,
        "",
        answer || "Not answered",
      ].join("\n")
    })
    .join("\n\n---\n\n")

  return [
    REFLECTION_DOWNLOAD_TITLE,
    `Topic: ${moduleTitle}`,
    `Reflection: ${stepTitle}`,
    "",
    answers,
    "",
    "This file was downloaded from this browser. The toolkit does not add your name.",
  ].join("\n")
}
