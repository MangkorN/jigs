# gdm

Runs `git diff` showing only added and removed lines, with file headers but no context lines or hunk headers.

```bash
gdm [<git diff options>] [<commit>...] [-- <path>...]
```

Takes any `git diff` arguments, such as `gdm --cached` or `gdm HEAD~3 -- src`. Colors show in a terminal and are left out when the output is piped.
