import assert from "node:assert/strict"
import { describe, it } from "node:test"

import {
  formatReflectionDownload,
  formatReflectionFile,
  reflectionKey,
} from "@/lib/reflections"

describe("reflection helpers", () => {
  it("uses the source prompt identifier in a stable namespaced key", () => {
    assert.equal(reflectionKey("topic-2", "step-4", "prompt-3"), "topic-2:step-4:prompt-3")
  })

  it("formats learner text as plain text with toolkit and topic context", () => {
    const key = reflectionKey("topic-2", "step-4", "prompt-3")
    const output = formatReflectionDownload({
      moduleTitle: "Topic 2: The Moderator Role",
      stepTitle: "Self-reflection",
      moduleSlug: "topic-2",
      stepId: "step-4",
      prompts: [
        { id: "prompt-3", prompt: "What support would help?", html: "" },
        { id: "prompt-4", prompt: "What will you do next?", html: "" },
      ],
      reflectionDrafts: { [key]: "<script>alert('private')</script>" },
    })

    assert.ok(output.includes("Mental Health Forum Moderator Training Toolkit"))
    assert.ok(output.includes("Topic: Topic 2: The Moderator Role"))
    assert.ok(output.includes("Prompt 1\nWhat support would help?"))
    assert.ok(output.includes("<script>alert('private')</script>"))
    assert.ok(output.includes("Prompt 2\nWhat will you do next?\n\nNot answered"))
    assert.ok(!output.includes("<html"))
  })

  it("formats learner text as a local PDF document", () => {
    const key = reflectionKey("topic-2", "step-4", "prompt-3")
    const options = {
      moduleTitle: "Topic 2: The Moderator Role",
      stepTitle: "Self-reflection",
      moduleSlug: "topic-2",
      stepId: "step-4",
      prompts: [{ id: "prompt-3", prompt: "What support would help?", html: "" }],
      reflectionDrafts: { [key]: "<script>alert('private')</script>" },
    }

    const pdf = formatReflectionFile(options, "pdf")
    assert.match(pdf, /^%PDF-1\.4/)
    assert.ok(pdf.includes("Mental Health Forum Moderator Training Toolkit"))
    assert.ok(pdf.includes("What support would help?"))
    assert.ok(pdf.includes("<script>alert\\('private'\\)</script>"))
    assert.ok(pdf.includes("%%EOF"))
  })
})
