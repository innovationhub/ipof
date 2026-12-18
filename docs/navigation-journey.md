# Navigation Journey

The toolkit presents one learning journey without imposing prerequisites.

## Dashboard structure

1. **Learning topics** — ten topic rows, each with approved local artwork, approximate
   duration, browser-local status, percentage progress and a Start, Resume or Review action.
2. **Reference and support** — Glossary, References and Resources.

Topic 10 contains the course summary, final self-reflection and final page linking to the
standalone quiz. Supporting pages remain directly available without locking a learner out.

The shared footer links to `/reuse`, which gives charities and other organisations
basic instructions to fork the repository and deploy their own static copy.

## Start and resume

- With no saved location, the primary dashboard action is **Start Topic 1**.
- With a saved location, the action uses **Resume** and includes the destination name.
- Both the primary action and an in-progress topic-row action include the exact saved step.
- Resetting course progress returns the dashboard to the first-use state while retaining
  private reflection answers.

## Module routes

- The first step uses `/modules/{module-slug}`; subsequent steps use the stable
  address `/modules/{module-slug}/{step-number}`.
- Browser back and forward work because step changes push a route rather than replacing local
  component state.
- Desktop widths from 1280px upward provide the full step rail beside the lesson, covering
  common 1280px, 1366px and 1440px laptop viewports. Smaller screens provide a labelled
  **Topic overview** selector and compact step status list.
- The first topic links back to toolkit home instead of presenting an empty previous action.
- Topic 10 ends with **Finish and return home** after its final quiz-link page.
- Course Summary and Final self-reflection share the Topic 10 module route; the complete quiz is
  delivered once at `/quiz`.

## Glossary return path

Module links to the glossary include the originating module step in a `returnTo` parameter. The
glossary offers a labelled return link to that exact location. The return value is accepted only
when it is a valid relative module/step route; external origins, fragments and
additional parameters are rejected.
