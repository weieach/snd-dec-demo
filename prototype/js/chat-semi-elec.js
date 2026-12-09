/* ==========================================================
   AI 助手 · SEMI 电子厂房 · 电课经理（用户旅程 02）
   内容来源：ref/floating chat panel/flow 1 电子厂房 (SEMI)/
     SEMI_AI_Native_场景详细设计_V0.5.html
       · 场景 3 配置数字员工「电课值班工程师」（Identity / Scope / Trigger /
         Skills / Permissions / Reporting → 模拟测试 → 经理确认发布）
       · 场景 4 电压暂降智能排查（A 事件触发及故障溯源 · B 设备与经济影响 ·
         C 证据链与双报告 → 复核推送）
   Active when the header is on SEMI and the Agent Studio user chip is set
   to 电课经理. Registers on window.EEOChatScenarios; js/chat.js supplies the
   shared thread primitives (core). The published worker (sw7) and the
   09:42 sag task (st1) stay in sync with Agent Studio via `eeo:event`.
   界面与数据为演示示意，未连接真实 EEO / 专业算法 / 成本系统。
   ========================================================== */
(() => {
  'use strict';
  window.EEOChatScenarios = window.EEOChatScenarios || {};
  window.EEOChatScenarios['semi-elec'] = (C) => {
    const { esc, aiMsg, append, typing, stream, steps, receipt, run, kpi, toast } = C;
    const md = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    const WID = 'DW-ELEC-01', TASK = 'T-SAG-0942';
    const PROMPTS = {
      config: '帮我新建一位电课值班工程师：7×24 值守 110kV 变电站和 Fab1 / Fab2 / CUB 配电系统，发生电压暂降时自动排查，生成技术分析和经济损失报告。',
      sag: '电压暂降排查进展如何？',
    };
    const STAGES = ['publish', 'alert', 'trace', 'impact', 'report'];

    const fresh = () => ({
      open: false, wide: false, busy: false, clock: '08:40', pendingPush: null,
      beats: [false, false, false, false, false], todos: [],
      drafted: false, tested: false, published: false, escalate: 30,
      alertQueued: false, alert: false, trace: false, impact: false, report: false, pushed: false,
    });
    const S = () => C.S;

    // ---------- small builders ----------
    const tag = (text, cls) => ({ text, cls });
    const evid = (ids) => `<div class="evi-tags">${ids.map((i) => `<span class="evi-tag"><i class="ph-bold ph-link-simple"></i>${i}</span>`).join('')}</div>`;
    const flow = (nodes) => `<div class="aflow">${nodes.map((n, i) => `${i ? '<i class="ph-bold ph-caret-right aflow-arrow"></i>' : ''}<div class="aflow-node ${n[2] || ''}"><b>${n[0]}</b>${n[1] ? `<small>${n[1]}</small>` : ''}</div>`).join('')}</div>`;
    const gateCard = (key, title, items, action, label, note) => `<div class="card gold" data-await data-card="${key}">
      <div class="card-head">
        <div><div class="card-kicker"><i class="ph-fill ph-hand-pointing"></i>需要你确认 · 人工节点</div><div class="card-title">${title}</div></div>
        <span class="pill gold">待确认</span>
      </div>
      <div class="card-body"><div class="gate-list">${items.map((g, i) => `<button class="gate-item" data-action="e-gate" data-i="${i}"><i class="ph-bold ph-square"></i><span>${g}</span></button>`).join('')}</div></div>
      <div class="card-foot">${action}<span class="card-note">${note}</span></div>
    </div>`;
    const finishFoot = (btn, label, pillCls, pillText) => {
      const card = btn.closest('.card');
      card.classList.add('is-done');
      card.querySelectorAll('.card-foot .btn, .gate-item').forEach((b) => (b.disabled = true));
      btn.disabled = false; btn.classList.add('is-done'); btn.innerHTML = `<i class="ph-bold ph-check"></i>${label}`;
      const p = card.querySelector('.card-head .pill'); if (p) { p.className = `pill ${pillCls}`; p.textContent = pillText; }
      return card;
    };
    const lastBody = () => [...document.querySelectorAll('#thread .msg-ai .msg-body')].pop();

    // ==========================================================
    // Single-line diagram（单线图爆红 → 溯源路径）
    // ==========================================================
    function sld(mode) {
      const trace = mode === 'trace';
      const box = (x, y, w, label, cls = '') => `<g class="bx ${cls}"><rect x="${x}" y="${y}" width="${w}" height="22" rx="6"/><text x="${x + w / 2}" y="${y + 14.5}" text-anchor="middle">${label}</text></g>`;
      const meter = (x, y, id, state) => `<g class="mt ${state}"><circle cx="${x}" cy="${y}" r="5.5"/>${state === 'alarm' ? `<circle class="ring" cx="${x}" cy="${y}" r="5.5"/>` : ''}<text x="${x + 9}" y="${y + 3.5}">${id}</text></g>`;
      return `<svg class="sld ${mode}" viewBox="0 0 420 214" role="img" aria-label="供配电单线图：${trace ? '暂降源位于上游 220kV 变电站，扰动方向自上而下' : '3 个 PQ 监测点告警'}">
        <g class="ln ${trace ? 'hot' : ''}"><path d="M210 30 V48"/></g>
        <g class="ln"><path d="M210 70 V82 M210 82 H130 V92 M210 82 H290 V92 M130 114 V134 M290 114 V134 M40 134 H390 M70 134 V166 M185 134 V166 M300 134 V166 M380 134 V166"/></g>
        ${trace ? '<g class="ln hot"><path d="M210 70 V82 H290 V92 M290 114 V134 M185 134 V166 M300 134 V166"/></g>' : ''}
        ${box(130, 8, 160, '220kV 上游变电站（外部电网）', trace ? 'src' : '')}
        ${box(160, 48, 100, '110kV 进线')}
        ${box(90, 92, 80, '1# 主变')}${box(250, 92, 80, '2# 主变')}
        <text class="bus" x="44" y="128">10kV 母线</text>
        ${box(30, 166, 80, 'Fab1 洁净室')}${box(140, 166, 90, 'Fab2 光刻区', trace ? 'hit' : '')}${box(255, 166, 90, 'CUB 动力站', trace ? 'hit' : '')}${box(350, 166, 60, '厂务办公')}
        ${meter(268, 59, 'PQ-110-IN', 'alarm')}${meter(70, 152, 'PQ-F1-03', 'gap')}${meter(185, 152, 'PQ-F2-07', 'alarm')}${meter(300, 152, 'PQ-CUB-02', 'alarm')}
        ${trace ? '<g class="dir"><path d="M120 30 V60" marker-end="url(#sldArrow)"/><text x="58" y="44">扰动方向</text><text x="58" y="56">自上游传入</text></g><defs><marker id="sldArrow" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 z"/></marker></defs>' : ''}
      </svg>`;
    }
    // RMS voltage of the three alarmed meters (% Un, -40…160 ms)
    function rms() {
      const W = 400, H = 132, p = 26, t = [-40, -20, 0, 20, 40, 60, 80, 100, 120, 140, 160];
      const series = [
        { id: 'PQ-110-IN', c: 'var(--red)', v: [100, 100, 99, 72, 68, 69, 70, 71, 74, 97, 100] },
        { id: 'PQ-F2-07', c: 'var(--orange)', v: [100, 100, 99, 75, 71, 72, 72, 73, 76, 97, 100] },
        { id: 'PQ-CUB-02', c: 'var(--cyan)', v: [100, 100, 99, 77, 73, 74, 74, 75, 78, 98, 100] },
      ];
      const x = (i) => p + ((W - p - 8) * i) / (t.length - 1), y = (v) => 10 + ((H - 34) * (102 - v)) / 40;
      const grid = [100, 90, 80, 70].map((v) => `<line x1="${p}" x2="${W - 8}" y1="${y(v)}" y2="${y(v)}" class="${v === 90 ? 'thr' : ''}"/><text x="${p - 4}" y="${y(v) + 3}" text-anchor="end">${v}</text>`).join('');
      const lines = series.map((s) => `<polyline points="${s.v.map((v, i) => `${x(i)},${y(v)}`).join(' ')}" style="stroke:${s.c}"/>`).join('');
      const ticks = t.filter((_, i) => i % 2 === 0).map((v) => `<text x="${x(t.indexOf(v))}" y="${H - 4}" text-anchor="middle">${v}</text>`).join('');
      return `<div class="chart-legend">${series.map((s) => `<span><i style="background:${s.c}"></i>${s.id}</span>`).join('')}<span><i class="thr-sw"></i>90% 暂降阈值</span></div>
        <svg class="rms" viewBox="0 0 ${W} ${H}" role="img" aria-label="三个监测点电压有效值：09:42:17 同时跌落至 68%–73%，持续约 120 毫秒后恢复">${grid}${lines}${ticks}</svg>`;
    }

    // ==========================================================
    // Greeting + starters
    // ==========================================================
    function greet() {
      const body = aiMsg('EEO AI 助手 · 电课');
      append(body, `<div class="ai-text">你好，电课经理。我是 EEO AI 助手：可以用对话为电课<b>配置 7×24 值守的数字员工</b>，事件发生时也会带你查看数字员工的<b>排查过程、证据链与报告</b>。</div>`);
      append(body, `<div class="starters">
        <button class="starter t-cyan" data-action="e-config"><i class="ph-fill ph-user-gear"></i><span><b>配置电课值班工程师</b><small>场景 3 · Agent Studio · 7×24 值守</small></span></button>
        <button class="starter t-red" data-action="e-sag"><i class="ph-fill ph-lightning"></i><span><b>电压暂降智能排查</b><small>场景 4 · 事件触发 · 双报告 + 证据链</small></span></button>
      </div>`);
    }

    // ==========================================================
    // 场景 3 · 配置数字员工（对话生成 + 结构化预览）
    // ==========================================================
    function configRows(st) {
      const skills = ['告警关联', 'SOE 分析', '事件波形分析', '电气故障溯源', '设备关联分析', '经济影响评估', '报告生成', '消息推送'];
      const rows = [
        ['identification-badge', '岗位', '电课值班工程师 · 所属<b>电课</b> · 汇报对象：电课经理'],
        ['map-pin', '范围', '110kV 变电站、Fab1 / Fab2 / CUB 配电系统 · <b>28 个 PQ 监测点</b> · 供配电单线图'],
        ['alarm', '触发', '<b>7×24 值守</b> · 电压暂降告警（任一 PQ 监测点）· 5 秒窗口内多点告警聚合为 1 个事件'],
        ['puzzle-piece', 'Skills', `<div class="cfg-chips">${skills.map((s) => `<span>${s}</span>`).join('')}</div>`],
        ['key', '权限', `<div class="perm-l"><span class="ok"><i class="ph-bold ph-check"></i>查询 · 分析 · 生成报告</span><span class="ok"><i class="ph-bold ph-check"></i>推送报告（经复核）</span><span class="no"><i class="ph-bold ph-x"></i>设备控制 / 开关操作</span><span class="no"><i class="ph-bold ph-x"></i>关闭工单 / 安全验收</span></div>`],
        ['megaphone', '汇报', `报告经电课经理复核后定向推送 · <b data-v="esc">${st.escalate} 分钟</b>内无法定位来源 → 升级厂务经理`],
      ];
      return rows.map(([i, k, v]) => `<div class="cfg-row"><span class="cfg-k"><i class="ph-fill ph-${i}"></i>${k}</span><div class="cfg-v">${v}</div></div>`).join('');
    }
    function doConfig() {
      return run(async (id) => {
        const st = S();
        C.setClock('08:40'); st.beats[0] = true;
        const body = aiMsg('Agent Studio 助手', tag('配置数字员工', 'cyan'));
        await steps(body, '解析岗位需求', [
          ['识别岗位、科室与值守时间', 'Agent 配置管理'],
          ['绑定监控范围：设备与监测点', '设备拓扑服务'],
          ['推荐 Skills 与权限边界', 'Skills Registry'],
        ], id);
        await stream(body, '已按 **岗位 / 范围 / 触发 / Skills / 权限 / 汇报** 六项生成配置草案。可以直接告诉我要改的地方，例如“升级时限改为 15 分钟”；确认后先做模拟测试。', id);
        append(body, `<div class="card cyan" data-card="config">
          <div class="card-head">
            <div><div class="card-kicker"><i class="ph-fill ph-identification-badge"></i>Agent Studio · 配置草案</div><div class="card-title">电课值班工程师</div><div class="card-sub">${WID} · 对话生成，可在 Agent Studio 中结构化调整</div></div>
            <span class="pill cyan">草案</span>
          </div>
          <div class="card-body"><div class="cfg">${configRows(st)}</div></div>
          <div class="card-foot">
            <button class="btn btn-primary" data-action="e-test"><i class="ph-bold ph-flask"></i>模拟测试</button>
            <button class="btn btn-ghost" data-action="e-adjust"><i class="ph-bold ph-sliders-horizontal"></i>调整配置</button>
            <span class="card-note">测试不通过不得发布</span>
          </div>
        </div>`);
        st.drafted = true;
      });
    }
    function doTest(btn) {
      const st = S();
      if (st.tested) { toast('模拟测试已通过', 'ph-info'); return; }
      run(async (id) => {
        btn.disabled = true;
        const body = aiMsg('Agent Studio 助手', tag('模拟测试', 'cyan'));
        await steps(body, '模拟测试 · 回放电压暂降样例', [
          ['加载单线图与 28 个监测点', '设备拓扑服务'],
          ['回放样例告警（3 个监测点）', 'EEO 告警服务'],
          ['校验触发规则与 5 秒告警聚合', '任务触发服务'],
          ['校验 Skills 调用与权限边界', 'Skills Registry'],
        ], id);
        receipt(body, '<b>测试通过</b>：3 条样例告警聚合为 1 个事件并触发分析任务；Skills 调用正常；未使用任何设备控制权限。');
        btn.disabled = false; btn.classList.add('is-done'); btn.innerHTML = '<i class="ph-bold ph-check"></i>测试通过';
        btn.closest('.card').querySelector('[data-action="e-adjust"]').disabled = true;
        append(body, gateCard('publish', '发布数字员工 · 电课值班工程师',
          ['岗位、监控范围与 7×24 值守时间无误', '权限边界：禁止设备控制与开关操作', `汇报对象与 ${st.escalate} 分钟升级规则无误`],
          '<button class="btn btn-primary" data-action="e-publish" disabled><i class="ph-bold ph-rocket-launch"></i>确认发布</button>',
          '', '逐项核对后发布 · 发布后同一员工 ID 用于场景 4'));
        st.tested = true;
      });
    }
    function publish(btn, quiet) {
      const st = S();
      if (st.published) return;
      st.published = true; st.beats[0] = true;
      if (btn) finishFoot(btn, '已发布', 'green', '已发布');
      document.querySelectorAll('#thread [data-card="publish"]:not(.is-done), #thread [data-card="config"]:not(.is-done)').forEach((c) => {
        c.classList.add('is-done'); c.querySelectorAll('.card-foot .btn, .gate-item').forEach((b) => (b.disabled = true));
      });
      C.emit('elec-worker-published', { wid: WID, escalate: st.escalate });
      if (quiet) return;
      run(async (id) => {
        C.setClock('08:46');
        const body = aiMsg('Agent Studio 助手');
        await typing(body, 500, id);
        receipt(body, `已发布 <b>电课值班工程师</b>（${WID}）· 08:46 进入 <b>7×24 值守</b>；配置与员工 ID 已同步至 Agent Studio。`);
        append(body, `<div class="inline-acts"><button class="btn btn-ghost" data-action="e-studio"><i class="ph-bold ph-identification-badge"></i>在 Agent Studio 中查看</button></div>`);
        toast('电课值班工程师已发布 · 进入值守', 'ph-rocket-launch');
        // 场景 4：值守中的数字员工被暂降事件触发
        const S0 = C.S;
        setTimeout(() => { if (C.S === S0 && !S0.alert && !S0.alertQueued) pushAlert(); }, 4500);
      });
    }

    // ==========================================================
    // 场景 4 · 电压暂降智能排查
    // ==========================================================
    function pushAlert() {
      const st = S();
      if (st.alert || st.alertQueued) { if (!st.alert) C.openChat(); return; }
      st.alertQueued = true;
      C.setClock('09:42');
      C.emit('elec-sag-triggered', { task: TASK });
      C.push('电课值班工程师 · 09:42', 'EEO 电压暂降告警：3 个 PQ 监测点同时越限，已自动创建分析任务 T-SAG-0942。', () => run((id) => upTo(id, 'alert', true)));
    }
    async function upTo(id, target, proactive) {
      for (const k of STAGES) {
        const st = S();
        if (!st[k === 'publish' ? 'published' : k]) {
          if (k === 'publish') { publish(null, true); receipt(lastBody() || aiMsg('Agent Studio 助手'), `已使用预置配置发布 <b>电课值班工程师</b>（${WID}），进入 7×24 值守。`, 'info'); }
          if (k === 'alert') await renderAlert(id, proactive);
          if (k === 'trace') await renderTrace(id);
          if (k === 'impact') await renderImpact(id);
          if (k === 'report') await renderReport(id);
        }
        if (k === target) break;
      }
    }
    async function renderAlert(id, proactive) {
      const st = S();
      st.alert = true; st.alertQueued = true; st.beats[1] = true;
      C.setClock('09:42');
      const body = aiMsg(proactive ? '电课值班工程师 · 12/09 09:42' : '电课值班工程师', tag(proactive ? '事件触发' : '电压暂降', 'red'));
      await stream(body, `检测到**电压暂降事件**：3 个 PQ 监测点于 09:42:17 同时告警，已匹配触发规则并创建分析任务 **${TASK}**。`, id);
      append(body, `<div class="card red">
        <div class="card-head">
          <div><div class="card-kicker"><i class="ph-fill ph-siren"></i>EEO 告警 · 电压暂降</div><div class="card-title">110kV 进线 A 相电压暂降</div><div class="card-sub">09:42:17 · 3 个监测点告警已聚合为 1 个事件 · 单线图多处爆红</div></div>
          <span class="pill red">分析中</span>
        </div>
        <div class="card-body">
          <div class="kpis">${kpi('red', 'ph-arrow-down', '残余电压', '68<small>% Un</small>', '最深 · PQ-110-IN')}${kpi('orange', 'ph-timer', '持续时间', '120<small>ms</small>', 'A 相')}${kpi('cyan', 'ph-broadcast', '告警监测点', '3<small>个</small>', '5 秒窗口聚合')}</div>
          <div class="block"><div class="block-title"><i class="ph-fill ph-graph"></i>供配电单线图 · 告警监测点</div>${sld('alarm')}</div>
          ${evid(['E01 原始告警', 'E02 时间戳及 SOE'])}
        </div>
        <div class="card-foot">
          <button class="btn btn-primary" data-action="e-start"><i class="ph-bold ph-magnifying-glass"></i>开始智能排查</button>
          <button class="btn btn-ghost" data-action="e-locate"><i class="ph-bold ph-crosshair-simple"></i>在单线图中定位</button>
          <span class="card-note">由电课值班工程师 ${WID} 执行</span>
        </div>
      </div>`);
    }
    async function renderTrace(id) {
      const st = S();
      st.beats[2] = true;
      C.setClock('09:44');
      const body = aiMsg('电课值班工程师', tag('故障溯源', 'cyan'));
      await steps(body, '电能质量与 SOE 分析', [
        ['获取告警、波形与 SOE', 'EEO 告警服务'],
        ['关联多点告警（5 秒窗口）', '告警关联'],
        ['分析暂降特征与扰动方向', '事件波形分析'],
        ['关联事件时刻拓扑与开关状态', '电气故障溯源'],
      ], id);
      await stream(body, '溯源结论：暂降源位于**上游 220kV 变电站（外部电网）**，扰动自上游传入，厂内保护无动作，置信度 92%。', id);
      append(body, `<div class="card cyan">
        <div class="card-head">
          <div><div class="card-kicker"><i class="ph-fill ph-path"></i>故障溯源 · 证据可追溯</div><div class="card-title">暂降源：上游 220kV 变电站</div><div class="card-sub">3/3 监测点方向判断为上游 · 厂内开关状态无变化</div></div>
          <span class="pill green">置信度 92%</span>
        </div>
        <div class="card-body">
          <div class="block"><div class="block-title"><i class="ph-fill ph-wave-sine"></i>电压有效值（% Un）· 3 个告警监测点 · 横轴 ms</div>${rms()}</div>
          <div class="grid-2 stack-narrow">
            <div class="block"><div class="block-title"><i class="ph-fill ph-clock-counter-clockwise"></i>SOE 事件顺序</div>
              <table class="tbl"><tbody>
                <tr><td class="code">09:42:17.312</td><td>PQ-110-IN A 相暂降启动</td></tr>
                <tr><td class="code">09:42:17.318</td><td>PQ-F2-07 暂降启动</td></tr>
                <tr><td class="code">09:42:17.321</td><td>PQ-CUB-02 暂降启动</td></tr>
                <tr><td class="code">09:42:17.432</td><td>电压恢复 · 保护无动作</td></tr>
              </tbody></table></div>
            <div class="block"><div class="block-title"><i class="ph-fill ph-graph"></i>事件时刻拓扑 · 传播路径</div>${sld('trace')}</div>
          </div>
          <div class="gap-note"><i class="ph-fill ph-warning"></i>数据缺口：PQ-F1-03 录波缺失 20 ms，不影响方向判断；外部故障点细节需与供电公司核实，不作推断。</div>
          ${evid(['E01 原始告警', 'E02 SOE', 'E03 波形', 'E04 扰动方向', 'E05 事件时刻拓扑'])}
        </div>
        <div class="card-foot">
          <button class="btn btn-primary" data-action="e-impact"><i class="ph-bold ph-currency-cny"></i>分析影响与经济损失</button>
          <span class="card-note">流程 A 完成 · 进入影响分析</span>
        </div>
      </div>`);
      st.trace = true;
      C.emit('elec-sag-traced');
    }
    async function renderImpact(id) {
      const st = S();
      st.beats[3] = true;
      C.setClock('09:50');
      const body = aiMsg('电课值班工程师', tag('影响评估', 'orange'));
      await steps(body, '设备与经济影响分析', [
        ['识别受影响回路', '设备拓扑服务'],
        ['关联设备、科室与生产系统', 'Industrial Context'],
        ['核查跳闸、停机及恢复记录', '设备与生产数据'],
        ['获取产量与成本参数', '成本数据服务'],
      ], id);
      await stream(body, '实际停机仅限 **Fab2 光刻区 4 台设备**；CUB 2 台冷水机组自动重启，Fab1 仅暴露未停机。综合经济损失约 **¥38.6 万**。', id);
      const loss = [['产能损失', 24.1], ['在制品报废（12 片）', 11.3], ['能耗与重启', 1.8], ['人工', 1.4]];
      append(body, `<div class="card orange">
        <div class="card-head">
          <div><div class="card-kicker"><i class="ph-fill ph-buildings"></i>设备与经济影响</div><div class="card-title">实际影响：Fab2 光刻区停机 46 分钟</div><div class="card-sub">以停机与恢复记录验证，未将下游设备默认视为停机</div></div>
          <span class="pill orange">¥38.6 万</span>
        </div>
        <div class="card-body">
          <div class="block"><div class="block-title"><i class="ph-fill ph-tree-structure"></i>工业语义关系链</div>
            ${flow([['暂降事件', '09:42'], ['PQ 监测点', '3 个告警'], ['110kV 进线 / 10kV 母线', ''], ['Fab2 光刻区', '4 台设备'], ['光刻产线', '停机 46 min'], ['经济影响', '¥38.6 万', 'hl']])}</div>
          <table class="tbl">
            <thead><tr><th>对象</th><th>影响</th><th class="num">停机</th><th class="num">恢复</th></tr></thead>
            <tbody>
              <tr><td class="code">Fab2 光刻区 · 4 台</td><td><span class="pill red">实际停机</span></td><td class="num">46 min</td><td class="num">10:28</td></tr>
              <tr><td class="code">CUB 冷水机组 ×2</td><td><span class="pill orange">自动重启</span></td><td class="num">8 min</td><td class="num">09:50</td></tr>
              <tr><td class="code">Fab1 洁净室</td><td><span class="pill gray">仅暴露</span></td><td class="num">—</td><td class="num">—</td></tr>
            </tbody>
          </table>
          <div class="block"><div class="block-title"><i class="ph-fill ph-currency-cny"></i>经济损失构成（万元）</div>
            <div class="loss">${loss.map(([k, v]) => `<div class="meter"><div class="meter-top"><span>${k}</span><b>${v}</b></div><div class="meter-track"><i style="width:${(v / 24.1) * 100}%"></i></div></div>`).join('')}</div>
            <div class="anote">口径：产能损失 = 停机时长 × 产线产能 × 单片成本；报废按实际 12 片计；不以暂降持续时间推算损失。</div></div>
          ${evid(['E06 停机恢复记录', 'E07 生产记录', 'E08 成本及公式'])}
        </div>
        <div class="card-foot">
          <button class="btn btn-primary" data-action="e-report"><i class="ph-bold ph-files"></i>生成报告与证据链</button>
          <span class="card-note">流程 B 完成</span>
        </div>
      </div>`);
      st.impact = true;
      C.emit('elec-sag-impact');
    }
    async function renderReport(id) {
      const st = S();
      st.beats[4] = true;
      C.setClock('10:05');
      const body = aiMsg('电课值班工程师', tag('报告与证据链', 'purple'));
      await steps(body, '生成报告与证据链', [
        ['汇总原始证据及专业结果', 'Evidence Chain'],
        ['关联证据与结论', 'E01–E08'],
        ['并行生成技术分析报告与经济损失报告', '报告模板'],
      ], id);
      await stream(body, '两份报告已生成，关键结论均可追溯至原始证据。推送属于对外操作，请复核后确认。', id);
      const ev = [
        ['E01', '原始告警', '事件触发', 'ok'], ['E02', '时间戳及 SOE', '事件关联', 'ok'], ['E03', '电压电流波形', '暂降特征', 'part'],
        ['E04', '扰动方向结果', '方向判断', 'ok'], ['E05', '事件时刻拓扑', '故障溯源', 'ok'], ['E06', '设备停机恢复记录', '实际影响', 'ok'],
        ['E07', '生产记录', '产能影响', 'ok'], ['E08', '成本及公式', '损失计算', 'ok'],
      ];
      append(body, `<div class="card purple">
        <div class="card-head">
          <div><div class="card-kicker"><i class="ph-fill ph-link-simple"></i>证据链 · Evidence Chain</div><div class="card-title">8 项证据支撑溯源、影响与损失结论</div><div class="card-sub">每项证据含来源、设备、时间、观察事实与原始页面入口</div></div>
          <span class="pill purple">已归档</span>
        </div>
        <div class="card-body">
          <table class="tbl">
            <thead><tr><th>ID</th><th>证据</th><th>支撑结论</th><th class="num">质量</th></tr></thead>
            <tbody>${ev.map(([i, n, s, q]) => `<tr><td class="code">${i}</td><td>${n}</td><td>${s}</td><td class="num">${q === 'ok' ? '<span class="pill green">完整</span>' : '<span class="pill gold">缺 20 ms</span>'}</td></tr>`).join('')}</tbody>
          </table>
          <div class="grid-2 stack-narrow">
            <div class="block"><div class="block-title"><i class="ph-fill ph-file-text"></i>技术分析报告</div>
              <div class="file-chip"><i class="ph-fill ph-file-pdf"></i>技术分析报告.pdf<small>12 页</small></div>
              <div class="anote">故障原因 · 证据 · 影响范围 · 建议 · 不确定性<br>接收：动力科经理、设备科经理</div>
              <button class="btn btn-ghost" data-action="e-rep" data-out="so1"><i class="ph-bold ph-eye"></i>预览</button></div>
            <div class="block"><div class="block-title"><i class="ph-fill ph-currency-cny"></i>经济损失报告</div>
              <div class="file-chip"><i class="ph-fill ph-file-pdf"></i>经济损失报告.pdf<small>5 页</small></div>
              <div class="anote">损失分项 · 计算口径 · 估算假设<br>接收：厂长</div>
              <button class="btn btn-ghost" data-action="e-rep" data-out="so2"><i class="ph-bold ph-eye"></i>预览</button></div>
          </div>
        </div>
      </div>`);
      append(body, gateCard('push', '复核并推送报告',
        ['溯源结论与波形、SOE、拓扑证据一致', '经济损失口径与成本参数一致', '接收对象：动力科经理、设备科经理、厂长'],
        '<button class="btn btn-primary" data-action="e-push" disabled><i class="ph-bold ph-paper-plane-tilt"></i>确认推送</button><button class="btn btn-ghost" data-action="e-back"><i class="ph-bold ph-arrow-u-up-left"></i>退回补充分析</button>',
        '', '推送属于对外操作 · 需电课经理复核'));
      st.report = true;
      C.emit('elec-sag-reported');
    }
    function pushReports(btn) {
      const st = S();
      if (st.pushed) return;
      st.pushed = true;
      finishFoot(btn, '已推送', 'green', '已推送');
      run(async (id) => {
        C.setClock('10:31');
        const body = aiMsg('电课值班工程师');
        await typing(body, 650, id);
        receipt(body, `已推送：<b>技术分析报告</b> → 动力科经理、设备科经理；<b>经济损失报告</b> → 厂长 · 10:31。任务 ${TASK} 已完成，证据链已归档。`);
        receipt(body, '建议跟进：评估 Fab2 光刻区关键设备加装动态电压恢复器（DVR），并与供电公司核实上游变电站检修计划。', 'info');
        toast('报告已推送 · 暂降分析任务完成', 'ph-paper-plane-tilt');
        C.emit('elec-sag-pushed', { task: TASK });
      });
    }

    // ---------- Free input ----------
    function route(text) {
      const st = S();
      if (/升级|时限/.test(text) && st.drafted) return adjust(text);
      if (/配置|新建|值班工程师|数字员工|发布/.test(text) && !st.drafted) return doConfig();
      if (/损失|经济|影响/.test(text)) return run((id) => upTo(id, 'impact'));
      if (/报告|证据|推送/.test(text)) return run((id) => upTo(id, 'report'));
      if (/溯源|原因|来源|波形|SOE/i.test(text)) return run((id) => upTo(id, 'trace'));
      if (/暂降|告警|排查|事件|进展/.test(text)) return run((id) => upTo(id, st.alert ? (st.trace ? (st.impact ? 'report' : 'impact') : 'trace') : 'alert'));
      return run(async (id) => {
        const body = aiMsg('EEO AI 助手');
        await typing(body, 450, id);
        receipt(body, '当前支持：配置<b>电课值班工程师</b>、查看<b>电压暂降</b>溯源、影响与经济损失、报告与证据链。超出范围的需求请联系 SE 配置。', 'info');
      });
    }
    function adjust(text) {
      const st = S();
      return run(async (id) => {
        const body = aiMsg('Agent Studio 助手');
        await typing(body, 450, id);
        if (st.tested) { receipt(body, '配置已通过测试。如需调整，请在 Agent Studio 中编辑后重新测试再发布。', 'info'); return; }
        const n = +(text.match(/(\d+)\s*分钟/) || [])[1];
        if (!n) { receipt(body, '请告诉我新的升级时限，例如“升级时限改为 15 分钟”。', 'info'); return; }
        st.escalate = n;
        document.querySelectorAll('#thread [data-v="esc"]').forEach((el) => { el.textContent = `${n} 分钟`; el.closest('.cfg-row')?.classList.add('flash'); });
        receipt(body, `已将升级规则调整为：<b>${n} 分钟</b>内无法定位来源 → 升级厂务经理。`);
      });
    }

    // ---------- Chips (the next step is always offered here) ----------
    function chips() {
      const st = S(), c = [];
      if (!st.drafted) c.push(['配置电课值班工程师', 'ph-user-gear', 'e-config']);
      else if (!st.published) c.push([st.tested ? '核对并发布' : '模拟测试配置', 'ph-flask', st.tested ? 'e-scroll' : 'e-testChip']);
      if (st.published && !st.alert) c.push(['模拟电压暂降事件', 'ph-siren', 'e-sag']);
      if (st.alert && !st.trace) c.push(['开始智能排查', 'ph-magnifying-glass', 'e-start']);
      if (st.trace && !st.impact) c.push(['分析影响与经济损失', 'ph-currency-cny', 'e-impact']);
      if (st.impact && !st.report) c.push(['生成报告与证据链', 'ph-files', 'e-report']);
      if (st.report && !st.pushed) c.push(['复核并推送报告', 'ph-paper-plane-tilt', 'e-scroll']);
      if (st.pushed) c.push(['预览技术分析报告', 'ph-file-text', 'e-repTech']);
      if (st.published) c.push(['查看电课值班工程师', 'ph-identification-badge', 'e-studio']);
      return c;
    }
    function scrollToCard(key) {
      C.openChat();
      const card = [...document.querySelectorAll(`#thread [data-card="${key}"]`)].pop();
      if (card) C.scrollTo(card);
    }
    // A pending human node goes stale when the persona/scenario is switched mid-run; re-issue it
    function regate(key) {
      const card = [...document.querySelectorAll(`#thread [data-card="${key}"]`)].pop();
      if (card && !card.classList.contains('is-stale')) { scrollToCard(key); return; }
      const st = S();
      run(async (id) => {
        const body = aiMsg(key === 'push' ? '电课值班工程师' : 'Agent Studio 助手');
        await typing(body, 400, id);
        append(body, key === 'push'
          ? gateCard('push', '复核并推送报告', ['溯源结论与波形、SOE、拓扑证据一致', '经济损失口径与成本参数一致', '接收对象：动力科经理、设备科经理、厂长'],
            '<button class="btn btn-primary" data-action="e-push" disabled><i class="ph-bold ph-paper-plane-tilt"></i>确认推送</button><button class="btn btn-ghost" data-action="e-back"><i class="ph-bold ph-arrow-u-up-left"></i>退回补充分析</button>', '', '推送属于对外操作 · 需电课经理复核')
          : gateCard('publish', '发布数字员工 · 电课值班工程师', ['岗位、监控范围与 7×24 值守时间无误', '权限边界：禁止设备控制与开关操作', `汇报对象与 ${st.escalate} 分钟升级规则无误`],
            '<button class="btn btn-primary" data-action="e-publish" disabled><i class="ph-bold ph-rocket-launch"></i>确认发布</button>', '', '逐项核对后发布 · 发布后同一员工 ID 用于场景 4'));
      });
    }
    function toggleGate(b) {
      const card = b.closest('.card');
      b.classList.toggle('on');
      b.querySelector('i').className = b.classList.contains('on') ? 'ph-fill ph-check-square' : 'ph-bold ph-square';
      const all = [...card.querySelectorAll('.gate-item')].every((x) => x.classList.contains('on'));
      const primary = card.querySelector('.card-foot .btn-primary');
      if (primary) primary.disabled = !all;
    }

    return {
      agentLine: '电课数字员工在线',
      placeholder: '描述要配置的值守职责，或查询电压暂降排查进展…',
      fresh, greet, chips, route,
      // First visit: a light nudge (peek + badge) that opens into the greeting
      boot: (ms) => setTimeout(() => {
        const st = C.S;
        if (window.EEOChat?.scenario() === 'semi-elec' && !st.drafted && !st.pendingPush && !document.querySelector('#thread .msg')) {
          C.push('Agent Studio 助手 · 08:40', '电课 7×24 值守尚未配置数字员工，可用一句话创建「电课值班工程师」。', greet);
        }
      }, ms),
      actions: {
        'e-config': () => { if (S().drafted) scrollToCard('config'); else C.ask(PROMPTS.config); },
        'e-test': (b) => doTest(b),
        'e-testChip': () => { const b = document.querySelector('#thread [data-card="config"] [data-action="e-test"]'); if (b) doTest(b); },
        'e-adjust': () => C.ask('升级时限改为 15 分钟'),
        'e-gate': (b) => toggleGate(b),
        'e-publish': (b) => publish(b),
        'e-sag': () => { const st = S(); if (!st.published) publish(null, true); if (st.alert) run((id) => upTo(id, st.trace ? 'impact' : 'trace')); else pushAlert(); },
        'e-start': () => run((id) => upTo(id, 'trace')),
        'e-impact': () => run((id) => upTo(id, 'impact')),
        'e-report': () => run((id) => upTo(id, 'report')),
        'e-push': (b) => pushReports(b),
        'e-back': () => run(async (id) => {
          const body = aiMsg('电课值班工程师');
          await typing(body, 500, id);
          receipt(body, '已记录退回意见：将补充 PQ-F1-03 的完整录波后重新复核，报告暂不推送。', 'warn');
        }),
        'e-scroll': () => regate(S().report ? 'push' : 'publish'),
        'e-locate': () => toast('已在 EEO 单线图中定位并高亮 3 个告警监测点', 'ph-crosshair-simple'),
        'e-rep': (b) => window.AgentStudio?.openOutput?.(b.dataset.out),
        'e-repTech': () => window.AgentStudio?.openOutput?.('so1'),
        'e-studio': () => { window.EEOChat?.close(); window.AgentStudio?.openWorker(S().published ? 'sw7' : 'sw1', 'semi'); },
      },
    };
  };
})();
