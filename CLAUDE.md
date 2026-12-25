# Tinsel: repo rules

## Commits (required)
- Every commit is authored **and** committed by the repo owner, GitHub account **Cephei18**:
  `Gopika Chauhan <156003501+Cephei18@users.noreply.github.com>`
- Never credit Claude, Anthropic or any other AI tool: no `Co-Authored-By` trailer, no
  "Generated with" line, no AI author or committer. This applies to commits, PRs and tags.
- `.githooks/commit-msg` enforces this. Turn it on once per clone: `git config core.hooksPath .githooks`

## Project
- Static site with no build step: plain ES modules in `js/`, libraries in `vendor/`.
- Run locally with `npx serve .` (or any static server), then open the printed URL.
- Room state is a last-write-wins map (`js/room.js`). Validate anything received from peers in `clean()`.
