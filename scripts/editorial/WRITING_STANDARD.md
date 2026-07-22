# Technical Blog Writing Standard v1

Status: active

This standard applies to both Chinese and English posts. It governs editorial
work, not the site layout. Notion remains the editorial source of truth, the
personal domain is the canonical public edition, and `.tmp/notion-md` contains
temporary processing and audit copies.

## 1. Voice Comes First

- Draft in the order thoughts arrive. The first draft should sound like the
  author thinking, not like a template being completed.
- Preserve stance, uncertainty, caveats, examples, openings, endings, and the
  emotional logic between ideas.
- AI may reorder, cut repetition, clarify transitions, and support evidence.
  It must not add a new thesis, generic expansion, or confident filler.
- The requirements below are publication checks. They are not mandatory
  headings and should not fragment a naturally flowing argument.

The full voice principles are loaded from
`EDITORIAL_WRITING_PRINCIPLES_PATH`, with the author's active principles file as
the default.

## 2. Source And Publication Model

- Keep the rough human draft in Notion.
- Formalization creates a new sibling Draft; it never overwrites the source.
- The published page on the personal domain is the canonical public version.
- Keep slugs stable. When a URL must change, add a redirect before retiring the
  old route.
- Chinese and English pages are editorial versions of one post. Sync metadata
  records alignment; it does not authorize automatic translation or overwrite.

## 3. Content Types

Keep the existing Notion `type` property as `Post` or `Page`. Use the optional
`ContentType` property for editorial intent.

| ContentType  | Minimum publication contract                                                                                    |
| ------------ | --------------------------------------------------------------------------------------------------------------- |
| `Article`    | A clear question or problem, a position or answer, concrete support, and boundaries.                            |
| `Guide`      | Audience and prerequisites, versioned environment, reproducible steps, verification, and known limits.          |
| `Note`       | One useful learning in context, with a command, example, source, or next question; do not pad it into an essay. |
| `Postmortem` | Environment and timeline, impact, root cause versus contributing factors, fix, and prevention.                  |
| `Research`   | Question, method or data, results, uncertainty, and enough detail to inspect or reproduce the work.             |
| `Project`    | Problem, current status, architecture or approach, evidence of use, and links to code, demo, or docs.           |
| `Changelog`  | Version or date, what changed, user impact or migration notes, and known issues.                                |
| `Opinion`    | Thesis, evidence, assumptions, serious objections, remaining uncertainty, and what could change the view.       |

`TIL` is treated as `Note` to avoid splitting one content class into two thin
archives.

## 4. Metadata Contract

Before publication, review these fields:

- `title`: literal and specific; do not hide the subject behind clickbait.
- `summary`: independently explains the question, contribution, and boundary.
- `category`: one stable long-term topic pillar.
- `tags`: two to five concrete technologies, methods, or concepts. Tags do not
  replace the category.
- `ContentType`: one value from the table above.
- `Series`: optional reading sequence; do not create a series for one post.
- `Featured`: optional Start Here signal. Existing `Recommend` / `推荐` tags
  remain a backward-compatible fallback.
- `LastVerified`: the date technical behavior, links, or instructions were last
  checked. It is not the same as last edited time.
- `TechVersions`: relevant model, library, API, hardware, or environment
  versions when the claim depends on them.
- `slug`: stable after publication.

Prefer `Featured` for new curation. Existing `Recommend` / `推荐` tags remain
valid so old posts do not require a bulk migration.

## 5. Publication Readiness

Every formalized Draft should prompt a human review of:

1. Intended audience and assumed background.
2. One main claim, answer, or learning.
3. Evidence: source, code, data, experiment, incident, or concrete example.
4. Applicable environment and versions when relevant.
5. Boundaries, caveats, alternatives, and known failure modes.
6. Verification or reproduction method.
7. At least two useful internal links for substantial published posts, when
   relevant content exists.

Missing items remain warnings during drafting. The model must not invent a
citation; unresolved references stay visible and are flagged for human review.
Hard blockers are reserved for stale or locally changed source drafts, malformed
Notion Markdown, changed protected technical regions, hidden unresolved refs,
ungrounded external URLs, and unverified create requests.

## 6. AI Safety And LessWrong-Style Writing

- State epistemic status when it helps readers calibrate the post.
- Make the threat model explicit when a safety claim depends on one.
- Separate evidence from interpretation.
- Preserve assumptions, counterarguments, falsifiers, and unresolved questions.
- Prefer concrete mechanisms, eval implications, and agent or tool-use examples
  over broad claims about AI.
- Never strengthen a safety claim merely to make the prose sound decisive.

## 7. Internal Links And Maintenance

- Link descriptive phrases, not `click here`.
- A substantial post should connect to its category and two to four genuinely
  related posts, notes, or projects.
- When publishing an important post, add one or two reverse links from older
  relevant pages when useful.
- Review guides and version-sensitive articles every 90 to 180 days.
- Mark obsolete claims clearly. Keep historical context instead of silently
  rewriting the past.

## 8. Deliberate Non-Goals For v1

This standard does not require a new homepage, Topic Hub routes, separate Note
feeds, newsletter infrastructure, crawler policy, IndexNow, or `llms.txt`.
Those are site and distribution projects to consider only after the content
model has proved useful across several posts.
