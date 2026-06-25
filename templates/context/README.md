# 上下文核心

这个目录是工具无关的工作流核心。各工具的入口文件应指向这里，而不是复制规则正文。

## 最小读取集

1. `.context/context-snapshot.md`
2. `.context/rules/global.md`
3. `.context/summaries/current-task.summary.md`

## 维护原则

- 共享工作流规则放在 `.context/`。
- 产品相关规则放在本地能力或项目规则中。
- 将 `.openspec/plan.md` 视为执行事实的可信来源。
- 将摘要视为恢复缓存。
- 保持适配器文件轻薄。

## English

This directory is the tool-neutral workflow core. Tool-specific entry files
should point here instead of copying rule bodies.
