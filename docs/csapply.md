# csapply

Overwrites files in a project with same-named files from a flat folder, keeping their Unity `.meta` files, byte order marks and line endings.

```bash
csapply [-a] [-n] [-y] [-r] [<target>] [<srcdir>]
```

Overwrites files under `<target>` (default: `$CSAPPLY_TARGET`) with same-named files from the flat folder `<srcdir>` (default: `.`). Shows a plan and asks before writing.

- Files are matched by name, ignoring case. A name with no match, or more than one, is reported and skipped.
- Contents are replaced in place and `.meta` files are never touched, so Unity GUIDs stay as they were.
- Each file keeps its byte order mark and line endings, unless `-r` is given.
- The plan marks files with no git backup: uncommitted changes, untracked, or outside a repository.
- `-n` shows the plan and exits, `-y` applies without asking, and `-a` takes all file types instead of only `.cs`.
