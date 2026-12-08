# Releasing

## Principles

Every change reaches `main` through a PR, and the PR's **User-facing
changes** section is the shop's release text — it goes straight into the
draft release, unedited, so check its wording before merging (see
[`pr-release-notes`](../.claude/skills/pr-release-notes/SKILL.md)).

Tags are immutable: never move, delete or re-push one. A botched release is
fixed by the next patch version, not by rewriting history. Exactly one
published release exists per tag.

Release notes are per **feature line**. The minor version names a set of
features (1.10), and a patch (1.10.1, 1.10.2, …) adds fixes on top of it
rather than starting a new story. So every release's notes cover its whole
line: 1.10.3's body lists everything since the last 1.9.x release, 1.10.0's
features included. The in-app release notes page shows one entry per line,
using the notes of its newest release.

Bump the minor version for new features and the patch version for fixes;
that choice decides where a change's notes appear.

## Standard release, step by step

1. On `main`, in sync with `origin` (`git pull`).
2. Bump `version` in `package.json`.
3. Commit: `chore: release v<version>`.
4. Push `main`.
5. `npm run release:tag` — tags the commit and pushes the tag. Refuses if
   you're not on `main`, `main` isn't in sync with `origin/main`, or the tag
   already exists.
6. Wait for CI: the `checks` job runs; then `deploy` applies the new
   migrations to the hosted Supabase project (`supabase db push --remote`)
   and deploys every edge function (`supabase functions deploy`), with the
   Supabase CLI v3 release pinned in `ci.yml`; then `release`
   creates one **draft** GitHub release for the tag, uploads the Windows
   installer set into it, and fills its body from the user-facing sections
   of the PRs merged since the last release of the previous feature line;
   after it, `release-mac` builds the macOS app into the same draft.
   The schema and the functions are live from this step on, before anyone
   installs the new version — so a migration must keep the version still
   installed working.
7. Once both release jobs are done, open the draft on GitHub: read the
   notes, fix wording if needed, confirm the assets are attached (setup and
   portable `.exe`, the setup's `.blockmap`, `latest.yml`; the macOS `.dmg`,
   `.zip` and their `.blockmap`s, `latest-mac.yml`).
8. Click **Publish release**.
9. Optionally, confirm one machine picks up the update through the
   auto-updater.

## Off-script cases

**The release job failed after the tag was pushed.** The tag stays — never
delete or move it. Fix the problem via a normal PR, bump the patch version,
and tag again with the new version. Delete the dead draft release the failed
run may have created.

**The deploy job failed.** No release is drafted. `supabase db push --remote`
applies the tag's migrations one after another, so a failure can leave the
hosted project holding some of them and not the rest; `supabase migration
list --remote` shows which. Fix the migration via a normal PR, bump the patch
version and tag again — the next run pushes only what is missing. Never edit
a migration the hosted project already holds, and never push by hand to
finish the run.

**The notes are wrong or incomplete.** Edit the draft release body by hand
on GitHub before publishing — the draft is the place to fix wording, not the
PRs it was assembled from.

**Something reached `main` without a PR.** `release-notes.mjs` lists it
under **Other changes** by commit subject, so nothing is silently dropped.
Rewrite or delete that line by hand before publishing, and avoid direct
pushes to `main` going forward.

**A hotfix is needed.** Still goes through a PR, then a normal patch
release — there is no separate hotfix path.

**A release was published with wrong notes.** Edit the published release
body directly; the auto-updater only reads the installer's own metadata,
never the release notes, so editing a published release is safe at any time.

**More than one draft for a tag.** electron-builder uploads the installer
set and the `.blockmap` through two publishers that each create a release
when none exists, which used to split every version across two drafts
(electron-builder#6676). The release job now creates the draft before the
build, so both upload into it. Should a second draft appear anyway, both the
draft step on a rerun and `release-notes.mjs` refuse rather than guess: keep
the draft with the Setup installer, move over any asset only the other one
has, delete the other, and rerun the job.

**The tag script (`npm run release:tag`) refuses.** It's one of three
guards: not on `main` (check out `main` and merge the bump there first),
`main` out of sync with `origin/main` (pull or push), or the tag already
exists (bump the version before tagging again).

**A tag was pushed from a feature branch out of old habit.** Don't move or
delete it — a tag is immutable. Merge the branch, bump the patch version,
and tag `main` for the corrected release.

## Where the pieces live

- `.github/workflows/ci.yml` — the `deploy` job: pushes the migrations and
  deploys the edge functions to the hosted Supabase project (secrets
  `SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROJECT_ID`, `SUPABASE_DB_PASSWORD`);
  the `release` job: creates the draft, builds the installer into it, then
  runs `scripts/release-notes.mjs`; the `release-mac` job: builds and signs
  the macOS app into the same draft (secrets `MAC_CSC_LINK`,
  `MAC_CSC_KEY_PASSWORD`, a self-signed certificate).
- `scripts/tag-release.mjs` — tags and pushes (`npm run release:tag`);
  enforces the merge-then-tag-on-main order.
- `scripts/release-notes.mjs` — assembles and writes the draft release body
  (`npm run release:notes -- --tag v1.9.0 --dry-run` to preview locally).
- `.github/workflows/pr-release-notes.yml` +
  [`.claude/skills/pr-release-notes/SKILL.md`](../.claude/skills/pr-release-notes/SKILL.md)
  — writes each PR's description, the source material for the release body.
- `electron-builder.yml`, `publish` block — the repo (`Grupo-Ure/print-and-more`)
  the app updates from; `arbeitsdenkmal/Auftragssystem` is a mirror only.
