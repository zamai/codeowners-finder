# Codeowners Finder

A Chrome extension for gitlab.com merge requests. GitLab can't request review from a code owner section, so you end up hunting through CODEOWNERS and adding people one by one. Codeowners Finder adds a panel under **Reviewers** that lists every section still missing an approval and lets you request someone in one click.

![Codeowners Finder panel](store/screenshot-2-picks.jpg)

- **Best picks**: people who can approve several open sections at once.
- **One row per section**: click it to see who can approve, ranked by how many other open sections they cover.
- Sections that already have a reviewer requested fold away. The panel hides itself when no specific code owner is needed.

It uses your existing gitlab.com session and GitLab's API. No token, no server, nothing stored. See [PRIVACY.md](PRIVACY.md).

## Install from source

1. Clone this repo.
2. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and pick the folder.

## Build

`./build.sh` writes `dist/codeowners-finder-<version>.zip` for the Chrome Web Store.
