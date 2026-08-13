# iPOF Moderator Toolkit - Functional Requirements Specification

## 1. Document Status

- Status: Draft for developer handover and stakeholder review
- Product: Mental Health Forum Moderator Training Toolkit
- Legacy baseline: Xerte template `2880`
- Hosting organisation: Berkshire Healthcare NHS Foundation Trust (BHFT)
- Intended audience: The separate development and quality-assurance teams, Lancaster content owners and BHFT technical reviewers

This specification defines the required learner-facing behaviour and modernisation of the toolkit. It must be read with the [old Xerte site map](old-xerte-site-map.md), [requirements log](project-requirements-log.md), [content issues register](content-issues-register.md) and [test plan](test-plan.md).

Azure DevOps PBI 26935 supersedes the earlier certificate exclusion in this draft. The
implementation uses an 80% pass threshold pending stakeholder confirmation and describes the
result as recognition rather than formal accreditation.

## 2. Product Purpose

The product provides public e-learning for moderators of online mental-health peer-support forums. It must remain useful to both new and experienced moderators, including users outside BHFT. It is an information and reflective-learning toolkit, not a clinical system, assessment service or named learner-management system.

## 3. Scope

### 3.1 Included

- Welcome, navigation and accessibility information.
- A dashboard containing nine learning topics, course summary, resources, final reflection and final quiz.
- All approved learner-facing content represented by the 124 components in the legacy site map.
- Glossary, references, resource downloads, animations, captions and transcripts.
- Accessible equivalents of the legacy reading, accordion, tab, scenario, reflection, multiple-choice and matching experiences.
- Device-local progress, last-location and reflection storage.
- Aggregate analytics through PostHog and Google Analytics 4 (GA4), subject to BHFT configuration and consent requirements.
- Responsive operation within a dedicated container on a BHFT-hosted page.
- Source-code and production-package handover at contract completion.
- Public-launch preparation supporting wider promotion and measurable aggregate impact.

### 3.2 Excluded

- User accounts, authentication or named learner records.
- Server-side progress, cross-device synchronisation or learning-management-system integration.
- A content-management or administration interface.
- A formal accreditation record or named learner certificate.
- Clinical/content rewriting beyond separately approved corrections.
- New commissioned illustration, animation, video or audio production.
- Formal accessibility certification or legal sign-off.
- Hosting administration or support after the completed handover.

## 4. Modernisation Principles

- Preserve learning meaning, coverage and outcomes without reproducing Xerte screen-for-screen.
- Treat the extensive co-design work as the foundation of the product and retain its human, reflective and peer-support character.
- Treat the current Xerte composition as a content/function baseline, not as the visual design to reproduce.
- Consolidate related legacy screens where this produces a clearer reading and learning flow.
- Present the actual module dashboard as the first working screen rather than a marketing landing page.
- Use short, readable sections that retain the intended 10-15 minute micro-learning format.
- Replace legacy interactions with semantic, keyboard-operable web controls.
- Use interaction only where it helps comprehension; do not hide essential information behind unnecessary controls.
- Make the course calm, supportive and human rather than corporate, clinical or visually noisy.
- Use the commissioned visual language instead of stock photography or generic decorative graphics.
- Respect `prefers-reduced-motion` and avoid autoplay, parallax or essential timed animation.
- Keep content and behaviour functional if analytics are blocked or unavailable.

## 5. Functional Requirements

### 5.1 Application and Hosting

- **FR-HOST-001:** The supplier shall deliver a static HTML, CSS, JavaScript and asset package that BHFT can host without a server-side application.
- **FR-HOST-002:** The toolkit shall mount beneath one dedicated root container, provisionally `#ipof-moderator-toolkit`, with the final selector agreed with BHFT.
- **FR-HOST-003:** All visual styles shall be scoped beneath the toolkit root and shall not modify the host page's `html`, `body`, header, footer, navigation or shared controls.
- **FR-HOST-004:** CSS custom properties, animation names, utility classes and JavaScript events shall use an `ipof` namespace.
- **FR-HOST-005:** JavaScript shall not create unapproved global variables or replace host-page event handlers.
- **FR-HOST-006:** The toolkit shall support relative asset paths so it can be deployed below a BHFT-managed URL path.
- **FR-HOST-007:** A failure in PostHog, GA4 or an external resource shall not prevent toolkit content, navigation or saved local progress from working.
- **FR-HOST-008:** The production build shall not require development tooling in the user's browser.

