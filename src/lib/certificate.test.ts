import { afterEach, describe, expect, it, vi } from "vitest"

import {
  CERTIFICATE_PASS_PERCENTAGE,
  certificateDownloadHtml,
  formatCertificateDate,
  isPassingQuizScore,
  saveCertificateFile,
} from "@/lib/certificate"

describe("completion certificate", () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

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
      courseTitle: "Mental Health Forum Moderator Training",
      scoreLabel: "8 out of 10",
      completedDate: "11 August 2026",
      ipofLogoSrc: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
      lancasterLogoSrc: "data:image/png;base64,abc123",
    })

    expect(html).toContain("Certificate of recognition")
    expect(html).toContain("Improving Peer Online Forums")
    expect(html).toContain("Passed with a score of")
    expect(html).toContain("<!doctype html>")
    expect(html).toContain("Mental Health Forum Moderator Training")
    expect(html).toContain("8 out of 10")
    expect(html).toContain('alt="Improving Peer Online Forums"')
    expect(html).toContain("data:image/jpeg;base64,/9j/4AAQSkZJRg==")
    expect(html).toContain('alt="Lancaster University"')
    expect(html).toContain("border: 3px solid #050505")
    expect(html).toContain('class="certificate-frame"')
    expect(html).not.toContain("box-shadow: inset")
    expect(html).toContain("@media (max-width: 700px)")
    expect(html).toContain("not a formal qualification or accreditation")
    expect(html).not.toContain("2yellowhands.svg")
    expect(html).not.toMatch(/\b(name|learner|recipient)\s*:/i)
    expect(html).not.toMatch(/\b(BHFT|Berkshire|NIHR|funder|funded)\b/i)
    expect(
      certificateDownloadHtml({
        courseTitle: "Course",
        scoreLabel: "8 out of 10",
        completedDate: "11 August 2026",
        ipofLogoSrc: "javascript:alert(1)",
      })
    ).not.toContain("javascript:alert")
  })

  it("escapes certificate text supplied to the download", () => {
    const html = certificateDownloadHtml({
      courseTitle: "Course <name>",
      scoreLabel: "8 out of 10",
      completedDate: "11 August 2026",
    })

    expect(html).toContain("Course &lt;name&gt;")
    expect(html).not.toContain("Course <name>")
  })

  it("downloads from an attached link so mobile browsers receive a user-initiated file action", async () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:certificate")
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined)
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => undefined)

    await saveCertificateFile("<!doctype html><title>Certificate</title>")

    expect(click).toHaveBeenCalled()
    expect(URL.createObjectURL).toHaveBeenCalledWith(expect.any(Blob))
    expect(
      document.querySelector(
        `a[download="mental-health-forum-moderator-training-certificate.html"]`
      )
    ).toBeNull()
  })
})
