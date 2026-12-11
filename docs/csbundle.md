# csbundle

Bundles the `.cs` files of a source tree into one text file per folder, named by the folder's relative path.

```bash
csbundle [-p <prefix>] [-o <outdir>] [-d <depth>] [-n] [<srcdir>]
```

Writes one `.txt` per directory under `<srcdir>` (default: `.`), named by its relative path: `Root.txt`, `Root_Drivers.txt`, `Root_Settings_SubSettings.txt`. Bundles go to `~/cs_bundles/<srcdir name>/` unless `-o` names another directory, and replace earlier bundles with the same prefix there. Each file in a bundle starts with a `// ===== path =====` header, unless `-n` is given.

- `-p <prefix>` names the root bundle and prefixes the others (default: `Root`).
- `-d <depth>` caps the number of bundles: directories deeper than `<depth>` (`<srcdir>` is 0) go into their ancestor's bundle, so `-d 0` makes a single file.
