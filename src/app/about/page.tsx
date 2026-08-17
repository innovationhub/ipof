import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "About",
  description:
    "How the Mental Health Forum Moderator Training toolkit was created and funded.",
}

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-8 lg:px-10">
      <h1 className="text-3xl font-bold leading-tight sm:text-4xl">
        About this toolkit
      </h1>
      <div className="course-prose mt-6 max-w-[72ch]">
        <p>
          This toolkit has been created by researchers involved in the iPOF Study at
          Lancaster University and a co-design group which included people with personal
          experience of using mental health forums and working in them as moderators. Over
          two years, the group met monthly online to discuss what skills and knowledge
          moderators need and to shape the content of the training. We reviewed existing
          resources and identified key topics to include, ensuring the training would be
          relevant and useful for moderators from different backgrounds.
        </p>
        <p>
          The training was developed through ongoing feedback and collaboration,
          incorporating real-life examples to make it practical and engaging, and was
          informed by our research to understand the needs of moderators. The final product
          includes short animations, quizzes, and reflective questions to help moderators
          apply what they learn. Participants felt their input was valued and had a real
          impact on the training. This collaborative process resulted in a comprehensive
          training resource designed to better prepare moderators to support and maintain
          safe, helpful online mental health communities.
        </p>
        <p>
          Further details are available from the{" "}
          <a href="https://www.lancaster.ac.uk/health-and-medicine/research/spectrum/research/ipof/who-did-we-work-with-/">
            iPOF Study at Lancaster University
          </a>
          .
        </p>

        <h2>Funding</h2>
        <p>
          This project is funded by the National Institute for Health and Social Care
          Research (NIHR), 134035. The views expressed are those of the authors and not
          necessarily those of the NIHR or the Department of Health and Social Care.
        </p>
      </div>
    </div>
  )
}