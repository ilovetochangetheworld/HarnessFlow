# HarnessFlow 架构

HarnessFlow 分为三层：

| 层级 | 所有者 | 示例 |
|---|---|---|
| 运行时发行包 | HarnessFlow | 模板、CLI、通用检查、适配器 shim |
| 项目工作流 | 目标仓库 | 项目配置、本地规则、已启用能力 |
| 会话状态 | 本地机器 | 运行时摘要、临时报告、缓存文件 |

## 核心约定

1. 默认上下文必须保持小而稳定。
2. 执行事实应记录在 `.openspec/plan.md`。
3. 摘要是恢复缓存，不是执行权威来源。
4. 工具适配器可以重复发现入口文件，但规则必须留在 `.context/`。
5. 允许项目本地能力，并且它们必须在安装和更新后继续保留。

## 能力包结构

每个能力目录包含：

```text
manifest.json
README.md
rules/
gates/
hooks/
```

内置能力应保持通用。产品规则应由目标仓库或私有发行包提供。

## 更新策略

当前版本采用保守更新策略：

- 只补齐缺失的托管文件。
- 保留已有文件，不覆盖本地修改。
- 报告冲突，交由人工或 AI 辅助合并。
- 永远不触碰运行时状态。

## English

HarnessFlow has three layers: runtime distribution, project workflow, and local
session state. The core design keeps shared workflow rules in `.context/`, uses
`.openspec/plan.md` as the execution source of truth, and treats adapters as
thin entry points rather than rule owners.
