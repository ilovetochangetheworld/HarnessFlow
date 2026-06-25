# Hook Specification

Hooks are configuration-driven checks around agent work.

| Event | Purpose |
|---|---|
| SessionStart | Check minimum context, branch, summary freshness, plan state |
| UserPromptSubmit | Warn when code-change intent lacks a valid plan |
| PreToolUse | Warn or block protected branch work and dangerous deletes |
| PostToolUse | Remind about evidence, summaries, and configured guard rules |
| PreCompact | Save task state, attempts, failures, and remaining work |
| Stop | Generate runtime session summary and improvement candidates |
