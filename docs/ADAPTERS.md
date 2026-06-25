# 适配器指南

HarnessFlow 保持一个统一的工作流核心，并为不同 AI 编码工具暴露薄适配器。
适配器只负责让工具找到入口；规则、流程和治理都应保留在 `.context/` 中。

## CodeBuddy

`profile add codebuddy` 会创建：

- `.codebuddy/project.yaml`
- `.codebuddy/commands/*`
- `.codebuddy/agents/*`

命令和 Agent 文件只指向 `.context/`。

## Claude Code

`profile add claude` 会创建：

- `CLAUDE.md`
- `.claude/commands/*`

入口文件会引导工具读取 `AGENTS.md` 和 `.context/`。

## Codex

`profile add codex` 默认创建项目本地命令引用。使用 `--user-prompts` 可以创建
用户级 prompt 符号链接。

用户级符号链接会在多个项目之间共享。移除 profile 时默认不会删除这些链接。

## English

Adapters are intentionally thin. CodeBuddy, Claude Code, and Codex profiles
create tool-specific entry files that point back to the shared `.context/`
workflow core.
