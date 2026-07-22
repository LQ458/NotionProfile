# Notion Editorial Bridge

This workflow keeps rough drafts in Notion, pulls one draft page into a local
workspace, formalizes it as Notion-flavored Markdown, and creates a new sibling
Draft page. It does not overwrite the source draft.

```bash
yarn editorial:intake <draft-page-id-or-url>
yarn editorial:formalize <workspace-id> --mode technical-blog --content-type Article
yarn editorial:diff <workspace-id>
yarn editorial:create-page <workspace-id> --apply
yarn editorial:template ai-safety-note
```

`workspace-id` can be the printed `.tmp/notion-md/...` path, the run id, or the
source page id when you want the latest run.

Modes:

- `technical-blog` - clear explanation and practical structure.
- `lesswrong` - thesis, assumptions, objections, implications.
- `kernel-notes` - terse, file/code-first notes.
- `ai-safety-note` - epistemic status, threat model, assumptions, objections,
  falsifiers, and source-grounded AI safety claims.

Content types:

- `Article`, `Guide`, `Note`, `Postmortem`, `Research`, `Project`,
  `Changelog`, and `Opinion`.
- `--content-type` is optional. The source page's `ContentType` is preferred;
  otherwise the selected editorial mode supplies a conservative default.
- `--audience "..."` records an intended audience for the prompt and review.
- See `scripts/editorial/WRITING_STANDARD.md` for the publication contract.

Templates:

- `yarn editorial:template ai-safety-note` prints a messy Notion draft scaffold
  for AI safety writing.
- `yarn editorial:template source-note` prints a per-source reading note.
- Add `--out path/to/file.md` to write the template to a local file.

See `scripts/editorial/AI_SAFETY_WORKFLOW.md` for the full reading-to-publish
workflow.

By default, formalization is local and conservative. To call an OpenAI-compatible
model, set `EDITORIAL_PROVIDER=deepseek`, `glm`, or `openai-compatible` and
provide the matching API key/model/base URL in `.env.local`.

Writing principles:

- The workflow reads `/Users/LeoQin/Documents/docs/Job/05-assets/writing-principles.md`
  by default, or `EDITORIAL_WRITING_PRINCIPLES_PATH` if set.
- These principles are injected into LLM prompts and repeated in `review.md`.
- The core rule is to preserve the human thought-flow: AI may organize and
  support, but should not add generic substance or overwrite the writer's voice.

Safety behavior:

- `create-page` is dry-run unless `--apply` is passed.
- The source Notion page is re-fetched before apply; stale drafts are rejected.
- Unknown/truncated Notion markdown blocks block apply.
- Code fences, math blocks, and URLs from the draft must still appear in the
  formalized output.
- Low-confidence `ref1`/`ref2` markers must remain visible, and external URLs
  not present in the draft or inferred reference candidates block apply.
- Apply writes `create.lock.json` before the Notion request. An unconfirmed
  request is never retried automatically, which avoids duplicate sibling pages.
- A created page is fetched back and compared with `formalized.md`; truncation,
  unknown blocks, or content loss leave the run in a verification-error state.
- Publication-readiness gaps are written as warnings in `review.md`; they do
  not block a Draft from being created.
- When present, the content fields `ContentType`, `Series`, `Featured`,
  `Evergreen`, `LastVerified`, `TechVersions`, `NotificationPolicy`,
  `UpdateType`, `NotificationVersion`, `NotifyAt`, `RelatedProjects`,
  `NoIndex`, and `RedirectFrom` are copied to the new sibling Draft.
  `ContentType` receives the selected default when the source field is empty.
