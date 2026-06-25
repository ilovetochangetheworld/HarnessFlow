# HarnessFlow

面向 AI 编码工具的开放工作流运行时。

HarnessFlow 会在项目内安装一层本地工作流：上下文管理、规格先行执行、
Agent 交接、工具适配器以及轻量治理都放在项目仓库里。它刻意保持项目中立：
产品规则应属于目标仓库，而不是绑定在 HarnessFlow 发行包中。

HarnessFlow 主要服务中国开发者，所以文档默认以中文为主；同时保留英文摘要和
命令名称，方便国际协作或开源发布。

## 快速开始

```bash
npm install -g harnessflow
cd your-project
harnessflow install --profile codebuddy
harnessflow doctor
```

本地开发：

```bash
node /path/to/HarnessFlow/bin/harnessflow.mjs install /path/to/project
node /path/to/HarnessFlow/bin/harnessflow.mjs profile add claude /path/to/project
node /path/to/HarnessFlow/bin/harnessflow.mjs capability enable token-governance /path/to/project
```

## 常用命令

| 命令 | 作用 |
|---|---|
| `install [path]` | 安装工作流核心和选定适配器。 |
| `update [path]` | 补齐缺失的托管文件，不覆盖本地修改。 |
| `doctor [path]` | 检查上下文文件、适配器、能力包和 token 预算。 |
| `profile add <id> [path]` | 启用 `codebuddy`、`claude` 或 `codex`。 |
| `capability list [path]` | 查看内置能力和已启用能力。 |
| `capability enable <id> [path]` | 启用内置或项目本地能力。 |
| `route` | 输出确定性的模型路由建议。 |

## 设计原则

- `.context/` 是工具无关的工作流核心。
- `.openspec/` 是需求和执行事实的唯一可信来源。
- 各工具目录只是薄适配器，可以复制入口文件，但不能复制规则。
- 运行时状态应放在被忽略的本地目录中。
- 产品相关约束应作为能力包或项目本地规则存在。

更多说明见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) 和
[docs/ADAPTERS.md](docs/ADAPTERS.md)。

## English

HarnessFlow is an open workflow runtime for AI coding harnesses. It installs a
project-local workflow layer for context management, spec-first execution,
agent handoffs, adapter shims, and lightweight governance. The project is
optimized for Chinese-speaking developers, with English command names and short
English summaries kept for collaboration.
