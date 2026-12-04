import assert from "node:assert/strict"
import { describe, it } from "node:test"

import {
  CERTIFICATE_PASS_PERCENTAGE,
  certificateDownloadHtml,
  formatCertificateDate,
  isPassingQuizScore,
} from "@/lib/certificate"

describe("completion certificate", () => {
  it("uses an explicit, changeable pass threshold", () => {
    assert.equal(CERTIFICATE_PASS_PERCENTAGE, 80)
    assert.equal(isPassingQuizScore(7.99, 10), false)
    assert.equal(isPassingQuizScore(8, 10), true)
    assert.equal(isPassingQuizScore(4, 5), true)
    assert.equal(isPassingQuizScore(0, 0), false)
  })

  it("formats the locally stored completion date for learners", () => {
    assert.equal(formatCertificateDate("2026-08-11T12:00:00.000Z"), "11 August 2026")
    assert.equal(formatCertificateDate("not-a-date"), "Date unavailable")
  })

  it("creates a standalone, safe certificate download", () => {
    const html = certificateDownloadHtml({
      courseTitle: "Mental Health Forum Moderator Training",
      scoreLabel: "8 out of 10",
      completedDate: "11 August 2026",
      ipofLogoSrc: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
      lancasterLogoSrc: "data:image/png;base64,abc123",
    })

    assert.ok(html.includes("Certificate of recognition"))
    assert.ok(html.includes("Improving Peer Online Forums"))
    assert.ok(html.includes("Passed with a score of"))
    assert.ok(html.includes("<!doctype html>"))
    assert.ok(html.includes("Mental Health Forum Moderator Training"))
    assert.ok(html.includes("8 out of 10"))
    assert.ok(html.includes('alt="Improving Peer Online Forums"'))
    assert.ok(html.includes("data:image/jpeg;base64,/9j/4AAQSkZJRg=="))
    assert.ok(html.includes('alt="Lancaster University"'))
    assert.ok(html.includes("border: 3px solid #050505"))
    assert.ok(html.includes('class="certificate-frame"'))
    assert.ok(!html.includes("box-shadow: inset"))
    assert.ok(html.includes("@media (max-width: 700px)"))
    assert.ok(html.includes("not a formal qualification or accreditation"))
    assert.ok(!html.includes("2yellowhands.svg"))
    assert.doesNotMatch(html, /\b(name|learner|recipient)\s*:/i)
    assert.doesNotMatch(html, /\b(BHFT|Berkshire|NIHR|funder|funded)\b/i)
    assert.ok(
      !certificateDownloadHtml({
        courseTitle: "Course",
        scoreLabel: "8 out of 10",
        completedDate: "11 August 2026",
        ipofLogoSrc: "javascript:alert(1)",
      }).includes("javascript:alert")
    )
  })

  it("escapes certificate text supplied to the download", () => {
    const html = certificateDownloadHtml({
      courseTitle: "Course <name>",
      scoreLabel: "8 out of 10",
      completedDate: "11 August 2026",
    })

    assert.ok(html.includes("Course &lt;name&gt;"))
    assert.ok(!html.includes("Course <name>"))
  })

})