### 5.2 Information Architecture and Navigation

- **FR-NAV-001:** The first screen shall provide the toolkit title, a concise orientation and direct access to all nine topics and completion sections.
- **FR-NAV-002:** The primary dashboard shall show each topic's title, approved illustration/icon, approximate duration and local completion status.
- **FR-NAV-003:** Learners shall be able to open topics in any order.
- **FR-NAV-004:** Desktop layouts shall provide persistent side navigation. Smaller layouts shall provide the same navigation through an accessible disclosure/drawer control.
- **FR-NAV-005:** Each learning page shall provide clear previous, next, module overview and toolkit home routes where relevant.
- **FR-NAV-006:** Browser back/forward controls and directly addressable URLs or hashes shall return the learner to the expected content location.
- **FR-NAV-007:** Navigation shall preserve meaningful focus placement after route changes and announce the new page/section to assistive technologies.
- **FR-NAV-008:** The current location shall be visually and programmatically identified in navigation.
- **FR-NAV-009:** Learners shall be able to return to the last locally saved location using a clearly labelled continue action.
- **FR-NAV-010:** References, resources, course summary, final reflection and final quiz shall be directly accessible without completing preceding topics.
- **FR-NAV-011:** The interface shall avoid dead ends; every content view shall provide a route back to its module or the toolkit dashboard.

### 5.3 Content Migration and Parity

- **FR-CONT-001:** Xerte template `2880` and the approved export date shall be the content baseline.
- **FR-CONT-002:** Every entry in the legacy site map shall receive a parity outcome: migrated, consolidated, replaced by an approved equivalent or formally excluded.
- **FR-CONT-003:** Consolidation shall not remove learning points, prompts, feedback, media, references or downloads.
- **FR-CONT-004:** The supplier shall not silently correct or modernise clinical or educational wording.
- **FR-CONT-005:** Suspected errors, outdated wording, broken links and unclear content shall be added to the content issues register for stakeholder decision.
- **FR-CONT-006:** Approved changes shall be recorded with approver, date and replacement wording/link.
- **FR-CONT-007:** Headings shall use a logical semantic hierarchy and shall not be selected for visual size alone.
- **FR-CONT-008:** Existing references and resources shall retain their source/attribution information and open in a predictable manner.
- **FR-CONT-009:** External links shall be visibly identified and shall use clean destination URLs rather than SafeLinks where approval is given.
- **FR-CONT-010:** Link and resource failure shall not remove surrounding learning content.

### 5.4 Learning Topics and Components

- **FR-LEARN-001:** The toolkit shall include the following nine topics: Overview; The Moderator Role; Moderator Support; Mental Health on Online Forums; Expressing Empathy Through Language; Managing Risk; Managing Challenging Situations; Encouraging Activity; Ongoing Learning.
- **FR-LEARN-002:** The toolkit shall also include References, Resources, Course Summary, Final Self-reflection and Final Quiz sections.
- **FR-LEARN-003:** Each topic shall provide an introduction, its approved learning content, relevant media/activities, reflection where present, summary and end point.
- **FR-LEARN-004:** Accordions and disclosures shall use native or ARIA-compliant expanded/collapsed states and shall not be the only way to access essential content.
- **FR-LEARN-005:** Tabs shall support arrow-key navigation and expose active-tab state programmatically. A simpler sequential layout may replace tabs where it improves small-screen or assistive use.
- **FR-LEARN-006:** Scenario and reveal activities shall provide a non-drag, keyboard-operable method and clear feedback.
- **FR-LEARN-007:** Content previously shown through hotspots shall provide an equivalent list or direct-control alternative for keyboard and touch users.
- **FR-LEARN-008:** Each topic summary shall clearly recap the approved key points.
- **FR-LEARN-009:** Essential instructions shall be written as visible text and shall not rely only on hover tooltips, colour, position or icon recognition.

### 5.5 Glossary

- **FR-GLOS-001:** All 29 approved glossary terms from the legacy toolkit shall be available throughout the course.
- **FR-GLOS-002:** Glossary access shall be available from the persistent navigation and shall preserve the learner's current location.
- **FR-GLOS-003:** The glossary shall support alphabetic browsing and text search.
- **FR-GLOS-004:** A glossary term used in content may provide an inline definition, but the full sentence shall remain understandable without activating it.
- **FR-GLOS-005:** Glossary overlays/dialogs shall trap focus appropriately, close with Escape, return focus to the invoking control and expose an accessible name.

