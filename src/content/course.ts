import { z } from "zod"

import courseJson from "./generated/course-content.json"

// Avoid Zod's dynamic code generation under the site's script CSP.
z.config({ jitless: true })

const resourceSchema = z.object({
  title: z.string(),
  url: z.string(),
  type: z.string(),
  kind: z.enum(["local-download", "external"]),
  format: z.string().optional(),
  sizeBytes: z.number().int().positive().optional(),
  reviewStatus: z.string(),
  accessibleSummaryHtml: z.string().optional(),
})

const accordionItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  html: z.string(),
})

const activityOptionSchema = z.object({
  id: z.string(),
  label: z.string(),
})

const reflectionPromptSchema = z.object({
  id: z.string(),
  prompt: z.string(),
  html: z.string().optional(),
})

const quizOptionSchema = z.object({
  id: z.string(),
  label: z.string(),
  feedback: z.string(),
  correct: z.boolean(),
})

const quizQuestionSchema = z.object({
  id: z.string(),
  prompt: z.string(),
  mode: z.enum(["single", "multiple"]),
  options: z.array(quizOptionSchema),
})

const quizMatchSchema = z.object({
  id: z.string(),
  prompt: z.string(),
  answer: z.string(),
})

const supportingResourceSchema = z.object({
  id: z.string(),
  title: z.string(),
  url: z.string(),
  label: z.string(),
  resourceKind: z.enum(["local-download", "external"]),
  resourceFormat: z.string().optional(),
  resourceSizeBytes: z.number().int().positive().optional(),
  resourceReviewStatus: z.string().optional(),
  accessibleSummaryHtml: z.string().optional(),
})

const stepSchema = z.object({
  id: z.string(),
  type: z.string(),
  kind: z.enum([
    "title",
    "html",
    "accordion",
    "slides",
    "media",
    "reflection",
    "summary",
    "resource",
    "activity",
    "quiz",
  ]),
  title: z.string(),
  hidden: z.boolean(),
  order: z.number(),
  required: z.boolean(),
  html: z.string().optional(),
  contentReviewStatus: z.string().optional(),
  items: z.array(accordionItemSchema).optional(),
  mediaType: z.string().optional(),
  mediaUrl: z.string().optional(),
  externalMediaUrl: z.url().optional(),
  embedMediaUrl: z.url().optional(),
  mediaFormat: z.enum(["video", "audio"]).optional(),
  captionsUrl: z.string().optional(),
  mediaApprovalStatus: z
    .literal("technical-selection-pending-content-owner")
    .optional(),
  captionReviewStatus: z.literal("draft-timing-pending-human-review").optional(),
  transcript: z.string().optional(),
  tip: z.string().optional(),
  prompts: z.array(reflectionPromptSchema).optional(),
  imageUrl: z.string().optional(),
  imageAlt: z.string().optional(),
  reveals: z.array(accordionItemSchema).optional(),
  activityPrompt: z.string().optional(),
  activityOptions: z.array(activityOptionSchema).optional(),
  activityFeedback: z.string().optional(),
  instructions: z.string().optional(),
  url: z.string().optional(),
  label: z.string().optional(),
  resourceKind: z.enum(["local-download", "external"]).optional(),
  resourceFormat: z.string().optional(),
  resourceSizeBytes: z.number().int().positive().optional(),
  resourceReviewStatus: z.string().optional(),
  accessibleSummaryHtml: z.string().optional(),
  supportingResources: z.array(supportingResourceSchema).optional(),
  questions: z.array(quizQuestionSchema).optional(),
  maxAttempts: z.number().int().positive().optional(),
  matches: z.array(quizMatchSchema).optional(),
})

const moduleSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  menuTitle: z.string(),
  summary: z.string(),
  estimatedMinutes: z.number(),
  colour: z.string(),
  illustrationUrl: z.string().optional(),
  sourcePageId: z.string(),
  completionStepId: z.string().optional(),
  steps: z.array(stepSchema),
  resources: z.array(resourceSchema),
})

const finalQuizSchema = z.object({
  steps: z.array(stepSchema),
})

const glossaryTermSchema = z.object({
  term: z.string(),
  definition: z.string(),
})

const courseSchema = z.object({
  source: z.object({
    templateId: z.string(),
    referenceOnly: z.literal(true),
    runtimeDependency: z.literal(false),
    baselineSha256: z.string().length(64),
    baselineLastUpdatedAt: z.string(),
    mediaManifestPath: z.string(),
    mediaAssetCount: z.number().int().nonnegative(),
    runtimeAssetPolicyPath: z.string(),
    localCourseAssetCount: z.number().int().nonnegative(),
    downloadCount: z.number().int().nonnegative(),
    externalLinkCount: z.number().int().nonnegative(),
    navigation: z.string().optional(),
    theme: z.string().optional(),
    progressBar: z.string().optional(),
  }),
  title: z.string(),
  description: z.string(),
  modules: z.array(moduleSchema),
  finalQuiz: finalQuizSchema,
  glossary: z.array(glossaryTermSchema),
})

export const course = courseSchema.parse(courseJson)

export type Course = typeof course
export type CourseModule = Course["modules"][number]
export type CourseStep = CourseModule["steps"][number]
export type FinalQuizStep = Course["finalQuiz"]["steps"][number]
export type GlossaryTerm = Course["glossary"][number]
export type CourseResource = CourseModule["resources"][number]
export type ListedCourseResource = CourseResource & {
  moduleTitle: string
  moduleSlug: string
  sourceStepOrder?: number
  sourceResourceId?: string
}

export const modules = course.modules
export const finalQuiz = course.finalQuiz
export const learningModules = course.modules.filter((module) => module.slug !== "welcome")
export const topicModules = course.modules.filter((module) => /^topic-(?:[1-9]|10)-/.test(module.slug))
export const glossary = course.glossary

export function getModule(slug: string) {
  return modules.find((module) => module.slug === slug)
}

export function getNextModule(slug: string) {
  const index = learningModules.findIndex((module) => module.slug === slug)
  return index >= 0 ? learningModules[index + 1] : undefined
}

export function getPreviousModule(slug: string) {
  const index = learningModules.findIndex((module) => module.slug === slug)
  return index > 0 ? learningModules[index - 1] : undefined
}

export function allResources() {
  const byUrl = new Map<string, ListedCourseResource>()

  for (const courseModule of modules) {
    for (const resource of courseModule.resources) {
      if (!resource.url) continue
      const source = courseModule.steps
        .map((step) => {
          const supportingResource = step.supportingResources?.find(
            (item) => item.url === resource.url
          )
          if (supportingResource) {
            return {
              stepOrder: step.order,
              resourceId: supportingResource.id,
            }
          }
          if (step.html?.includes(resource.url)) return { stepOrder: step.order }
          return null
        })
        .find(Boolean)

      byUrl.set(`${resource.title}|${resource.url}`, {
        ...resource,
        moduleTitle: courseModule.title,
        moduleSlug: courseModule.slug,
        sourceStepOrder: source?.stepOrder,
        sourceResourceId: source?.resourceId,
      })
    }
  }

  return Array.from(byUrl.values())
}
