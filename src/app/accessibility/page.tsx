import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Accessibility",
  description:
    "Accessibility statement for the Mental Health Forum Moderator Training toolkit.",
}

export default function AccessibilityPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-8 lg:px-10">
      <h1 className="text-3xl font-bold leading-tight sm:text-4xl">
        Accessibility statement
      </h1>
      <div className="course-prose mt-6 max-w-[72ch]">
        <p>
          This statement applies to Mental Health Forum Moderator Training. This service is run
          by Berkshire Healthcare NHS Foundation Trust.
        </p>

        <h2>Using this training</h2>
        <p>
          We want as many people as possible to be able to use this training. You should be able
          to:
        </p>
        <ul>
          <li>zoom in up to 400% without text spilling off the screen</li>
          <li>resize text to 200% without losing content or functionality</li>
          <li>navigate using a keyboard</li>
          <li>use a screen reader</li>
          <li>use captions or a transcript for audio and video</li>
          <li>read an HTML alternative to each course PDF</li>
        </ul>

        <h2>Feedback and contact information</h2>
        <p>
          If you find an accessibility problem that is not listed on this page, or need
          information in a different format such as large print, easy read, audio or braille,
          email{" "}
          <a href="mailto:digital.marcomms@berkshire.nhs.uk">
            digital.marcomms@berkshire.nhs.uk
          </a>
          .
        </p>
        <p>
          Include the page address and a clear description of the problem. You can also include
          a screenshot if that is helpful. You do not need to tell us about your disability or
          health. We aim to respond to public queries within 5 working days.
        </p>

        <h2>Technical information about accessibility</h2>
        <p>
          Berkshire Healthcare NHS Foundation Trust is committed to making this service
          accessible, in accordance with the Public Sector Bodies (Websites and Mobile
          Applications) (No. 2) Accessibility Regulations 2018.
        </p>

        <h2>Compliance status</h2>
        <p>
          This service is partially compliant with the Web Content Accessibility Guidelines
          version 2.2 AA standard because of the non-compliances listed below.
        </p>

        <h2>Non-accessible content</h2>
        <h3>Captions and transcripts</h3>
        <p>
          Captions and transcripts are available for course audio and video. Their wording and
          timing have not yet completed human accuracy review, so some captions may not meet
          WCAG 2.2 success criterion 1.2.2 (Captions — Prerecorded).
        </p>

        <h3>PDF documents</h3>
        <p>
          Some downloadable course PDFs may not be fully accessible to screen-reader users. The
          same information is available as HTML in the relevant course topic. Contact us if you
          need it in another format.
        </p>

        <h2>What we are doing to improve accessibility</h2>
        <p>
          We are arranging a human review of captions and transcripts before public release.
          Accessible HTML versions are already available alongside downloadable course PDFs.
        </p>

        <h2>Preparation of this statement</h2>
        <p>
          This statement is maintained alongside the service and reviewed when the service
          changes.
        </p>
        <p>
          This service has been tested internally against WCAG 2.2 AA. A representative sample
          covered the home page, learning content, media, reflections, glossary, resources and
          quiz. Testing combined automated checks with manual keyboard, zoom, reflow, contrast
          and reduced-motion checks. An independent accessibility audit has not yet been
          completed.
        </p>

        <h2>Enforcement procedure</h2>
        <p>
          The Equality and Human Rights Commission (EHRC) is responsible for enforcing the
          Public Sector Bodies (Websites and Mobile Applications) (No. 2) Accessibility
          Regulations 2018 (the ‘accessibility regulations’). If you are not happy with how we
          respond to your complaint, contact the{" "}
          <a href="https://www.equalityadvisoryservice.com/">
            Equality Advisory and Support Service (EASS)
          </a>
          .
        </p>
      </div>
    </div>
  )
}
