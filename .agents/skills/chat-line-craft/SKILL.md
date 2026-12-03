---
name: chat-line-craft
description: Use when authoring, auditing, or localizing Untata relationship category lines (crush, ex, conflict) so every option reads like an authentic IM message or memory fragment rather than scripted dialogue.
---

# Chat Line Craft

## Overview

Untata 的分类选项（`src/jury/locales/{zh,zh-TW,en,ja}/{crush,ex,conflict}.js`）不是“写给用户看的产品文案”，而是**人在微信 / LINE / iMessage 里发出去的一行字**，或**记忆里突然冒出来的半截话**。

与 `expression-check` 的分工：
- `expression-check`：负责 UI 文案、产品提示、因果逻辑与整体合规。
- `chat-line-craft`：专责**关系原话语料**的真实聊天感与碎片感，允许不完整、允许不讲逻辑。

## 4 Core Rules

1. **标点按语气着重处理（Punctuation Follows Tone, Not Templates）**
   - **不机械全加，也不机械全删**：标点服务于真实打字时的语气和停顿。
   - 句尾默认不加书面句号 `。` / `.`，仅在刻意传达冷漠、硬生生把天聊死时保留（如 `嗯。`、`算了。`、`Fine.`）。
   - **真实发问、试探、反问保留 `?` / `？`**（如 `睡了吗？`、`至于吗？`、`还能做朋友吗？`）。
   - **有停顿、转折或欲言又止时保留 `，` 或 `…`**（如 `算了，懒得说了`、`要是当时没分…`、`猜我今天见到谁了…算了不说了`）；一口气发出去的短句可用空格或无标点（如 `刚看到 刚才在忙`、`凑合算了`）。

2. **允许省主语与逻辑跳跃（Fragmentary & Subject-Drop）**
   - 真人用手机打字时，大量省略主语（“我 / 你 / 咱们”）和逻辑连词（“因为 / 所以 / 如果 / 但是”）。
   - 越碎越像真的，宁短勿满（如 `凑合算了` 优于 `要不咱俩凑合过得了。`；`早知道不跟你说了` 优于 `早知道这样，我就不该跟你说实话。`）。

3. **禁用剧本腔与书面成语（Ban Melodrama & Literary Words）**
   - 禁用书面连接词、四字成语或小品/偶像剧台词腔（如 `多说无益`、`才肯罢休`、`找不痛快`、`上纲上线`、`如果当时我们没分开`）。
   - 自检标准：**闭上眼想一下，一个普通人深夜躺在床上用大拇指打字，会不会真的按出这几个字？**

4. **四语按各自聊天软件习惯独立落地（Native IM Habits）**
   - **`zh`（微信）**：短句、省主语、空格断句、口语语气自然（`算了`、`懒得`、`非得`），不加多余 `。`。
   - **`zh-TW`（LINE）**：台湾真实聊天口语与语气词（如 `隨便你`、`懶得講`、`真的假的`），不做简繁直转。
   - **`en`（iMessage / Texting）**：松弛口语短句、自然缩写、不加正式句号（如 `all good`、`never mind`、`you up?`、`it's whatever`）。
   - **`ja`（LINE）**：克制、含糊、留白与省略（如 `別に怒ってないよ`、`今ちょっと無理`、`また今度`），杜绝翻译腔。

## Corpus Calibration (Reject vs. Keep)

| 假口语 / 剧本腔（Reject） | 真实聊天 / 记忆碎片（Keep） |
| :--- | :--- |
| `“要不咱俩凑合过得了。”` | `凑合算了` |
| `“刚看到消息，刚才在忙。”` | `刚看到 刚才在忙` |
| `“算了吧，多说无益。”` | `算了 懒得说了` |
| `“你非要听我说对不起才肯罢休吗？”` | `非得我道歉才行是吧` |
| `“今天遇到一件搞笑的事，第一个想发给你。”` | `今天有个超好笑的事 第一个想发你` |
| `“如果当时我们没分开……”` | `要是当时没分` |
| `“早知道这样，我就不该跟你说实话。”` | `早知道不跟你说了` |

## Execution Checklist

1. 保持 `{ id, text, tag }` 结构不变，`id` 与原有桶位一一对应。
2. `tag` 控制在 2–6 字，作为背景漂浮与窄列表的极简记忆锚点；`text` 为真实原话。
3. 严禁出现医疗、疗愈、诊断等敏感词及任何装饰性 Emoji。
4. 修改完成后必跑 `npm run build`。
