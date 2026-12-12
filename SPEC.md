# Codeowners Finder

A personal Chrome extension (Manifest V3, unpacked, plain JS) that adds a **Codeowners Finder** panel (listing missing approvals) under Reviewers on gitlab.com MR pages, so you can request reviewers for a section in two clicks. Terms: [GLOSSARY.md](GLOSSARY.md).

## Behaviour
Design chosen 2026-12-12 from `prototype/panel-variants.html`: Tally (design A) with Best picks (from design B) on top.
- **Best picks**: people who can fill two or more open sections, most first, with those sections as chips. Top 3, "Show N more" up to 10. Hidden when nobody overlaps. Click requests them.
- **Tally**: one line per open section: status dot, name, a number only when 2+ approvals are missing, avatars of requested reviewers, `+` to open an inline list ranked by how many other open sections each person also fills (`+N`). Fewest-people sections first.
- Sections with enough reviewers requested, and rules nearly everyone can approve ("All can approve", shown as "anyone"), fold under "▸ N requested or covered".
- Candidates leave out the author, current reviewers, people who already approved, `project_*_bot_*` and you. Requesting keeps the other reviewers and reloads the panel.
- No panel at all when no section needs a specific code owner (nothing missing, or only "anyone" rules), and none while the first load runs.
- If the Reviewers block isn't found, a console warning and no panel.

## How
- REST API with the logged-in session cookie; `X-CSRF-Token` from `<meta name="csrf-token">` on the `PUT`. No access token.
- `approval_state`, the MR itself and `/user` feed `missingApprovals` in `missing.js`; `content.js` mounts the panel after the Reviewers block and re-inserts it when GitLab re-renders.

## Install
`chrome://extensions` → Developer mode → Load unpacked → this folder. After editing, click reload on the extension card, then reload the MR page.

## Notes
- Web Store listing goes under Alex's personal Google account (decided 2026-12-12), public visibility.
- Bump `version` in `manifest.json` with every change (minor for features, patch for fixes) so the loaded build is visible on `chrome://extensions`.
- Verified 2026-12-11: GitLab's Reviewers sidebar picks up an API-added reviewer live (realtime), within ~2s.

Out of scope: self-hosted GitLab, the Web Store, picking reviewers by workload.
