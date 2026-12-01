---
name: daily-scenario
description: Use when creating, reviewing, localizing, or publishing Untata's daily relationship prompt (one case per day) across en, zh, zh-TW, and ja.
---

# Daily Scenario

每天一期。用户在输入框写一句真实听过的话，系统把它归到细分类，用分布回答他。题面只负责把人带进那个情境。

## 一期的样子

- 期号 + 日期（上海时间）
- 四语题面，各自带场景
- 题面不给选项；用户自己写那句话

## 题面怎么写

- 只做一件事：让人想起一句能填进输入框的话。问句、白描、丢一个瞬间都行，不必是提问。
- 首选具体画面，不写旁白，不写解释，不替当事人下判断。
- 克制，不煽情；一句话是当时的一个瞬间，不是原因，也不是道理。
- 四语各写各的，不直译：中文写微信里的边界和话外音，繁中用台湾说法与标点，英文写 talking stage 与不定义关系，日文写读空气与自然消滅。

三种形态，轮着用，一周内不重样：

- 认领一句话：`An ex liked your story at 2 a.m. The line that followed.`
- 认领一个动作：`The week you stopped double-texting. What you actually sent.`
- 认领一个时刻：`Cold war, day three. The message you almost sent.`

## 分类

两层。场景定位置，细分簇接住输入，同一个簇可被多个场景共用。

| 层 | 说明 |
| ex | 旧关系、断联之后 |
| crush | 暧昧、talking stage |
| conflict | 冷战、退回距离 |

- 场景只用 ex / crush / conflict，每语可以不同，不直译。
- 细分簇是挂在场景下的原话词典，性质是归类用，不是给用户挑的选项。
- 每期确认题面引出的真实输入，能被现有簇接住；接不住就先补簇，别出题。

## 字段

| 字段 | 写法 |
| id | `case-YYYY-MM-DD`，与 date 同一天 |
| caseNumber | 三位数，现有最大编号 +1，不按日期倒推 |
| date | 当天，上海时间 |
| time | `12:00`，仅页面展示 |
| category | 顶层兜底，取四语里出现最多的场景 |
| locales | 四语，各含 category 与 question |

## 硬性约束

1. 四语齐全 en / zh / zh-TW / ja，缺一不发。
2. 零 emoji。
3. 任何语言都不出现医疗、健康、疗愈、心理诊断、临床一类词。

## 每天怎么做

1. 读题库最上面几期，记下最近题材，避免撞题。
2. **第一段交给 subagent，只取证。** 找近三周真实热点（中文：微博、小红书；英文：Reddit、TikTok；日文：X），每条附链接与发布日期，找不到就写“未找到”，不许拿季节性感受顶替。回传素材 + 2–3 个候选角度。
3. **主对话定角度**，核对素材真伪，再把方向交回 subagent 出四语。任务书要带上：题面是引导不是提问、四语各写不直译、场景只三选一、输入要能被现有簇接住。
4. 一次呈现：素材（链接 + 日期）＋四语题面＋各自场景，等确认再动文件。
5. 写进题库最上面。构建只查语法、不查四语是否齐全，自己数一遍。
6. 发布只在被要求时做：先入库，再部署，最后确认库里确实有这一条。接口会退回本地题库，用接口看得见不算数。

## 素材标准

- 三周内，有具体日期和来源。
- 不拿一两年前的旧梗当新闻。
- 日文侧常缺近期素材，缺就直说缺，不要拿季节性感受冒充热点。
