# Workflow

## Sources of Truth

| Type | File |
|---|---|
| Long-lived workflow context | `.context/*` |
| Current execution plan | `.openspec/plan.md` |
| Current specification | `.openspec/spec.md` |
| Project map | `.openspec/current_state.md`, `.context/project.md` |
| Recovery cache | `.context/summaries/current-task.summary.md` |
| Runtime state | `.context/runtime/`, `.agent-state/` |

`.openspec/plan.md` is the execution authority. If a summary conflicts with
the plan, refresh the summary from the plan.

## Phases

1. Planning: define scope, facts, risks, and tasks.
2. Implementation: work in small batches from the plan.
3. Verification: run targeted checks and record evidence.
4. Archive: capture decisions, results, and reusable lessons.

## Hooks

Hooks should be generic and configuration-driven. Project-specific checks belong
in `.context/harnessflow.config.json` or local capabilities.
