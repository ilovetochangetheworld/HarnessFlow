# AGENTS.md

> Generic HarnessFlow entry point. Long-lived workflow context lives in
> `.context/`; current demand facts live in `.openspec/`.

## Default Read Set

1. `.context/context-snapshot.md`
2. `.context/rules/global.md`
3. `.context/summaries/current-task.summary.md`

## Working Discipline

- Prefer the user's language.
- Before code changes, confirm `.openspec/plan.md` has a valid unfinished task.
- Check the current branch and avoid direct feature work on protected branches.
- Check `git status --short`; never revert unrelated work.
- Run `harnessflow doctor` when summary freshness, plan consistency, or adapter shims look suspicious.
- Every verification result must include concrete evidence.
- Stop and ask after three consecutive failed attempts at the same task.

Detailed rules live in `.context/rules/*`. Entry files should stay thin.
