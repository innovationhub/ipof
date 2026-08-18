import { describe, expect, it } from "vitest"

import {
  CERTIFICATE_PASS_PERCENTAGE,
  certificateDownloadHtml,
  formatCertificateDate,
  isPassingQuizScore,
} from "@/lib/certificate"

describe("completion certificate", () => {
  it("uses an explicit, changeable pass threshold", () => {
    expect(CERTIFICATE_PASS_PERCENTAGE).toBe(80)
    expect(isPassingQuizScore(7.99, 10)).toBe(false)
    expect(isPassingQuizScore(8, 10)).toBe(true)
    expect(isPassingQuizScore(4, 5)).toBe(true)
    expect(isPassingQuizScore(0, 0)).toBe(false)
  })

  it("formats the locally stored completion date for learners", () => {
    expect(formatCertificateDate("2026-08-11T12:00:00.000Z")).toBe("11 August 2026")
    expect(formatCertificateDate("not-a-date")).toBe("Date unavailable")
  })

  it("creates a standalone, safe certificate download", () => {
    const html = certificateDownloadHtml({
      courseTitle: "Course <name>",
      scoreLabel: "8 out of 10",
      completedDate: "11 August 2026",
    })

    expect(html).toContain("Certificate of recognition")
    expect(html).toContain("Improving Peer Online Forums")
    expect(html).toContain("Passed with a score of")
    expect(html).toContain("<!doctype html>")
    expect(html).toContain("Course &lt;name&gt;")
    expect(html).not.toContain("Course <name>")
    expect(html).toContain("8 out of 10")
    expect(html).toContain("not a formal qualification or accreditation")
    expect(
      certificateDownloadHtml({
        courseTitle: "Course",
        scoreLabel: "8 out of 10",
        completedDate: "11 August 2026",
        ipofLogoSrc: "javascript:alert(1)",
      })
    ).not.toContain("javascript:alert")
  })
})
