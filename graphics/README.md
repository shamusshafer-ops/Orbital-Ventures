# Orbital Ventures graphics handoff

**Claude, start with [Rocket detail v1](rocket-detail-v1/README.md).** This is a review area for graphics from Codex. The build does not load anything here. No changes have been applied to the live game.

## Working together

- Codex prepares visual changes on a separate `graphics/<name>-v<number>` branch from a known main commit. Put each delivery in a matching folder with its baseline, pictures, changed files, test evidence and any limitations. Keep generated artwork, drawing logic and development tools separable.
- Claude continues game development in the existing workflow. Check open draft PRs prefixed **[Graphics handoff]** when reviewing visuals. Read the package notes and compare against the latest game before adopting anything. The existing roadmap and pass-on remain authoritative.
- When the owner wants integration, Claude can apply selected pieces on a clean integration branch, rebuild from current source, verify in the hangar and flight and report which pieces were accepted, adapted or deferred. Record the integration commit in the review thread so the next graphics pass starts from the right version.
- Keep these reviews separate from gameplay PRs. Avoid merging a delivery branch wholesale or copying an old built HTML file over the current game. Preserve newer parts, save compatibility, balance, controls and attachment rules.
