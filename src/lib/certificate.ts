import { withToolkitBasePath } from "./base-path"

export const CERTIFICATE_COURSE_TITLE = "Mental Health Forum Moderator Training"
export const CERTIFICATE_PASS_PERCENTAGE = 80
export const CERTIFICATE_DOWNLOAD_FILENAME = "mental-health-forum-moderator-training-certificate.html"

export type CertificateDetails = {
  courseTitle: string
  scoreLabel: string
  completedDate: string
  illustrationSrc?: string
}

export function isPassingQuizScore(score: number, total: number) {
  return total > 0 && (score / total) * 100 >= CERTIFICATE_PASS_PERCENTAGE
}

export function formatCertificateDate(completedAt: string) {
  const date = new Date(completedAt)
  if (Number.isNaN(date.getTime())) return "Date unavailable"

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date)
}

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      })[character] ?? character
  )
}

export function certificateDownloadHtml(details: CertificateDetails) {
  const courseTitle = escapeHtml(details.courseTitle)
  const scoreLabel = escapeHtml(details.scoreLabel)
  const completedDate = escapeHtml(details.completedDate)
  const illustrationSrc = details.illustrationSrc?.startsWith("data:image/svg+xml")
    ? escapeHtml(details.illustrationSrc)
    : undefined

  return `<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Certificate of recognition — ${courseTitle}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 32px; background: #f6f8f5; color: #18252f; font: 16px/1.6 Arial, Helvetica, sans-serif; }
    main { max-width: 960px; margin: 0 auto; border: 3px solid #004b93; background: #fff; padding: 12px; }
    section { min-height: 600px; border: 1px solid #d9e1dd; padding: 64px; text-align: center; display: grid; align-content: center; }
    .mark { width: 64px; height: 64px; margin: 0 auto 28px; border-radius: 50%; background: #005eb8; color: #fff; display: grid; place-items: center; font-size: 32px; }
    .illustration { width: 186px; height: auto; margin: 0 auto 24px; }
    .eyebrow { margin: 0 0 12px; color: #005eb8; font-size: 14px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
    h1 { max-width: 760px; margin: 0 auto; font-size: 40px; line-height: 1.2; }
    .recognition { margin: 24px 0 0; font-size: 20px; }
    dl { margin: 36px auto 0; padding: 24px 0; max-width: 620px; border-block: 1px solid #d9e1dd; display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
    dt { color: #52636e; font-size: 14px; }
    dd { margin: 4px 0 0; font-size: 20px; font-weight: 700; }
    .note { max-width: 620px; margin: 28px auto 0; color: #52636e; font-size: 14px; }
    @media print { body { padding: 0; background: #fff; } main { max-width: none; } }
  </style>
</head>
<body>
  <main>
    <section aria-labelledby="certificate-title">
      ${illustrationSrc ? `<img class="illustration" src="${illustrationSrc}" alt="">` : ""}
      <div class="mark" aria-hidden="true">✓</div>
      <p class="eyebrow">Certificate of recognition</p>
      <h1 id="certificate-title">${courseTitle}</h1>
      <p class="recognition">This certificate recognises successful completion of the knowledge check.</p>
      <dl>
        <div><dt>Score</dt><dd>${scoreLabel}</dd></div>
        <div><dt>Date completed</dt><dd>${completedDate}</dd></div>
      </dl>
      <p class="note">This certificate recognises completion of the learning toolkit. It is not a formal qualification or accreditation.</p>
    </section>
  </main>
</body>
</html>`
}

export async function downloadCertificateFile(
  details: Omit<CertificateDetails, "illustrationSrc">
) {
  let illustrationSrc: string | undefined
  try {
    const response = await fetch(withToolkitBasePath("/illustrations/2yellowhands.svg"))
    if (response.ok) {
      const illustrationBlob = await response.blob()
      illustrationSrc = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(illustrationBlob)
      })
    }
  } catch {

  }

  const html = certificateDownloadHtml({ ...details, illustrationSrc })
  const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }))
  const link = document.createElement("a")
  link.href = url
  link.download = CERTIFICATE_DOWNLOAD_FILENAME
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}