### 5.6 Local Progress and Completion

- **FR-PROG-001:** Progress shall be stored only in the learner's browser using a versioned `ipof` storage namespace.
- **FR-PROG-002:** No name, email address, account identifier or other direct personal identifier shall be requested or stored.
- **FR-PROG-003:** A topic shall be marked complete when the learner reaches that topic's approved summary/end screen.
- **FR-PROG-004:** Reflection entry, video completion, resource download and quiz participation shall not be mandatory for topic completion.
- **FR-PROG-005:** Course progress shall display the number or percentage of the nine topics completed and shall not imply accredited completion.
- **FR-PROG-006:** Saved progress shall survive page reload and browser restart on the same browser/profile.
- **FR-PROG-007:** The interface shall explain briefly that progress is saved on this device/browser only and will not follow the learner to another device or private session.
- **FR-PROG-008:** Learners shall be able to reset course progress after an explicit confirmation step.
- **FR-PROG-009:** A storage failure or disabled storage shall produce a non-blocking explanation and shall not prevent course use.
- **FR-PROG-010:** Storage schema changes shall be migrated where practical or safely reset without breaking the application.

### 5.7 Reflection Activities

- **FR-REFL-001:** Every approved legacy reflection prompt and text-entry area shall be retained.
- **FR-REFL-002:** Reflection text shall be saved automatically on the learner's device under the versioned toolkit storage namespace.
- **FR-REFL-003:** Saved reflection text shall reappear after reload or browser restart on the same browser/profile.
- **FR-REFL-004:** Reflection text shall never be sent to PostHog, GA4, BHFT, Lancaster or another server by the toolkit.
- **FR-REFL-005:** Learners shall be told near the first reflection that their text is private to the current browser unless they download it.
- **FR-REFL-006:** Learners shall be able to download a readable copy of their reflection answers.
- **FR-REFL-007:** The download shall identify the toolkit, topic and prompts and shall not add a learner name unless the learner manually writes one in their response.
- **FR-REFL-008:** Learners shall be able to clear an individual reflection and clear all locally stored reflections, each with confirmation.
- **FR-REFL-009:** Reflection fields shall support multiline input, labels, visible focus, spellcheck and accessible status feedback for automatic saving.

### 5.8 Final Quiz

- **FR-QUIZ-001:** The final quiz shall remain optional and shall be accessible independently of topic completion.
- **FR-QUIZ-002:** The learner-facing quiz shall contain ten questions: nine multiple-choice questions and one three-part matching question.
- **FR-QUIZ-003:** The hidden duplicate Xerte quiz container shall not be treated as additional content.
- **FR-QUIZ-004:** Questions 1-7 are configured as single-answer in the learner-facing legacy pages and Questions 8-9 as multiple-answer. Question 7's conflicting prompt/correct-answer data shall be resolved through `CI-015` before implementation; the approved decision shall control the new behaviour. Question 10 shall retain its approved three matches.
- **FR-QUIZ-005:** Multiple-choice answer order shall be randomised without changing answer text, correctness or feedback associations.
- **FR-QUIZ-006:** The interface shall distinguish single-answer and multiple-answer questions before the answer controls.
- **FR-QUIZ-007:** Submitting a multiple-choice answer shall show correct/incorrect status and the approved option-specific feedback.
- **FR-QUIZ-008:** Question 10 shall allow a maximum of three submitted attempts and shall show the correct matches after success or the final attempt.
- **FR-QUIZ-009:** Question 10 shall support keyboard and touch operation without requiring drag and drop. Drag and drop may be provided as an additional pointer interaction.
- **FR-QUIZ-010:** The result shall show an overall score for the ten learner-facing questions. Questions 1-9 each contribute one point; Question 10 contributes one point divided equally between its three matches.
- **FR-QUIZ-011:** A result of 80% or higher shall provide a certificate of recognition containing the course name, score and local completion date without collecting a learner name.
- **FR-QUIZ-012:** Learners shall be able to retry an individual question and restart the whole quiz.
- **FR-QUIZ-013:** Quiz answers and result may be retained locally for resume/review but shall not be sent as answer-level analytics.
- **FR-QUIZ-014:** Quiz feedback shall be announced to assistive technologies and focus shall move to an appropriate feedback heading/status after submission.
- **FR-QUIZ-015:** The legacy statement that the quiz is complete shall not be presented as accredited or employment-related completion.
- **FR-QUIZ-016:** The certificate shall use the approved toolkit palette and illustration language, support printing or saving as PDF, and be downloadable as a standalone local file.
- **FR-QUIZ-017:** The certificate shall state that it recognises toolkit completion and is not a formal qualification or accreditation.

