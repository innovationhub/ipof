import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Use this toolkit for your organisation",
  description:
    "Basic instructions for charities and other organisations to fork and host their own copy of the moderator toolkit.",
}

export default function ReusePage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-8 lg:px-10">
      <h1 className="text-3xl font-bold leading-tight sm:text-4xl">
        Use this toolkit for your organisation
      </h1>
      <div className="course-prose mt-6 max-w-[72ch]">
        <p>
          Charities and other organisations can adapt and host their own copy.
          The code is available under the{" "}
          <a href="https://github.com/innovationhub/ipof/blob/main/LICENSE">
            MIT licence
          </a>
          . Training content and media retain their existing rights and credits.
          No learner accounts or database are needed; progress and reflections
          stay in each learner’s browser.
        </p>
        <h2>Fork and deploy</h2>
        <ol>
          <li>
            Sign in to GitHub, open the{" "}
            <a href="https://github.com/innovationhub/ipof">iPOF repository</a>
            , and select <strong>Fork</strong> to create your own copy.
          </li>
          <li>
            Update the organisation details, feedback links and accessibility
            contact in your copy. Keep the licence and training credits, and
            check permission for any third-party images or logos you reuse.
          </li>
          <li>
            In your fork, enable GitHub Actions if prompted. Select{" "}
            <strong>Actions → Build stakeholder release → Run workflow</strong>.
            Enter <code>/</code> for a whole website, or a path such as{" "}
            <code>/training</code> if it will sit within your existing website.
          </li>
          <li>
            When the workflow finishes, download the ZIP from your fork’s{" "}
            <strong>Releases</strong>. Ask your web team to extract it and upload
            its contents to that path on an HTTPS static web host.
          </li>
          <li>
            Open the hosted site and check navigation, videos, downloads and
            accessibility before sharing it with learners.
          </li>
        </ol>
        <p>
          Your web team can find local build instructions in the{" "}
          <a href="https://github.com/innovationhub/ipof#reuse-and-licence">
            repository README
          </a>
          .
        </p>
      </div>
    </div>
  )
}
