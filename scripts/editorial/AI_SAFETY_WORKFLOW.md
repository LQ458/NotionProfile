# AI Safety Writing Workflow

This workflow is for writing source-grounded AI safety posts from messy Notion drafts.
The goal is to preserve the author's thinking rhythm while making the post readable,
claim-aware, and useful to technical readers.

## 1. Read And Capture Sources

For each paper, post, spec, repo, or transcript, make a short source note:

```bash
yarn editorial:template source-note --out /tmp/source-note.md
```

Keep the note short. Capture the main claim, method, caveats, and your reaction.
Do not turn source notes into polished prose.

## 2. Draft Messily In Notion

Paste the AI safety draft scaffold into a Notion page:

```bash
yarn editorial:template ai-safety-note
```

Then write long and unorganized. Use markers like `ref1`, `source?`,
`maybe wrong`, and `threat model unclear`. The messy draft should preserve the
thought path.

## 3. Pull The Draft

```bash
yarn editorial:intake <notion-draft-page-id-or-url>
```

The workflow writes local backups under `.tmp/notion-md/...`, including:

- `draft.md`
- `refs.json`
- `manifest.json`
- `backup.blocks.json`

## 4. Formalize As An AI Safety Note

```bash
yarn editorial:formalize <workspace-id> \
  --mode ai-safety-note \
  --content-type Research \
  --audience "AI safety and agent evaluation readers"
```

With an LLM provider configured, this mode asks for:

- epistemic status
- core claim
- threat model
- assumptions
- evidence versus interpretation
- objections
- falsifiers
- implications for evals, control, agents, or tool-use safety

It should not invent citations or replace the author's stance.

`Research` is the default ContentType for this mode. Use `Opinion` when the
draft is primarily a thesis and update conditions rather than a research note.

## 5. Review Before Publishing

Read `review.md` and check:

- low-confidence or unresolved refs
- changed numbers or missing URLs
- missing threat model
- overstated claims
- generic AI filler

The writing principle remains active: AI can organize and support, but should
not add generic substance or erase the author's voice.

## 6. Create A New Notion Page

Dry-run first:

```bash
yarn editorial:create-page <workspace-id>
```

Apply only after reviewing the diff and warnings:

```bash
yarn editorial:create-page <workspace-id> --apply
```

V1 creates a new sibling Draft page instead of overwriting the messy source.
Before the request, the workspace receives a durable creation lock. If the
request outcome is uncertain, inspect Notion rather than retrying that
workspace. A successful response is fetched back and compared with the local
formalized Markdown before the run is marked complete.