### 5.9 Media and Downloads

- **FR-MEDIA-001:** One approved canonical variant shall be used for each distinct video/animation required by the approved content.
- **FR-MEDIA-002:** Approved project videos shall be delivered as locally hosted HTML5 media within the BHFT package wherever rights and the final asset set allow.
- **FR-MEDIA-003:** Legacy duplicate eStream and YouTube variants shall be excluded when an approved local master is available.
- **FR-MEDIA-004:** Video shall not autoplay and shall provide visible native or equivalently accessible play, pause, seek, volume, mute, fullscreen and caption controls.
- **FR-MEDIA-005:** Every video containing speech or meaningful sound shall provide synchronised closed captions and a complete readable transcript.
- **FR-MEDIA-006:** Transcripts shall be accessible without playing the video and shall use semantic headings and paragraphs.
- **FR-MEDIA-007:** Media shall preserve aspect ratio and shall not overflow its container at any supported viewport or zoom level.
- **FR-MEDIA-008:** Decorative images shall have empty alternative text. Informative images shall have approved meaningful alternative text.
- **FR-MEDIA-009:** Existing PDFs and downloadable resources shall be provided locally where approved and shall have meaningful file names and visible file-type/size information where practical.
- **FR-MEDIA-010:** Where a PDF contains essential learning content, an accessible HTML equivalent or equivalent accessible source shall be provided or the limitation shall be recorded for approval.
- **FR-MEDIA-011:** The interface shall provide useful fallback text when a media file cannot load.
- **FR-MEDIA-012:** Images shall use SVG where suitable, responsive raster sources where required and lazy loading below the initial viewport.

### 5.10 Brand, Visual Identity and Responsive Design

- **FR-DES-001:** The design shall use the approved Grace illustration set and the same visual identity approved for the webinar/social-media work.
- **FR-DES-002:** The visual system shall draw from the supplied palette, including dark green `#1A4B24`, warm gold `#F0C06E`, orange/red `#DD5A38`, cyan `#00AFCF`, periwinkle `#656FB4`, light blue `#77A1D5`, yellow `#F3E950` and green `#A3CF65`, subject to contrast testing and final design approval.
- **FR-DES-003:** Bright yellow, lime, cyan and pale colours shall not be used for normal text on white where they fail contrast.
- **FR-DES-004:** Colour shall not be the only means of identifying topic, status, correctness or navigation state.
- **FR-DES-005:** Topic icons shall preserve their meaning across the dashboard, navigation and topic headers.
- **FR-DES-006:** Commissioned illustrations shall be used as meaningful orientation and learning cues, not repeated as unrelated decoration.
- **FR-DES-007:** The design shall not introduce stock photography, generic gradients, decorative blobs or unrelated marketing imagery.
- **FR-DES-008:** Typography shall be highly legible, locally hosted or system-based unless BHFT approves an external font source.
- **FR-DES-009:** The interface shall work from 320 CSS pixels wide through large desktop widths without horizontal page scrolling, except within an intentionally scrollable data component.
- **FR-DES-010:** Layout shall remain usable in portrait and landscape mobile/tablet orientations.
- **FR-DES-011:** Content density shall support focused 10-15 minute topics with short sections, restrained line length and clear summaries.
- **FR-DES-012:** The redesign shall retain the character, tone and meaningful visual concepts created through the project's extensive co-design process.
- **FR-DES-013:** The current Xerte styling and page composition shall not constrain the redesign; the new interface shall establish a coherent design system for typography, spacing, layout, navigation, controls, feedback and responsive states.
- **FR-DES-014:** The result shall present as one deliberately designed product rather than a sequence of differently formatted migrated screens.
- **FR-DES-015:** The supplier shall define and document reusable design tokens and component rules so that equivalent content and states are presented consistently across all topics.
- **FR-DES-016:** Illustration variants shall not be mixed arbitrarily. The approved primary, simplified, warm or monochrome treatments and their permitted contexts shall be recorded in the design guidance.
- **FR-DES-017:** Illustrations may be resized, responsively positioned or combined with approved topic symbols, but shall not be distorted, recoloured outside the approved palette or altered in a way that changes their intended meaning.
- **FR-DES-018:** The toolkit shall retain an approved acknowledgement that the training was co-created with moderators, forum users, peer facilitators, clinicians and academics as part of an NHS-funded research programme.
- **FR-DES-019:** Content orientation and interface wording shall be understandable to a wider public audience without prior knowledge of Lancaster, BHFT, SHaRON or the project structure.
- **FR-DES-020:** A representative design covering the dashboard, standard learning content, video/transcript, reflection, quiz and mobile navigation shall be approved before full migration is completed.

