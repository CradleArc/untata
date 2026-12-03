---
name: prompt-optimize
description: Use when the user's request is brief, oral, or underspecified for a non-trivial task (or when /prompt-optimize is invoked) to sharpen intent, project context, constraints, and acceptance criteria before editing code.
---

# Prompt Optimize

把简短、口语化或边界尚未对齐的指令，转化为贴合 Untata 语境、可直接落地的执行目标，避免理解偏差和返工。

## 何时触发与跳过

- **触发**：显式调用 `/prompt-optimize`；或需求较短/模糊、涉及多模块联动、包含产品或交互取舍、需要自动补全 Untata 约束时。
- **跳过**：明确的单点小改、纯事实问答、或用户已给出完整文件路径与清晰规格的指令，直接执行，不强行拦截。

## 思考方式

1. **先抓真实意图，不套八股模板**：结合当前代码上下文与用户附带的截图/文件，先搞清楚“真正要解决什么体验或工程问题”，把口语需求翻译成清晰的目标，而不是机械罗列空洞字段。
2. **点破隐含分歧，不替用户猜**：如果一句话背后存在两种截然不同的做法（例如“局部微调”还是“整体重做”），在优化稿里直接把关键取舍挑明，让用户拍板。
3. **简短输出，快速确认**：只呈现精炼后的**核心目标**、**涉及范围/边界**与**验收标准**。若仍有关键假设待确认，等用户点头再动手；若已完全清晰无歧义，可直接按优化后的目标推进。
