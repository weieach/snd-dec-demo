# SEMI Flow #1 · 厂务经理 — Chat Demo Findings

How the floating AI-chat demo for the 电子行业 (SEMI) booth should be organized, compiled from:

| Source | What it contributed |
|---|---|
| `ref (floating chat panel)/销大展区DEMO_Kickoff_4页.pdf` (p.9–14) | **Primary.** Persona, the 厂务经理's day, the four chat moments, card contents and sample data |
| `ref (floating chat panel)/SEMI_AI_Native_场景详细设计_V0.5.html` | Process flows, branch/exception paths, acceptance rules, "minimum viable input" boundaries |
| `ref (agent studio)/confirmandsendenergyreport.html` | Existing Agent-Studio prototype: structured query-spec card, metric detail fields, confirm-and-send pattern, 4-dept detail copy |
| `ref (agent studio)/DESIGN_SYSTEM_Aug5.md` | Visual language (tokens, type, motion, do/don't) |
| `ref (floating chat panel)/chat placement.png` | Placement: FAB bottom-right, panel docked above it, over a dark 3D cockpit page |

---

## 1. Story in one line

> 电子厂房引入 AI Native 与数字员工，让厂务经理从"找数据、写报告"转向"看结论、做决策"。

The chat is **EEO AI Chat**; the proactive voice inside it is the digital employee **「经理助理」**. The persona is **厂务经理（EHS）** — oversees the four sections (水课 / 电课 / 气化课 / 机械课) and EHS compliance.

**Through-line for every card:** 人定义目标 → Agent 主动发现、分析、处理 → 证据链可查 → 人工确认闭环. Humans keep: 现场安全判断 · 审批签字 · 应急指挥.

---

## 2. Demo structure — 5 beats inside one chat thread

The PDF's "厂务经理的一天" has 4 numbered beats (8:30, 9:30, 10:30, 11:30) plus the 17:20 evening push. In the chat they become one continuous thread, driven by the **today's to-do list** that the morning report creates.

| # | Time | Beat | Who starts it | Chat content | Closes with |
|---|---|---|---|---|---|
| 0 | 08:20 | **晨报推送** | 经理助理 (proactive) | Morning-report card | 2 to-dos scheduled |
| 1 | 09:30 | **领导汇报要点** | User (chip) | 5-KPI brief card + "在 3D 驾驶舱中打开" | Hand-off to background page |
| 2 | 10:30 | **能评电量报表** (待办 1) | User (natural language) | Param recognition → table + chart → send | 待办 1 ✓ 已完成 |
| 3 | 11:30 | **前日隐患整改复查** (待办 2) | User (natural language) | Status breakdown → table → evidence / notify | 待办 2 ✓ 检查完成 (hazards **not** closed) |
| 4 | 17:20 | **晚报汇总** | 经理助理 (proactive) | Day summary + tomorrow pre-plan + night watch | — |

Beat 1 is mostly a background-page moment (3D cockpit + 运营看板); the chat only supplies the talking points and the jump. Beats 0, 2, 3 are the core AI-Chat moments (these are what the vendor MT scoped as "AI 报表专家" + "Plan my day").

### Beat 0 — 08:20 厂务运行晨报 (PDF p.11 · HTML "开场")
- Pushed by 经理助理, slides in once on open. Header: `过去 12 小时 20:00–08:00 ｜ 12/08 08:20 自动推送`, status pill `整体正常 · 今日待办 2 项`.
- **KPI row (6):** 四科室运行 正常 · 告警 0 · 工单 0 · 未闭环隐患 **2**（1 项今日到期） · 全厂用电 236 MWh（环比 -1.2%） · 环保排放 达标.
- **四科室摘要:** 水课 / 电课 / 气化课 / 机械课 — one line each (PDF copy; richer copy available in the Agent-Studio prototype, e.g. UPW 电导率 0.055 μS/cm).
- **今日重点待办:** 高 09:00 发送能评报表 · 高 10:00 检查前日隐患整改 · 中 14:45 高风险作业监督（人工）.
- **今日关注:** 危废暂存区标识整改今日到期 · 13:30 跨部门风险评审 · 午后雷雨预警.
- **Buttons:** `生成能评报表` (primary) · `检查隐患整改` (secondary) · `订阅日终汇总` (ghost).
- Motion (HTML spec): sections fade in in order, play once, no persistent blinking.

### Beat 2 — 10:30 AI Chat 生成电量报表 (PDF p.13 · HTML 场景 1)
User prompt: *"帮我生成 11 月全厂分科室用电量报表，与 10 月做环比，发给能源管理组。"*

1. **识别卡** — chips: 周期 2026-11 ｜ 范围 全厂·按科室 ｜ 指标 用电量、环比 ｜ 接收 能源管理组. Chips are clickable/editable (pattern from Agent-Studio prototype "结构化查询条件（点击可修改）").
2. **Working steps** (with timer, like the placement screenshot): 识别周期/对象/指标 → 查询授权范围内用电数据 → 按能评口径计算 → 生成报表.
3. **Report card** — grouped bar (10月 vs 11月 per 科室) + table:

   | 科室 | 11月 MWh | 10月 MWh | 环比 |
   |---|---|---|---|
   | 水课 | 1,820 | 1,765 | +3.1% |
   | 电课 | 2,460 | 2,512 | -2.1% |
   | 气化课 | 1,135 | 1,098 | +3.4% |
   | 机械课 | 3,905 | 3,870 | +0.9% |
   | **合计** | **9,320** | **9,245** | **+0.8%** |

   Buttons: `下载 Excel` · `下载 PDF` · `邮件发送`.
4. **Confirm-send card** (human confirmation): recipient 能源管理组, attachment `.xlsx`, subject line → `确认发送` / `取消`.
5. **Done:** `✓ 已发送至 能源管理组（邮件附 Excel）· 待办 1 已更新为完成`.

Branches from HTML (show at least one as an optional path): 需求不明确 → 主动追问; 数据不足 → 提示限制, never fabricate; 需要修改 → keep context, recompute.

### Beat 3 — 11:30 AI Chat 检查隐患整改 (PDF p.14 · HTML 场景 2)
User prompt: *"昨天登记的安全隐患现在整改得怎么样了？哪些还需要我跟进？"*

1. **Summary:** `12/07 共登记隐患 4 项：已关闭 1 · 待验收 1 · 需跟进 2` — segmented status bar.
2. **Table:**

   | 编号 | 隐患描述 | 整改状态 |
   |---|---|---|
   | H-01 | 特气柜排风压差偏低 | 已整改 · 待验收 (orange) |
   | H-02 | 化学品库洗眼器水压不足 | 已关闭 (green) |
   | H-03 | 危废暂存区标识缺失 | 整改中 · 今日到期 (red) |
   | H-04 | 配电室消防通道堆物 | 证据不足 · 待核查 (red/gold) |

3. Buttons: `查看整改证据` (evidence per item: 工单 / 照片 / 检测记录, with gaps flagged) · `通知责任人跟进` (confirm card listing H-03, H-04 owners).
4. **Done:** `✓ 检查完成，待办 2 已更新；未关闭隐患继续跟踪，不自动销项`.

**Hard rule (both sources):** 检查完成 ≠ 隐患关闭. AI never substitutes for authorized acceptance; missing evidence is marked, not filled in.

### Beat 4 — 17:20 晚报汇总 (PDF p.10)
Not specified in detail anywhere. Proposed: 经理助理 pushes the day's result — 2/2 待办完成, 2 项隐患仍在跟踪, 明日预排 to-dos, "经理助理夜间监控已开启". Only shown if 订阅日终汇总 was clicked (or via presenter control).

---

## 3. Chat panel organization (UI)

**Placement (from screenshot):** round green FAB with sparkle icon, bottom-right. Panel docks above/left of it, ~460 px wide, ~75 vh tall, dark glass, over the host page. Expand toggle widens it for card-heavy beats.

```
┌ Header ─ ✦ AI 助手 · 经理助理在线 ── [历史] [展开] [✕]
├ Context strip ─ 今日待办 2 项 · 进度 0/2   (live, updates as beats close)
├ Thread ─ proactive push cards / user bubbles / AI cards / working steps
├ Quick chips ─ context-aware suggestions (next beat first)
└ Composer ─ textarea · 附件 · 发送   "引导点选优先，也可自由输入"
```

**Card vocabulary (reuse across beats):**

| Card | Accent | Used in |
|---|---|---|
| Push / report card | green | 晨报, 晚报 |
| KPI tile row | per-metric status color | 晨报, 汇报要点 |
| Recognition chips | cyan (selection) | 报表 |
| Working steps + timer | cyan → green ✓ | 报表, 隐患 |
| Chart + table card | green / gray baseline | 报表 |
| Status breakdown + table | severity colors | 隐患 |
| Confirm (human-in-loop) card | gold | 邮件发送, 通知责任人 |
| Done / receipt line | green | end of each beat |

**Demo-driving:** the booth demo should be *guided-click first, free text second* (same as the Agent-Studio prototype). Each card's buttons and the quick chips advance the story; typed text is keyword-routed to the nearest beat, with a polite fallback. A small presenter bar (hide with **H**) jumps to any beat and resets.

---

## 4. Visual rules applied (design system, dark default)

- Dark atmosphere: navy `#0a1724 → #0e1d2c` with green/blue radial glows; glass panels (`backdrop-filter: blur(16px)`, 1 px `--line`).
- **Green = do** (CTAs, success) · **Cyan = select/focus** · **Orange = elevated** · **Red = critical** · **Gold = manual / human step** · Purple only as specialty accent.
- YaHei stack; titles 900, chips 800, meta 700; uppercase kickers with 0.1em tracking.
- Pills for actions (999 px); panels 14–18 px radius.
- Motion: hover 0.16s lift 1 px; card enter 0.42–0.62s expo-out `cubic-bezier(.22,1,.36,1)`, Y 8–16 px; typing dots 1.2s; no skeleton shimmer; reduced-motion honored.
- Charts: prior period in muted gray, current period in brand green (not a two-hue categorical pair — brand green/cyan both fail the dark-mode lightness band). Legend for ≥2 series; status colors always with a text label.

---

## 5. Inconsistencies & open questions (need business confirmation)

| # | Issue | Sources | Prototype choice |
|---|---|---|---|
| 1 | Persona name: **厂务经理 / 经理助理** (PDF) vs **EHS 主管 / 主管助理** (HTML) | PDF p.9 vs HTML | 厂务经理 / 经理助理 (as requested) |
| 2 | Timing: report push 08:20 (PDF) vs 08:00 (HTML); to-dos at 09:00/10:00 in the card but 10:30/11:30 on the timeline | PDF p.10–11, HTML | Push 08:20; to-do cards show 09:00/10:00 due times; beats labeled 10:30/11:30 |
| 3 | Report scope: **11月 monthly by dept** (PDF) vs **昨日 FAB-1 daily, 28 meters** (Agent-Studio prototype) | PDF p.13 vs agent studio html | PDF monthly table |
| 4 | Energy numbers don't reconcile: 236 MWh / 12 h (晨报) ≈ 470 MWh/day, but 9,320 MWh/month ≈ 310 MWh/day; 汇报 page shows 28.6 MWh | PDF p.11–13 | Keep each number where the PDF puts it; flag |
| 5 | 晨报 says **工单 0** while 4 hazards have 整改工单 — HTML explicitly asks to confirm "无工单" doesn't conflict | HTML 开场 | Read as "无**新增**工单" (PDF sub-label) |
| 6 | Hazard cases are placeholders — PDF: "需以真实或专家认可案例替换" | PDF p.14, HTML 2.4A | Use PDF H-01…H-04, mark 演示示意 |
| 7 | Real send vs simulated send; recipients; approval | HTML 1.5 | Simulated, with confirm step |
| 8 | Fixed template vs dynamic report | HTML 1.5 | Fixed template + editable chips |
| 9 | Should 通知责任人 create a follow-up task? | HTML 2.5 | Simulated notification only |
| 10 | 17:20 晚报 content undefined | PDF p.10 | Proposed in §2 Beat 4 |
| 11 | Design-system dark = navy; placement screenshot / Agent-Studio prototype = near-black green | DS vs screenshot | Follow design system tokens |

Footnote required on every data card: **界面与数据为演示示意，非实际运行数据**.

---

## 6. Prototype location

`prototype/index.html` (+ `styles.css`, `app.js`) — static, no build step. Serve the folder and open `index.html`; the background is a placeholder.