### 5.11 Analytics

- **FR-AN-001:** The production package shall support explicit event delivery to PostHog and GA4 using configuration supplied or approved by BHFT.
- **FR-AN-002:** Analytics shall use an adapter/configuration layer so either service can be disabled without code changes to learning components.
- **FR-AN-003:** Required event names are: `toolkit_view`, `module_view`, `module_complete`, `resource_open`, `resource_download`, `quiz_start`, `quiz_complete`, `progress_reset` and `analytics_error` where appropriate.
- **FR-AN-004:** Events may include toolkit version, module ID, resource ID, event time, quiz score band and completion count. They shall not include reflection text, quiz answers, free text, names, email addresses or direct identifiers.
- **FR-AN-005:** PostHog autocapture and session recording shall be disabled unless BHFT privacy approval explicitly permits them. Reflection and quiz fields shall always be excluded from capture.
- **FR-AN-006:** The toolkit shall not create its own cross-device learner identity.
- **FR-AN-007:** Analytics shall respect the BHFT consent mechanism and shall not load before consent where BHFT policy requires consent.
- **FR-AN-008:** Duplicate events shall be prevented during reload, back/forward navigation and retry actions according to the event definition.
- **FR-AN-009:** Analytics failure shall be handled silently for the learner while remaining diagnosable in development mode.
- **FR-AN-010:** Final PostHog project details, GA4 measurement details, data retention and consent behaviour shall be documented in deployment configuration.

### 5.12 Accessibility

- **FR-A11Y-001:** The implementation shall target WCAG 2.2 Level AA.
- **FR-A11Y-002:** All functionality shall be operable using a keyboard alone with logical focus order and visible focus indicators.
- **FR-A11Y-003:** The interface shall use semantic HTML first and ARIA only where native semantics are insufficient.
- **FR-A11Y-004:** Text and meaningful graphics shall meet applicable WCAG contrast requirements.
- **FR-A11Y-005:** Content shall reflow without loss of content or function at 400% browser zoom and at 320 CSS pixels width.
- **FR-A11Y-006:** Text shall be resizeable to 200% without clipping, overlap or inaccessible controls.
- **FR-A11Y-007:** Pointer targets shall meet WCAG 2.2 target-size requirements or an applicable exception.
- **FR-A11Y-008:** Status, feedback, saved-state and error messages shall be available to screen readers without unexpected focus movement.
- **FR-A11Y-009:** Motion shall respect reduced-motion preferences and no essential task shall depend on animation.
- **FR-A11Y-010:** Content shall not rely on audio, colour, shape, position or sensory description alone.
- **FR-A11Y-011:** Page language shall be English (UK), and unusual abbreviations shall be expanded or available through the glossary.
- **FR-A11Y-012:** The supplier shall provide automated and manual accessibility test evidence but shall not describe the work as formal certification.

### 5.13 Browser and Device Support

- **FR-COMP-001:** Supported desktop browsers shall be the current and immediately previous major versions of Chrome, Edge, Firefox and Safari at acceptance-test start.
- **FR-COMP-002:** Supported mobile browsers shall be current and immediately previous major versions of Safari on iOS/iPadOS and Chrome on Android at acceptance-test start.
- **FR-COMP-003:** The core course shall remain readable when JavaScript fails, where reasonably possible, although interactive state and quiz functions may require JavaScript.
- **FR-COMP-004:** Touch, mouse, keyboard and screen-reader input shall not require separate content versions.

### 5.14 Privacy and Security

