import { withToolkitBasePath } from "./base-path"

export const CERTIFICATE_COURSE_TITLE = "Mental Health Forum Moderator Training"
export const CERTIFICATE_PASS_PERCENTAGE = 80
export const CERTIFICATE_AWARDING_BODY = "Improving Peer Online Forums"
export const CERTIFICATE_DOWNLOAD_FILENAME = "mental-health-forum-moderator-training-certificate.html"

export type CertificateDetails = {
  courseTitle: string
  scoreLabel: string
  completedDate: string
  ipofLogoSrc?: string
  lancasterLogoSrc?: string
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

const ALLOWED_IMAGE_PREFIXES = [
  "data:image/svg+xml",
  "data:image/png;base64,",
  "data:image/jpeg;base64,",
  "data:image/jpg;base64,",
]

function safeImageSrc(value: string | undefined) {
  if (!value) return undefined
  return ALLOWED_IMAGE_PREFIXES.some((prefix) => value.startsWith(prefix))
    ? escapeHtml(value)
    : undefined
}

async function embeddedImage(path: string) {
  try {
    const response = await fetch(withToolkitBasePath(path))
    if (!response.ok) return undefined
    const blob = await response.blob()
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(blob)
    })
  } catch {
    return undefined
  }
}

export async function downloadCertificateFile(
  details: Omit<CertificateDetails, "ipofLogoSrc" | "lancasterLogoSrc">
) {
  const [ipofLogoSrc, lancasterLogoSrc] = await Promise.all([
    embeddedImage("/course-assets/ipof-logo.jpg"),
    embeddedImage("/illustrations/lancaster-university.png"),
  ])

  const html = certificateDownloadHtml({ ...details, ipofLogoSrc, lancasterLogoSrc })
  await saveCertificateFile(html)
}

export async function saveCertificateFile(
  html: string,
  filename = CERTIFICATE_DOWNLOAD_FILENAME
) {
  const blob = new Blob([html], { type: "text/html;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.rel = "noopener"
  link.target = "_blank"
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}

export function certificateDownloadHtml(details: CertificateDetails) {
  const courseTitle = escapeHtml(details.courseTitle)
  const scoreLabel = escapeHtml(details.scoreLabel)
  const completedDate = escapeHtml(details.completedDate)
  const awardingBody = escapeHtml(CERTIFICATE_AWARDING_BODY)
  const ipofLogoSrc = safeImageSrc(details.ipofLogoSrc)
  const lancasterLogoSrc = safeImageSrc(details.lancasterLogoSrc)

  return `<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Certificate of recognition — ${courseTitle}</title>
  <style>
    * { box-sizing: border-box; }
    @page { size: A4 landscape; margin: 0; }
    body {
      margin: 0; padding: 24px; background: #eceff1; color: #18252f;
      font: 16px/1.5 "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif;
    }
    main {
      max-width: 1120px; margin: 0 auto; background: #fff;
      border: 3px solid #050505; padding: 5px;
    }
    .certificate-frame {
      border: 3px solid #050505; padding: 5px;
    }
    section {
      border: 2px solid #050505; padding: 48px 56px 36px;
      text-align: center; display: flex; flex-direction: column;
      min-height: 660px;
    }
    h1 {
      margin: 0; padding: 14px 0; font-size: 40px; font-weight: 400;
      letter-spacing: .06em; text-transform: uppercase;
      border-top: 1px solid #18252f; border-bottom: 1px solid #18252f;
    }
    .connective { margin: 22px 0 0; font-size: 18px; font-style: italic; }
    .statement { margin: 10px 0 0; font-size: 28px; font-weight: 700; line-height: 1.25; }
    .body-name { margin: 6px 0 0; font-size: 22px; font-weight: 700; }
    .result { margin: 30px 0 0; font-size: 20px; }
    .result strong { font-weight: 700; }
    .date { margin: 6px 0 0; font-size: 18px; font-style: italic; }
    .logos {
      margin-top: auto; padding-top: 40px;
      display: flex; align-items: flex-end; justify-content: center; gap: 72px;
    }
    .logos img { height: 64px; width: auto; }
    .note {
      max-width: 640px; margin: 28px auto 0; padding-top: 16px;
      border-top: 1px solid #d9e1dd; color: #52636e; font-size: 13px; line-height: 1.5;
    }
    @media print {
      body { padding: 0; background: #fff; }
      main { max-width: none; }
    }
    @media (max-width: 700px) {
      body { padding: 12px; font-size: 15px; }
      main { padding: 4px; }
      .certificate-frame { padding: 4px; }
      section { min-height: calc(100svh - 24px); padding: 28px 18px 24px; }
      h1 { padding: 10px 0; font-size: clamp(24px, 8vw, 32px); letter-spacing: .03em; }
      .connective { margin-top: 18px; font-size: 17px; }
      .statement { font-size: clamp(22px, 7vw, 26px); }
      .body-name { font-size: 20px; }
      .result { margin-top: 26px; font-size: 18px; }
      .logos { padding-top: 32px; flex-direction: column; gap: 20px; }
      .logos img { max-width: 100%; }
    }
  </style>
</head>
<body>
  <main>
    <div class="certificate-frame">
      <section aria-labelledby="certificate-title">
        <h1 id="certificate-title">Certificate of recognition</h1>
        <p class="connective">for completing the course</p>
        <p class="statement">${courseTitle}</p>
        <p class="connective">by</p>
        <p class="body-name">${awardingBody}</p>
        <p class="result">Passed with a score of <strong>${scoreLabel}</strong></p>
        <p class="date">${completedDate}</p>
        <div class="logos">
          ${ipofLogoSrc ? `<img src="${ipofLogoSrc}" alt="Improving Peer Online Forums">` : ""}
          ${lancasterLogoSrc ? `<img src="${lancasterLogoSrc}" alt="Lancaster University">` : ""}
        </div>
        <p class="note">This certificate recognises completion of the learning toolkit. It is not a formal qualification or accreditation.</p>
      </section>
    </div>
  </main>
</body>
</html>`
}
