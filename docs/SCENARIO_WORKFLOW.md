# Untata 每日议题（Daily Scenario）跨文化策划与发布工作流 SOP

> 本工作流规范 Untata 每日议题的设计哲学、数据契约（Schema）、审查流转与发布落库步骤。

---

## 1. 核心设计哲学：同一期号，文化分流 (One Issue, Cultural Divergence)

Untata 坚持 **“一天一题” (Daily Consensus Pulse)**。用户进入产品时沉浸于当天的当下时刻：
- **统一节奏**：全站共用同一个 `publish_date`（如 `2026-11-24`）与统一期号（如 `ISSUE #024`）。
- **文化绝对隔离**：拒绝生硬死板的逐字直译。在同一天，**分类（Category）与问题（Question）按文化语境完全独立切分**：
  - **中文圈 (zh / zh-TW)**：关注即时社交中的边界感、情绪价值耗竭、被动防御（如：微信「仅聊天」断崖降级、合租边界）。
  - **欧美圈 (en)**：关注 Talking Stage 的模糊承诺（Situationship）、DTR（Define the Relationship）推诿、软性幽灵化（Soft-ghosting）。
  - **日本圈 (ja)**：关注读空气文化下的压抑、冷暴力消退（自然消滅）、社交辞令与本音的撕扯。
- **背后的粒子共鸣与投票数据隔离**：
  - 动态背景词云（`CrowdCanvas`）随各语言独立的分类动态切换词库。
  - 投票统计（`tally`）与表决存储（`votes`）严格按 `(case_id, locale)` 分区沉淀。

---

## 2. 数据结构规范 (Case JSON Schema)

每个议题必须遵循以下格式规范：

```json
{
  "id": "case-YYYY-MM-DD",
  "caseNumber": 24,
  "category": "conflict",
  "date": "2026-11-24",
  "time": "12:10",
  "options": [
    { "id": "A", "label": { "zh": "...", "zh-TW": "...", "en": "...", "ja": "..." } },
    { "id": "B", "label": { "zh": "...", "zh-TW": "...", "en": "...", "ja": "..." } }
  ],
  "locales": {
    "zh": {
      "category": "conflict",
      "question": "朋友突然把你设为「仅聊天」却照常点赞，这算体面的安全距离，还是虚伪的冷暴力？",
      "meta": { "title": "...", "description": "..." }
    },
    "zh-TW": {
      "category": "conflict",
      "question": "朋友突然把你設為「僅聊天」卻照常點贊，這算體面的安全距離，還是虛偽的冷暴力？",
      "meta": { "title": "...", "description": "..." }
    },
    "en": {
      "category": "crush",
      "question": "He says \"Let's just see where this goes\" every month. Is this healthy patience or an indefinite situationship?",
      "meta": { "title": "...", "description": "..." }
    },
    "ja": {
      "category": "ex",
      "question": "LINEの返信が2週間途絶え、連絡もないまま終わる「自然消滅」。これは大人の配慮か、卑怯な逃げか？",
      "meta": { "title": "...", "description": "..." }
    }
  }
}
```

### 字段说明：
- `id` (string, required): 唯一主键，格式为 `case-YYYY-MM-DD` 或语义前缀（如 `ex-018`）。
- `caseNumber` (number|string, required): 当期编号（如 `24`）。
- `category` (string, required): 全局缺省/回退分类（`conflict` | `crush` | `ex`）。
- `date` (string, required): `YYYY-MM-DD` 格式。
- `options` (array, required): 两项对立抉择（`A` 与 `B`），提供四语系文案。
- `locales` (object, required):
  - 必须包含 `zh`、`zh-TW`、`en`、`ja` 四个语言块。
  - 每个语言块必须包含当前语境下的专属 `category`（驱动该语言下对应的背景词云粒子）与高穿透力的 `question`。

---

## 3. 策划与发布标准作业流程 (SOP)

```mermaid
flowchart TD
    A["1. 议题提案与文化匹配"] --> B["2. 生成 Proposal 文档并交用户审核"]
    B --> C["3. 同步写入 src/jury/cases.js (SSG预渲染)"]
    C --> D["4. 生成并在 Cloudflare D1 执行 SQL"]
    D --> E["5. 构建与部署到 Cloudflare Pages"]
    E --> F["6. 线上 HTTP 接口与页面核验"]
```

### 步骤 1：议题提案与文化匹配
- 挖掘当下真实社交热点与情绪卡点。
- 分别设定 `zh`、`en`、`ja` 三种文化专属的角度与 Category，确保直击痛点。

### 步骤 2：撰写并提交 Proposal
- 将策划结果整理为 Markdown 提案，包含完整的 JSON Payload。
- 用户拍板确认后再进入代码与数据库落地环节。

### 步骤 3：代码静态层同步 (SSG & SEO)
- 将新题目追加至 `src/jury/cases.js` 中的 `CASES_SEED` 数组头部（新题排在最前）。
- 确保 Astro 编译期能为各语言静态生成 SSG 页面（`/cases/[id]`、`/zh/cases/[id]` 等）并注入正确的语义 Meta Description 与 Schema。

### 步骤 4：落库 Cloudflare D1 (Serverless Dynamic)
- 生成 SQL 语句，向 remote D1 数据库写入：
  ```bash
  npx wrangler d1 execute untata --remote --command="INSERT INTO cases (id, case_number, category, publish_date, time, data, created_at) VALUES (...);" --yes
  ```
- **注意**：非交互式执行必须带 `--yes` 标志，避免进程挂起。

### 步骤 5：构建与自动化部署
- 执行本地编译与远端发布：
  ```bash
  npm run deploy
  ```

### 步骤 6：全链路验证 Checklist
1. **接口校验**：
   - `curl -s "https://untata.reheart.fun/api/cases"` 确认能返回最新题目。
   - `curl -s "https://untata.reheart.fun/api/tally?case=<id>&locale=zh"` 确认语言分流隔离正常。
2. **页面校验**：
   - 检查 `https://untata.reheart.fun/` 及其多语言路由下背景词云是否匹配各自的分类。
   - 检查分享弹窗与各语言 Meta 标签是否完整注入。