- **FR-PRIV-001:** The toolkit shall not process special-category personal data by design.
- **FR-PRIV-002:** Reflection fields shall display a reminder not to enter identifiable information about forum users or other people.
- **FR-PRIV-003:** User-provided text shall be inserted and exported safely and shall not be executed as HTML or script.
- **FR-PRIV-004:** External links shall use safe opener behaviour and shall not give the new page access to the originating page.
- **FR-PRIV-005:** Dependencies shall be maintained, production-pinned and documented; unnecessary third-party scripts shall not be included.
- **FR-PRIV-006:** The package shall support BHFT Content Security Policy requirements once supplied.
- **FR-PRIV-007:** No secrets, analytics administrative credentials or private keys shall be included in client-side files.

### 5.15 Performance and Resilience

- **FR-PERF-001:** Initial dashboard content shall load without downloading every topic video.
- **FR-PERF-002:** Non-critical images, transcripts and topic content shall be loaded or rendered without blocking the initial interface.
- **FR-PERF-003:** Video and large download files shall be optimised for web delivery without reducing required legibility or accessibility.
- **FR-PERF-004:** The application shall prevent avoidable layout shift by reserving stable space for media and dynamic controls.
- **FR-PERF-005:** A missing optional asset shall produce a contained fallback and shall not break navigation or other modules.

### 5.16 Promotion and Impact

- **FR-IMP-001:** The production release shall be suitable for direct promotion to public and professional audiences, including people with no prior relationship to Lancaster, BHFT or SHaRON.
- **FR-IMP-002:** Enhancement effort shall focus on presentation, usability, accessibility, discoverability, reliable delivery and measurable engagement; substantive content rewriting is not required.
- **FR-IMP-003:** Each topic and major supporting section shall have a stable, shareable address that can be used in approved email, webinar and social-media campaigns.
- **FR-IMP-004:** The hosted page shall provide an approved page title, description and social-sharing preview metadata where BHFT's host platform permits it.
- **FR-IMP-005:** Shared links shall return users to a clear orientation point within the selected topic and shall not require them to understand the old Xerte navigation model.
- **FR-IMP-006:** Aggregate analytics shall allow the project team to assess reach and engagement through visits, topic views/completions, resource use and optional quiz completion without identifying learners.
- **FR-IMP-007:** The production package, approved assets, captions, metadata, links and analytics configuration shall be complete before the agreed promotion launch date.

## 6. Data Stored on the Device

The proposed versioned local record is:

```json
{
  "schemaVersion": 1,
  "toolkitVersion": "release identifier",
  "lastLocation": "module/section identifier",
  "completedModules": ["module identifiers"],
  "reflections": {"prompt identifier": "learner text"},
  "quiz": {"answers": {}, "score": 0, "completed": false}
}
```

The exact structure may change during implementation, but it must remain namespaced, versioned, documented and free of direct personal identifiers.

## 7. Deliverables

- Version-controlled source code and locked dependency definitions.
- Production-ready static package.
- Build and deployment instructions.
- Environment/configuration guide for BHFT container, asset base path, PostHog and GA4 settings.
- Approved content and asset inventory.
- Completed Xerte parity checklist.
- Updated content issues register with decisions.
- Automated test results and manual test evidence.
- Accessibility test record and known limitations.
- Browser/device compatibility evidence.
- Maintenance notes explaining content, glossary, media and configuration updates.
- Software bill of materials or dependency inventory.

Handover completes the contract. No ongoing editing service, hosting administration or maintenance commitment is implied.

## 8. Considerations and Open Decisions

- BHFT must confirm the final host container selector, deployment path and staging page.
- BHFT must confirm Content Security Policy, permitted media sources and whether all assets must be local.
- BHFT must provide or approve PostHog and GA4 configuration, event retention, consent and privacy wording.
- The project team must approve the final illustration variant, logos, typography and relationship to webinar/social-media branding.
- The design approver must confirm that the finished presentation is sufficiently polished and professional for wider promotion while retaining the co-designed identity.
- The content owner must confirm the canonical master, captions and transcript for every distinct required video/animation.
- Lancaster/BHFT must name content, design, technical-hosting and final-release approvers.
- The content owner must decide every open item in the content issues register.
- The separate development team should confirm its framework/build choice, provided the delivered output remains static and isolated.
- A BHFT-hosted acceptance environment is required to prove isolation and analytics behaviour before release.
- The project owner must confirm whether the historic spring promotion reference still represents a future campaign milestone; until then, September 2026 remains the working delivery target from the signed quote.

## 9. Acceptance Basis

Acceptance requires all mandatory requirements to pass the linked test plan, every legacy component to have an approved parity outcome, all critical/high defects to be closed, and any accepted limitations to be documented and signed off by the relevant owner.
