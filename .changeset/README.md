# Changesets

This folder is managed by [Changesets](https://github.com/changesets/changesets).

When you make a change that users should know about, run `npx changeset`, pick the bump type
(patch, minor or major) and write a one-line summary. Commit the generated markdown file with
your PR. On release, `npx changeset version` turns the pending changesets into a version bump
and a `CHANGELOG.md` entry, and `npm run release` publishes to npm.
