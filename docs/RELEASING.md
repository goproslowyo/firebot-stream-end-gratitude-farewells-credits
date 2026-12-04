# Releasing

This project follows [Semantic Versioning](https://semver.org) (`MAJOR.MINOR.PATCH`). A release is
published automatically by GitHub Actions when you push a **`v*` tag** — the
[`release` workflow](../.github/workflows/release.yml) builds the bundle and attaches both
`firebot-stream-end-credits.js` and `stream-end-sequence.firebotsetup` to the GitHub Release.

## Cut a release

1. **Bump the version** in the places that must stay in sync:
   - `package.json` → `"version"`
   - `package-lock.json` → both `"version"` fields at the top (or run `npm install` after editing
     `package.json`)
   - `src/main.ts` → `manifest.version` on the plugin (this is what Firebot shows)
   - `src/main.test.ts` → the `manifest.version` assertions (the tests pin it)

2. **Update `CHANGELOG.md`**: move the `[Unreleased]` items under a new
   `## [X.Y.Z] - YYYY-MM-DD` heading, and add the matching link references at the bottom.

3. **Commit, tag, push:**

   ```bash
   git commit -am "release: vX.Y.Z"
   git tag vX.Y.Z
   git push origin main --tags
   ```

4. The release workflow runs on the tag and publishes the release with both artifacts. The release
   notes are that version's `CHANGELOG.md` section plus a compare link (the run fails if the section
   is missing). Afterwards, give the release a short title on GitHub (`vX.Y.Z — what's new`) and
   tidy the notes for streamers if you like: a one-line summary, **💥 Breaking changes** first,
   then ✨ New / 🔧 Changed / 🐛 Fixed, and **⬆️ Upgrading** steps.

5. **Community plugin listing:** download `firebot-stream-end-credits.js` *from the published
   release* and take its hash (`shasum -a 256 firebot-stream-end-credits.js`). Put that in the
   community manifest's `sha256`, with the new `version`, `downloadUrl` and `releaseDate`. (Local and
   CI builds have matched so far, but the listing must use the hash of the file people download.)

## Notes

- The `version` inside `stream-end-sequence.firebotsetup` is Firebot's **setup-format** version, not
  this project's version — leave it alone.
- Commit messages use conventional prefixes (`feat:`, `fix:`, `docs:`, `chore:`, `ci:`).
- The CI workflow (`ci.yml`) runs typecheck, tests, lint, and build on every PR and push to `main`.
