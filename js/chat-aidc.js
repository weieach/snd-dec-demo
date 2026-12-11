/* ==========================================================
   AI 助手 · AIDC 数据中心场景（顶栏切到「AIDC 数据中心」时生效）
   内容来源：ref/floating chat panel/flow 2 data center (AIDC)/
     · AIDC_新建&扩建&故障排查场景_详细对话内容.html（逐阶段执行记录）
     · AIDC_AI_Native_交互Wireframe_技术对接版_V2.0.html（各阶段数字员工 / 人工节点）
     · 故事线_数据中心.docx（场景 04 UPS 电池老化 + 场景 03 现场核查收尾）
   Scenarios:
     0 FDE · 新建 10 MW 园区驾驶舱      （2 个人工选择节点）
     1 管理者 · R304 扩容 + ETAP 仿真    （展示范围选择 → 启动仿真）
     2 运维 · INC-001 液冷异常主动诊断   （主动推送 → 3D 定位确认 → 派发核查 → 报告）
     3 工程师 · UPS 电池老化预警         （主动推送 → 诊断 → 工单草案确认）
   Registers on window.EEOChatScenarios; js/chat.js supplies the shared
   thread primitives (core). 界面与数据为演示示意，未连接真实 EEO / ETAP / BMS。
   ========================================================== */
(() => {
  'use strict';
  window.EEOChatScenarios = window.EEOChatScenarios || {};
  window.EEOChatScenarios.aidc = (C) => {
    const { esc, sleep, guard, aiMsg, append, typing, stream, steps, receipt, run, kpi, toast } = C;
    const ASSET = 'assets/aidc/';
    const md = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    const emit = (w, log, tone = 'cyan', output) => C.emit('aidc', { scn: 'aidc', w, log, tone, output });

    const PROMPTS = {
      build: '基于附件工程资料，创建 10 MW 数据中心园区驾驶舱：B01 计算大楼、B02 电源中心、B03 运维楼；B01 一层配电室，二、三层 AC 服务器机房。暗色科技风、半透明卡片，中央 3D 园区，四周展示容量、PUE、热环境与冷却指标。',
      expand: '为 B01 计算大楼三层 R304 机房规划扩容：新增 2 排 × 8 台 42U 机柜，单柜 15 kW，A/B 双路供电，冷热通道布局。现有机柜灰色、新增绿色，给出 3D 预览并评估供配电能否承载。',
      field: '现场已确认 FLT-L2-01 有杂质，清理后流量在恢复，帮我整理分析报告提交班长。',
      upsWhy: 'UPS 现在运行正常，为什么判断电池有老化风险？不处理会有什么影响？',
    };

    const fresh = () => ({
      open: false, wide: false, busy: false, clock: '08:00', pendingPush: null,
      beats: [false, false, false, false],
      style: '', theme: '',
      expandReady: false, etapDone: false,
      alertShown: false, diag: false, dispatched: false, fieldDone: false, submitted: false,
      upsPushed: false, upsDiag: false, woOpen: false, woSubmitted: false,
    });

    // ==========================================================
    // Primitives (AIDC-specific, built on chat.js core)
    // ==========================================================
    // A stage = one block of the ref's 执行记录, run by a named 数字员工.
    // Lines: '……' suffix = in progress, '✓ ' prefix = result, else note.
    // Same avatar set as Agent Studio's 数字员工 page; stage-only roles get the same style
    const EXTRA_AV = { 电气分析师: ['lightning', 'gold'], 空间规划师: ['ruler', 'green'], 资料解析师: ['files', 'purple'], 驾驶舱配置师: ['gauge', 'orange'] };
    function agentAv(name) {
      const w = window.AgentStudio?.worker?.(name);
      const [icon, color] = w ? [w.icon, w.color] : (EXTRA_AV[name] || ['robot', 'cyan']);
      return `<span class="stg-av" style="--c:var(--${color})" title="${name}" aria-label="${name}"><i class="ph-fill ph-${icon}"></i></span>`;
    }
    // A result view inside the same group: an accordion row that starts open
    function stageView(body, agent, title, inner) {
      let group = body.lastElementChild;
      if (!group?.classList.contains('stage-group')) group = append(body, '<div class="stage-group"></div>');
      const row = group.appendChild(C.html(`<details class="stage is-view" open>
        <summary>${agentAv(agent)}<span class="stg-title"><span class="stg-who">${agent}：</span>${title}</span><i class="ph-bold ph-caret-down stg-caret"></i></summary>
        <div class="stg-body stg-view">${inner}</div>
      </details>`));
      C.scrollTo(row);
      return row;
    }
    async function stage(body, no, title, agent, lines, id) {
      body.querySelectorAll('details.stage.is-done').forEach((d) => (d.open = false));
      // Back-to-back stages share one 执行记录 card; each stage is a sub-row in it
      let group = body.lastElementChild;
      if (!group?.classList.contains('stage-group')) group = append(body, '<div class="stage-group"></div>');
      group.classList.add('is-running');
      const card = group.appendChild(C.html(`<details class="stage is-running" open>
        <summary><span class="stg-no">${no}</span>${agentAv(agent)}<span class="stg-title"><span class="stg-who">${agent}：</span>${title}</span><span class="stg-state"><i class="ph ph-circle-notch"></i><span>执行中</span></span><i class="ph-bold ph-caret-down stg-caret"></i></summary>
        <div class="stg-body"></div>
      </details>`));
      C.scrollTo(card);
      const box = card.querySelector('.stg-body');
      const t0 = performance.now();
      let prev = null;
      for (const raw of lines) {
        prev?.classList.remove('is-live');
        const ok = raw.startsWith('✓'), proc = /……$/.test(raw);
        const text = ok ? raw.replace(/^✓\s*/, '') : raw;
        const skill = !ok && !proc && /Skill/.test(text); // a Skill call gets a document icon
        const row = C.html(`<div class="stg-line ${ok ? 'ok' : proc ? 'proc is-live' : skill ? 'skill' : ''}"><i class="${ok ? 'ph-bold ph-check' : proc ? 'ph ph-circle-notch' : skill ? 'ph ph-file-text' : 'ph-fill ph-dot-outline'}"></i><span>${md(text)}</span></div>`);
        // A result takes the place of the in-progress line it answers, instead of stacking under it
        if (ok && prev?.classList.contains('proc')) { row.classList.add('is-swap'); prev.replaceWith(row); }
        else box.appendChild(row);
        C.scrollTo(row);
        prev = row;
        await sleep(Math.min(950, 260 + text.length * 10)); guard(id);
      }
      prev?.classList.remove('is-live');
      card.classList.replace('is-running', 'is-done');
      card.open = false; // fold once finished; the row stays expandable
      group.classList.remove('is-running');
      card.querySelector('.stg-state').innerHTML = '';
      return card;
    }
    // Resolve when `btn` is clicked (human node); stale after reset / switch
    function waitClick(card, btn, id) {
      return new Promise((resolve) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (id !== C.runId || card.classList.contains('is-done')) return;
          card.classList.add('is-done');
          resolve();
        });
      });
    }
    // Human choice card (radio options) — resolves with the chosen index
    async function choose(body, { title, opts, button, note = '' }, id) {
      const name = 'ch' + Math.random().toString(36).slice(2, 7);
      const card = append(body, `<div class="card gold choice-card" data-await>
        <div class="card-head">
          <div><div class="card-title">${title}</div></div>
          <span class="pill gold">待确认</span>
        </div>
        <div class="card-body"><div class="choice-list">
          ${opts.map((o, i) => `<label class="choice ${i === 0 ? 'is-on' : ''}"><input type="radio" name="${name}" value="${i}" ${i === 0 ? 'checked' : ''}>
            ${o.swatch ? `<span class="choice-sw" style="background:${o.swatch}"></span>` : ''}
            <span class="choice-copy"><b>${o.name}</b><small>${o.desc}</small></span><i class="ph-fill ph-check-circle choice-tick"></i></label>`).join('')}
        </div></div>
        <div class="card-foot"><button class="btn btn-primary"><i class="ph-bold ph-check"></i>${button}</button>${note ? `<span class="card-note">${note}</span>` : ''}</div>
      </div>`);
      card.addEventListener('change', () => card.querySelectorAll('.choice').forEach((l) => l.classList.toggle('is-on', l.querySelector('input').checked)));
      const btn = card.querySelector('.card-foot .btn');
      await waitClick(card, btn, id);
      const i = +card.querySelector('input:checked').value;
      // Once chosen, the card collapses to a short confirmation: a line of text, then the picked option
      const o = opts[i];
      card.replaceWith(
        C.html('<div class="ai-text">您选择了：</div>'),
        C.html(`<div class="choice-pick"><i class="ph-fill ph-check-circle"></i>${o.swatch ? `<span class="choice-sw" style="background:${o.swatch}"></span>` : ''}<span class="choice-copy"><b>${o.name}</b><small>${o.desc}</small></span></div>`),
      );
      return i;
    }
    const flow = (nodes, cls = '') => `<div class="aflow ${cls}">${nodes.map((n, i) => `${i ? '<i class="ph-bold ph-caret-right aflow-arrow"></i>' : ''}<div class="aflow-node ${n[2] || ''}"><b>${n[0]}</b>${n[1] ? `<small>${n[1]}</small>` : ''}</div>`).join('')}</div>`;
    const cells = (list) => `<div class="acells">${list.map(([k, v, tone]) => `<div class="acell"><small>${k}</small><b class="${tone || ''}">${v}</b></div>`).join('')}</div>`;
    const talk = (lines) => `<div class="talk">${lines.map((t, i) => `<div><span class="n">${i + 1}</span>${t}</div>`).join('')}</div>`;
    const disableFoot = (btn, doneLabel) => {
      const card = btn.closest('.card');
      card.querySelectorAll('.card-foot .btn').forEach((b) => (b.disabled = true));
      btn.disabled = false; btn.classList.add('is-done'); btn.innerHTML = `<i class="ph-bold ph-check"></i>${doneLabel}`;
      return card;
    };
    const setPill = (card, cls, text) => { const p = card.querySelector('.card-head .pill'); if (p) { p.className = `pill ${cls}`; p.textContent = text; } };

    // ==========================================================
    // Greeting + starters
    // ==========================================================
    function greet() {
      const body = aiMsg('EEO AI 助手 · 数据中心');
      append(body, `<div class="ai-text">你好，我是数据中心 EEO AI 助手，背后由 <b>6 位数字员工</b>协同：可以基于工程资料新建数字化场景、为机房规划扩容并联动 ETAP 仿真，也会主动发现异常、提前识别设备健康风险。</div>`);
      append(body, `<div class="starters">
        ${starter('a-build', 'ph-cube-focus', 'purple', '新建数字化场景', '从工程资料生成园区驾驶舱')}
        ${starter('a-expand', 'ph-arrows-out', 'cyan', '机房扩容评估', '规划新增机柜并仿真供电')}
        ${starter('a-incident', 'ph-siren', 'red', '液冷异常诊断', '定位流量下降与温升原因')}
        ${starter('a-ups', 'ph-battery-warning', 'gold', 'UPS 电池预警', '提前识别电池老化风险')}
      </div>`);
    }
    const starter = (act, icon, tone, title, sub) => `<button class="starter t-${tone}" data-action="${act}"><i class="ph-fill ${icon}"></i><span><b>${title}</b><small>${sub}</small></span></button>`;

    function chips() {
      const S = C.S, c = [];
      if (S.alertShown && !S.diag) c.push(['查看 AI 诊断过程', 'ph-magnifying-glass', 'a-diag']);
      else if (S.diag && !S.dispatched) c.push(['派发现场核查', 'ph-wrench', 'a-dispatch']);
      else if (S.dispatched && !S.fieldDone) c.push(['回填现场核查结果', 'ph-clipboard-text', 'a-field']);
      if (S.expandReady && !S.etapDone) c.push(['启动 ETAP 仿真', 'ph-lightning', 'a-etap']);
      if (S.upsPushed && !S.upsDiag) c.push(['为什么判断电池有老化风险？', 'ph-question', 'a-upsWhy']);
      else if (S.upsDiag && !S.woSubmitted) c.push(['生成维护工单草案', 'ph-clipboard-text', 'a-wo']);
      if (!S.beats[0]) c.push(['新建 10 MW 园区驾驶舱', 'ph-cube-focus', 'a-build']);
      if (!S.beats[1]) c.push(['R304 机房扩容评估', 'ph-arrows-out', 'a-expand']);
      if (!S.alertShown) c.push(['查看 INC-001 液冷异常', 'ph-siren', 'a-incident']);
      if (!S.upsPushed) c.push(['UPS 电池健康风险', 'ph-battery-warning', 'a-ups']);
      return c.slice(0, 5);
    }

    function route(text) {
      const S = C.S;
      if (/UPS|电池|蓄电池|老化/.test(text)) return /工单/.test(text) ? woDraft() : upsDiagnose();
      if (/ETAP|仿真/.test(text) && S.expandReady) return etap();
      if (/扩容|扩建|R304|新增.*机柜|承接|订单/.test(text)) return expandFlow();
      if (/班长|分析报告|现场.*(确认|核查|结果)|清理/.test(text)) return fieldReport();
      if (/液冷|INC|异常|过滤器|R201|热点|POD/.test(text)) return S.alertShown ? (S.diag ? fallback('INC-001 的诊断过程已在上方展示，可继续派发现场核查。') : diagnose()) : run((id) => renderIncident(id, false));
      if (/工单/.test(text) && S.upsDiag) return woDraft();
      if (/驾驶舱|新建|场景|工程资料|图纸|园区|3D/.test(text)) return buildFlow();
      return fallback();
    }
    function fallback(msg) {
      run(async (id) => {
        const body = aiMsg('EEO AI 助手');
        await typing(body, 450, id);
        await stream(body, msg || '这个问题暂不在我的授权范围内。你可以试试：新建数据中心驾驶舱、评估 R304 机房扩容、查看 INC-001 液冷异常，或询问 UPS 电池健康风险。', id);
      });
    }

    // ==========================================================
    // 01 · FDE：基于工程资料新建 10 MW 园区驾驶舱
    // ==========================================================
    function buildFlow() {
      run(async (id) => {
        const S = C.S;
        C.setClock('14:00');
        S.beats[0] = true;
        const u = C.lastUser();
        if (u && !u.querySelector('.attach-row')) {
          u.classList.add('has-attach');
          u.insertAdjacentHTML('beforeend', `<div class="attach-row">
            <button class="attach" data-action="a-zoom" data-src="${ASSET}campus-overview.jpg" data-title="园区概览图"><img src="${ASSET}campus-overview.jpg" alt="园区概览图"><span>园区概览图.jpg</span></button>
            <button class="attach" data-action="a-zoom" data-src="${ASSET}single-line-diagram.png" data-title="电气单线图 MV & IT.dwg"><img src="${ASSET}single-line-diagram.png" alt="电气单线图"><span>单线图 MV & IT.dwg</span></button>
            <span class="attach file"><i class="ph-fill ph-microsoft-excel-logo"></i><span>设备清单.xlsx</span></span>
          </div>`);
        }
        const body = aiMsg('EEO AI 助手', { text: '新建场景 · 驾驶舱', cls: 'purple' });
        await typing(body, 550, id);
        await stream(body, '收到。已识别 **10 MW 园区 · 3 栋建筑**的驾驶舱需求，并读取 3 份工程资料。将由 4 位数字员工分阶段执行，关键节点请你确认：', id);
        await stage(body, '01', '需求识别与工程资料读取', '资料解析师', [
          '分析园区需求并提取关键基础设施信息……',
          '✓ 10 MW 规划 IT 容量 · B01 计算大楼 · 配电室 · AC 服务器机房',
          '阅读园区概览图片……',
          '✓ 检测到三栋主要建筑，以及内部道路、景观区域、室外设备区及辅助设施',
          '解析 DWG 电气单线图「MV & IT.dwg」……',
          '✓ 已识别图层、文本标注、电气模块以及连接关系',
        ], id);
        await stage(body, '02', '工程图纸解析与设备识别', '电气分析师', [
          '识别关键电力分配设备……',
          '✓ 已识别 MV 配电、LV 配电、UPS、备用电源及 IT 负载相关设备',
          '✓ 检测到一台 **1800 kW 发电机**相关模块',
          '分析上下游关系、功率流向及主要电气连接……',
        ], id);
        await stage(body, '03', '电气拓扑与关联校验', '电气分析师', [
          '重构供配电拓扑……',
          '✓ 主供电路径已建立',
          '分析供电可靠性……',
          '✓ 检测到 UPS 与备用电源配置，符合关键 IT 负载的高可靠架构',
          '将空间模型与电气模型进行关联……',
          '✓ 数据完整性检查通过：可支持供电路径追踪、设备定位、容量与故障影响分析',
        ], id);
        append(body, `<div class="block">
          <div class="block-title"><i class="ph-fill ph-flow-arrow"></i>主供配电路径</div>
          ${flow([['中压电源', 'MV'], ['中压配电', 'MV'], ['变压器 / 低压配电', 'LV'], ['不间断电源', 'UPS'], ['IT 负载', 'IT Load', 'hl']])}
          <div class="anote">简化示意，具体连接以电气单线图为准</div>
        </div>`);
        append(body, `<div class="block">
          <div class="block-title"><i class="ph-fill ph-tree-structure"></i>模型层级</div>
          ${flow([['园区'], ['建筑', 'B01 / B02 / B03'], ['楼层'], ['房间'], ['设备']], 'thin')}
        </div>`);
        await stream(body, '工程数据分析已完成。下一步构建 3D 数字模型，请先选择**展示风格**：', id);
        const st = await choose(body, {
          title: '请选择 3D 场景展示风格', button: '创建 3D',
          opts: [
            { name: '数据可视化场景', desc: '精细化 3D 模型，结合实时运行数据、设备状态及系统关系' },
            { name: '模型简化场景', desc: '简化建筑与设备模型，突出空间布局，提升加载与交互效率' },
          ],
        }, id);
        S.style = ['数据可视化场景', '模型简化场景'][st];
        toast('主页面：开始分阶段加载预置 3D 模型', 'ph-cube');
        await stage(body, '04', '空间建模与设备映射', '场景构建师', [
          '提取园区空间结构……',
          '✓ 已建立「园区 → 建筑 → 楼层 → 房间 → 设备」空间层级，支持逐级下钻',
          '生成建筑几何形状和空间布局……',
          '✓ 位置、相对尺度、朝向与空间关系已确立',
          '绘制配电设备并建立设备级关系……',
          '✓ 电气拓扑已关联物理位置，可从配电系统追踪至下游 IT 负载',
        ], id);
        await stage(body, '05', '设备状态与 3D 交互', '场景构建师', [
          '配置设备可视化状态……',
          '✓ 正常设备默认运行态；容量、告警、扩展及仿真结果动态高亮',
          '优化 3D 交互层级……',
          '✓ 园区概览 · 建筑楼层下钻 · 房间视图 · 机柜与设备视图',
          '✓ 3D 模型生成完成，空间模型与电气拓扑已同步',
        ], id);
        receipt(body, `3D 数字模型已生成（<b>${S.style}</b>）· 主页面已展示园区模型，卡片区域待生成`);
        await stream(body, '接下来生成驾驶舱卡片，请选择**主题风格**：', id);
        const th = await choose(body, {
          title: '请选择驾驶舱主题风格', button: '创建卡片',
          opts: [
            { name: '绿色节能主题', desc: '突出能源效率、PUE、能耗及可持续发展指标', swatch: '#3dcd58' },
            { name: '蓝色智慧运维主题', desc: '突出基础设施运行状态、容量管理、设备健康及告警', swatch: '#4f8cff' },
          ],
        }, id);
        S.theme = ['绿色节能主题', '蓝色智慧运维主题'][th];
        await stage(body, '06', '驾驶舱指标分析与 KPI 配置', '驾驶舱配置师', [
          '识别关键运营维度……',
          '✓ 容量、IT 负载、能效、设备状态及系统健康度',
          '将电气数据与园区资产进行关联……',
          '✓ 配电数据已关联至对应建筑、房间及关键 IT 负载',
          '生成关键运营指标……',
          '✓ IT 负载 · 可用容量 · PUE · 能源消耗 · 系统健康 · 活动告警',
          '✓ 布局、卡片层级与实时预览校验通过',
        ], id);
        await stage(body, '07', '驾驶舱组件生成', '驾驶舱配置师', [
          '✓ 01 概述 · 园区健康、IT 容量及整体状况',
          '✓ 02 热环境 · 园区及房间级热条件',
          '✓ 03 PUE 视图 · 能效与 PUE 趋势',
          '✓ 04 液冷状态 · 冷却系统运行条件',
          '✓ 05 IT 负载视图 · IT 负载与容量利用率',
          '✓ 06 交流电源分配 · 配电与供电状态',
          '✓ 07 风险与运营事件 · 活动告警与运营风险',
        ], id);
        C.setClock('14:28');
        await stream(body, '数据中心园区驾驶舱预览已生成：**中央 3D 园区**，左侧容量与热环境，右侧 PUE 与机柜状态，底部负载、效率与告警。从工程资料到可交互驾驶舱，用时约 **28 分钟**。', id);
        const accent = th ? '#4f8cff' : '#3dcd58';
        append(body, `<div class="card purple">
          <div class="card-head">
            <div>
              <div class="card-kicker"><i class="ph-fill ph-monitor"></i>驾驶舱成果 · 交互预览</div>
              <div class="card-title">10 MW 数据中心园区驾驶舱</div>
            </div>
          </div>
          <div class="card-body">
            <div class="kpis">
              ${kpi('purple', 'ph-lightning', '规划 IT 容量', '10<small>MW</small>', '园区布局围绕此展开')}
              ${kpi('cyan', 'ph-buildings', '建筑', '3<small>栋</small>', '计算 · 电源 · 运维')}
              ${kpi('green', 'ph-squares-four', '驾驶舱组件', '7<small>类</small>', '+ 3D 园区可视化')}
            </div>
            <div class="cockpit" style="--ck:${accent}">
              <div class="ck-head"><b>数据中心园区驾驶舱</b><span>IT 负载 · 可用容量 · PUE · 告警</span></div>
              <div class="ck-l"><span>容量 / IT 负载</span><i style="width:72%"></i></div>
              <div class="ck-c">${campusSVG(accent)}</div>
              <div class="ck-r"><span>PUE 趋势</span><svg viewBox="0 0 60 18" preserveAspectRatio="none"><polyline points="0,12 10,10 20,11 30,8 40,9 50,6 60,7" fill="none" stroke="${accent}" stroke-width="1.6"/></svg></div>
              <div class="ck-l2"><span>热环境</span><div class="ck-heat"><i></i><i></i><i class="w"></i><i></i><i class="h"></i><i></i></div></div>
              <div class="ck-r2"><span>机柜状态</span><i style="width:58%"></i></div>
              <div class="ck-b"><span>IT 负载</span><span>AC/DC 效率</span><span>风险与告警</span></div>
            </div>
          </div>
          <div class="card-foot">
            <button class="btn btn-primary" data-action="a-openCockpit"><i class="ph-bold ph-cube"></i>在 EEO 中打开驾驶舱</button>
            <button class="btn btn-ghost" data-action="a-saveTask"><i class="ph-bold ph-floppy-disk"></i>保存为场景构建任务</button>
            
          </div>
        </div>`);
        emit('aw1', '已基于工程资料生成 10 MW 园区 3D 场景与驾驶舱（7 类组件）', 'green', {
          name: '10 MW 数据中心园区驾驶舱 · 构建记录', kind: '报告', recipients: ['FDE 交付工程师'],
          summary: `基于园区概览图、电气单线图与设备清单，完成 3 栋建筑的 3D 场景构建（${S.style}）及 ${S.theme}驾驶舱生成，用时约 28 分钟。`,
          metrics: [['规划 IT 容量', '10 MW'], ['建筑', '3 栋'], ['驾驶舱组件', '7 类'], ['用时', '约 28 min']],
          findings: ['主供电路径：MV → MV 配电 → 变压器/LV → UPS → IT 负载，含 1800 kW 发电机。', '模型层级：园区 → 建筑 → 楼层 → 房间 → 设备，支持逐级下钻。', '3D 风格与驾驶舱主题均经 FDE 人工确认。'],
          sources: ['工程资料库', '3D 场景与页面联动'],
        });
      });
    }
    function campusSVG(accent) {
      const b = (x, y, w, d, h, label, hl) => {
        const top = `${x},${y} ${x + w},${y - w * 0.3} ${x + w + d},${y - w * 0.3 + d * 0.45} ${x + d},${y + d * 0.45}`;
        return `<polygon points="${x},${y} ${x + d},${y + d * 0.45} ${x + d},${y + d * 0.45 + h} ${x},${y + h}" style="fill:var(--surface-3)"/>
          <polygon points="${x + d},${y + d * 0.45} ${x + w + d},${y - w * 0.3 + d * 0.45} ${x + w + d},${y - w * 0.3 + d * 0.45 + h} ${x + d},${y + d * 0.45 + h}" fill="${hl ? accent : 'var(--chart-base)'}" fill-opacity="${hl ? 0.55 : 0.8}"/>
          <polygon points="${top}" fill="${hl ? accent : 'var(--text-dim)'}" fill-opacity="${hl ? 0.85 : 0.6}"/>
          <text x="${x + d + w / 2}" y="${y + d * 0.45 + h + 11 - w * 0.15}" text-anchor="middle" font-size="7" font-weight="800" style="fill:var(--text-secondary)">${label}</text>`;
      };
      return `<svg viewBox="0 0 150 82" role="img" aria-label="园区 3D 概览示意">
        <ellipse cx="75" cy="60" rx="70" ry="16" style="fill:var(--surface-2)"/>
        ${b(14, 34, 26, 16, 18, 'B01 计算', true)}${b(62, 30, 22, 14, 14, 'B02 电源')}${b(104, 34, 18, 12, 11, 'B03 运维')}
      </svg>`;
    }

    // ==========================================================
    // 02 · 管理者：R304 机房扩容方案 + ETAP 仿真
    // ==========================================================
    function expandFlow() {
      run(async (id) => {
        const S = C.S;
        C.setClock('16:00');
        S.beats[1] = true;
        const body = aiMsg('EEO AI 助手', { text: '扩容评估', cls: 'cyan' });
        await typing(body, 500, id);
        await stage(body, '01', '扩容需求解析', '扩容规划专家', [
          '解析机房扩容需求……',
          '✓ 扩容目标：计算大楼三层 R304 AC 服务器机房',
          '提取机柜规格、设计功率及供电要求……',
          '✓ 新增 IT 设计负荷：16 × 15 kW = **240 kW**',
          '✓ 已定位 R304，读取机房边界、现有机柜区域及可用扩容区域',
        ], id);
        toast('主页面：3D 镜头已定位至 B01 · 3F · R304', 'ph-cube');
        await stage(body, '02', '机房空间与机柜布局分析', '空间规划师', [
          '分析现有机柜分布及机房空间布局……',
          '✓ 已识别现有机柜位置、机房边界及冷热通道布局',
          '规划新增机柜布局……',
          '✓ 新增 16 台机柜，2 排 × 8 台，位置与朝向沿用现有布局',
          '✓ 显示规则：现有机柜灰色，新增机柜绿色',
        ], id);
        stageView(body, '空间规划师', 'R304 扩容布局 · 平面示意', `
          <div class="room-wrap">
            <div class="chart-legend"><span><i style="background:var(--chart-base)"></i>现有</span><span><i style="background:var(--green)"></i>新增</span></div>
            ${roomSVG()}
          </div>
          <div class="anote">空间条件支持新增两排机柜，实际安装空间仍需工程复核</div>`);
        const v = await choose(body, {
          title: '请选择扩容方案的 3D 展示范围', button: '确认展示视图',
          opts: [
            { name: '机房详细视图', desc: '聚焦 R304，展示新增机柜位置、排列方式及冷热通道布局' },
            { name: '楼层总览视图', desc: '展示计算大楼三层整体布局及 R304 的扩容位置' },
          ],
        }, id);
        await stage(body, '03', '调用机房扩容 Skill · 生成 3D 方案', '空间规划师', [
          '调用 Skill：capacity-expansion / SKILL.md',
          '执行机房扩容工作流……',
          '✓ 新增机柜布局已应用于 R304',
          '应用机柜差异化显示规则……',
          '✓ 3D 扩容方案预览已生成：新增 16 台绿色高亮，现有机柜灰色',
        ], id);
        receipt(body, `3D 扩容预览已生成（<b>${['机房详细视图', '楼层总览视图'][v]}</b>）· 主页面展示新增 16 台机柜`);
        S.expandReady = true;
        await stream(body, '扩容方案已生成。新增 **240 kW** 负荷接入前，建议先验证供配电系统的承载能力：', id);
        append(body, `<div class="card cyan" data-card="etap">
          <div class="card-head">
            <div>
              <div class="card-kicker"><i class="ph-fill ph-circuitry"></i>下一步 · 电气仿真</div>
              <div class="card-title">ETAP 供配电系统仿真</div>
              <div class="card-sub">对新增 240 kW IT 设计负荷开展潮流、短路与保护选择性分析</div>
            </div>
            <span class="pill cyan">待启动</span>
          </div>
          <div class="card-foot">
            <button class="btn btn-primary" data-action="a-etap"><i class="ph-bold ph-lightning"></i>启动 ETAP 仿真</button>
          </div>
        </div>`);
        emit('aw6', '已生成 R304 扩容方案：新增 16 台机柜 / 240 kW，待 ETAP 仿真验证', 'cyan');
      });
    }
    function roomSVG() {
      const W = 320, H = 150, rw = 22, rh = 13, x0 = 58;
      let s = `<svg class="room-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="R304 机房扩容平面示意：现有 4 排灰色，新增 2 排绿色">
        <text x="12" y="18" font-size="8" font-weight="800" style="fill:var(--text-dim)">R304 · AC 服务器机房</text>`;
      const rows = [[26, false], [52, false], [78, false], [104, false]];
      // existing: 4 rows × 10 on the left/top area; new: 2 rows × 8 on the right
      rows.forEach(([y], r) => {
        for (let i = 0; i < 6; i++) s += `<rect x="${x0 - 46 + i * (rw + 2)}" y="${y}" width="${rw}" height="${rh}" rx="2" style="fill:var(--chart-base)"/>`;
        s += `<text x="${x0 - 46 - 2}" y="${y + 9}" text-anchor="end" font-size="6" style="fill:var(--text-dim)">${String.fromCharCode(65 + r)}</text>`;
      });
      const nx = 170;
      [[40, 'E'], [80, 'F']].forEach(([y, l]) => {
        for (let i = 0; i < 8; i++) s += `<rect class="new-rack" x="${nx + i * (16 + 1.5)}" y="${y}" width="16" height="${rh}" rx="2" style="fill:var(--green);animation-delay:${i * 50}ms"/>`;
        s += `<text x="${nx - 4}" y="${y + 9}" text-anchor="end" font-size="6" font-weight="800" style="fill:var(--green)">${l}</text>`;
      });
      s += `<rect x="${nx - 8}" y="30" width="${8 * 17.5 + 12}" height="76" rx="5" fill="none" style="stroke:var(--green)" stroke-dasharray="3 3"/>
        <rect x="${nx}" y="57" width="${8 * 17.5 - 1.5}" height="19" rx="2" style="fill:var(--cyan-soft)"/>
        <text x="${nx + 70}" y="69" text-anchor="middle" font-size="7" font-weight="800" style="fill:var(--cyan)">冷通道</text>
        <text x="${nx + 70}" y="36" text-anchor="middle" font-size="6.5" font-weight="800" style="fill:var(--orange)">热通道</text>
        <text x="${nx + 70}" y="104" text-anchor="middle" font-size="6.5" font-weight="800" style="fill:var(--orange)">热通道</text>
        <text x="${nx + 70}" y="124" text-anchor="middle" font-size="8" font-weight="900" style="fill:var(--green)">新增 16 台 · 240 kW</text>
        <text x="${x0 + 22}" y="134" text-anchor="middle" font-size="7.5" font-weight="800" style="fill:var(--text-secondary)">现有机柜区</text>
      </svg>`;
      return s;
    }
    function etap(btn) {
      const S = C.S;
      if (S.etapDone) { toast('ETAP 仿真已完成', 'ph-info'); return; }
      if (!S.expandReady) { expandFlow(); return; }
      run(async (id) => {
        S.etapDone = true;
        document.querySelectorAll('[data-card="etap"]').forEach((c) => { const b = c.querySelector('[data-action="a-etap"]'); if (b) disableFoot(b, '仿真已启动'); setPill(c, 'green', '已启动'); });
        const body = aiMsg('扩容规划专家 · ETAP', { text: 'ETAP 仿真', cls: 'cyan' });
        await steps(body, 'ETAP 电气仿真', [
          ['构建新增 240 kW 负荷工况', 'ETAP 模型'],
          ['潮流分析', 'Load Flow'],
          ['短路分析', 'Short Circuit'],
          ['保护选择性校验', 'Protection Coordination'],
          ['汇总仿真结论', '扩容规划专家'],
        ], id);
        C.setClock('16:24');
        await stream(body, '仿真完成：扩容方案在本次模拟工况下**通过电气校验**，未发现阻断性风险。结论：R304 具备承接新增 240 kW 的条件，前提是先复核 **UPS-A03-03（负载率 91.6%）**的冗余工况。', id);
        append(body, `<div class="card green">
          <div class="card-head">
            <div>
              <div class="card-kicker"><i class="ph-fill ph-seal-check"></i>扩容可行性评估 · ETAP 仿真</div>
              <div class="card-title">扩容方案初步可行</div>
              <div class="card-sub">R304 · 新增 16 台机柜 / 240 kW · 模拟工况</div>
            </div>
            <span class="pill green">初步可行</span>
          </div>
          <div class="card-body">
            <table class="tbl">
              <thead><tr><th>校验项</th><th>工具</th><th class="num">结果</th></tr></thead>
              <tbody>
                <tr><td>潮流分析</td><td class="code">Load Flow</td><td class="num"><span class="pill green">PASS</span></td></tr>
                <tr><td>短路分析</td><td class="code">Short Circuit</td><td class="num"><span class="pill green">PASS</span></td></tr>
                <tr><td>保护选择性</td><td class="code">Coordination</td><td class="num"><span class="pill green">PASS</span></td></tr>
              </tbody>
            </table>
            <div class="grid-2">
              <div class="meter"><div class="meter-top"><span>UPS-A03-03 负载率</span><b style="color:var(--orange)">91.6%</b></div><div class="meter-track"><i class="orange" data-w="91.6"></i></div></div>
              <div class="meter"><div class="meter-top"><span>PDU-A03-04 负载率</span><b>85.3%</b></div><div class="meter-track"><i class="gold" data-w="85.3"></i></div></div>
            </div>
            <div class="block">
              <div class="block-title"><i class="ph-fill ph-clipboard-text"></i>工程复核建议</div>
              ${talk(['校验 UPS-A03-03 冗余失效工况（负载率已达 91.6%）', '复核 R304 冷却余量与新增热负荷匹配', '确认设备运行限制，工程复核通过后再实施扩容'])}
            </div>
            <div class="block etap-detail" hidden>
              <div class="block-title"><i class="ph-fill ph-file-text"></i>ETAP 扩容仿真报告 · 摘要</div>
              <div class="anote" style="margin:0">潮流、短路、保护选择性 PASS；UPS-A03-03 91.6%，PDU-A03-04 85.3%。工程实施前需复核冗余工况、容量与冷却条件。</div>
            </div>
          </div>
          <div class="card-foot">
            <button class="btn btn-primary" data-action="a-etapReport"><i class="ph-bold ph-file-text"></i>查看仿真报告</button>
            <button class="btn btn-ghost" data-action="a-brief"><i class="ph-bold ph-presentation-chart"></i>生成决策简报</button>
            
          </div>
        </div>`);
        emit('aw6', 'ETAP 仿真完成：潮流 / 短路 / 保护选择性 PASS，UPS-A03-03 负载率 91.6% 需复核', 'green', {
          name: 'R304 扩容可行性评估（ETAP 仿真）', kind: '报告', recipients: ['运维主管', '设施经理'],
          summary: 'R304 新增 16 台机柜（240 kW）在模拟工况下通过潮流、短路与保护选择性校验，方案初步可行；UPS-A03-03 负载率 91.6%，需复核冗余失效工况后实施。',
          metrics: [['新增负荷', '240 kW'], ['电气校验', '3 项 PASS'], ['UPS-A03-03', '91.6%'], ['PDU-A03-04', '85.3%']],
          chart: { type: 'bar', title: '关键设备负载率（%）', labels: ['UPS-A03-03', 'PDU-A03-04'], values: [91.6, 85.3] },
          findings: ['仿真结果未发现阻断性电气风险。', 'UPS-A03-03 负载率接近上限，建议校验冗余失效工况、冷却余量及设备运行限制。'],
          sources: ['电气单线图', '电气仿真工具'],
        });
      });
    }

    // ==========================================================
    // 03 · 一线运维：INC-001 液冷支路异常（AI 主动发现 → 自主诊断）
    // ==========================================================
    function pushIncident() {
      if (C.S.alertShown) { C.openChat(); return; }
      C.setClock('08:00');
      C.push('数字值班工程师 · 08:00', 'R201 液冷与热环境出现关联异常，已建档 INC-001 并自动启动诊断。', () => run((id) => renderIncident(id, true)));
      emit('aw2', '主动发现 R201 液冷与热环境关联异常，7 条告警归并为 INC-001', 'red');
    }
    async function renderIncident(id, proactive) {
      const S = C.S;
      S.beats[2] = true; S.alertShown = true;
      if (!proactive) C.setClock('08:00');
      const body = aiMsg(proactive ? '数字值班工程师 · 12/09 08:00' : '数字值班工程师', { text: proactive ? '自动推送' : '主动异常提醒', cls: 'red' });
      await typing(body, 600, id);
      await stream(body, '监测到 **B01 计算大楼 F2 · R201** 液冷支路流量持续下降，同时 4 台机柜进风温度越限。已将 **7 条关联告警**归并为异常事件 INC-001，并自动创建诊断任务——无需你输入排查指令。', id);
      append(body, `<div class="card red" data-alert="inc-001">
        <div class="card-head">
          <div>
            <div class="card-kicker"><span class="pill red">高风险</span>异常事件 INC-001</div>
            <div class="card-title">R201 机房液冷与热环境出现关联异常</div>
            <div class="card-sub">08:00 发现，需在 10:00 前完成原因排查与影响评估。</div>
          </div>
        </div>
        <div class="card-body">
          <div class="kpis">
            ${kpi('red', 'ph-drop', 'L2 支路流量', '30.0<small>m³/h</small>', '正常 48.0 · <span class="up">-37.5%</span>')}
            ${kpi('orange', 'ph-funnel', '过滤器压差', '82<small>kPa</small>', '正常 24 kPa')}
            ${kpi('red', 'ph-thermometer-hot', '最高进风温度', '32.4<small>°C</small>', 'Rack-16')}
          </div>
          <div class="watch-list">
            <div><span class="dot dot-cyan"></span>液冷子系统：CDU-02 · L2 支路 · 客户侧过滤器</div>
            <div><span class="dot dot-red"></span>热环境子系统：F2-POD-01 · Rack-13 至 Rack-16</div>
          </div>
        </div>
        <div class="card-foot">
          <button class="btn btn-primary" data-action="a-diag"><i class="ph-bold ph-magnifying-glass"></i>查看 AI 诊断过程</button>
          <button class="btn btn-ghost" data-action="a-studioInc"><i class="ph-bold ph-kanban"></i>Agent Studio 工单</button>
          
        </div>
      </div>`);
    }
    function diagnose() {
      const S = C.S;
      if (S.diag) { toast('诊断过程已展示', 'ph-info'); return; }
      run(async (id) => {
        S.diag = true;
        document.querySelectorAll('[data-action="a-diag"]').forEach((b) => { b.disabled = true; });
        const body = aiMsg('数字值班工程师', { text: 'INC-001 · 自主诊断', cls: 'red' });
        await stage(body, '01', '多源数据采集与历史趋势分析', '液冷系统工程师', [
          '读取液冷监控、热环境监控、设备资产及历史告警数据……',
          '✓ 已获取 CDU-02 运行状态、L2 支路流量、过滤器前后压力及供回液温度',
          '✓ 已获取 POD-01 的 IT 负载、16 台机柜温度测点及空气侧运行状态',
          'L2 支路流量 48.0 → **30.0 m³/h**（-37.5%）；过滤器压差 24 → **82 kPa**',
          '✓ 历史趋势：过滤器压差先升高，随后支路流量下降，之后机柜温度逐步升高',
        ], id);
        append(body, trendCard());
        await stage(body, '02', '3D 资产定位与影响范围关联', '数字值班工程师', [
          '根据告警测点及设备资产关系定位异常空间……',
          '✓ B01 计算大楼 → F2 → R201 AC 服务器机房',
          '✓ 已关联 F2-POD-01、CDU-02、L2 液冷支路及客户侧过滤器 FLT-L2-01',
          '✓ L2 下游 Rack-01 至 Rack-16，其中 Rack-13 至 Rack-16 高温告警',
        ], id);
        await locate(body, id);
        await stage(body, '03', '液冷系统运行状态诊断', '液冷系统工程师', [
          '检查 CDU-02 及其下游液冷支路……',
          '✓ CDU-02 供液 24.0°C，运行正常，无停机或故障告警',
          '✓ 循环泵反馈正常；L2 控制阀开度 100%；其他 4 组 POD 流量正常',
          '过滤器入口 270 kPa → 出口 **188 kPa**；下游可用压差 96 → **38 kPa**',
          '✓ 漏液检测无异常 —— 证据指向 L2 支路局部流动阻力增加',
        ], id);
        toast('主页面：已切换至 POD-01 液冷监控视图', 'ph-drop');
        append(body, liquidCard());
        await stage(body, '04', '热环境与散热能力关联分析', '热环境分析专家', [
          '关联 POD-01 IT 负载与机柜温度场……',
          '✓ POD-01 IT 负载约 480 kW，历史趋势无明显负荷突增',
          'Rack-13 / 14 / 15 / 16 进风 30.4 / 31.0 / 31.8 / **32.4°C**；Rack-16 出风 41.2°C',
          '液冷散热量约 335 → **297 kW**，减少约 38 kW',
          '✓ 温度异常集中于 POD-01 下游，空间分布与 L2 支路影响范围一致',
        ], id);
        toast('主页面：已切换至 POD-01 热环境视图', 'ph-thermometer-hot');
        append(body, thermalCard());
        await stage(body, '05', '跨系统证据关联与根因研判', '数字值班工程师', [
          '对齐压差、流量、供回液温度及进风温度的时间轴……',
          '✓ 02:00 压差上升 → 04:00 流量告警 → 06:00 机柜高温告警',
          '✓ CDU 供液、循环泵、控制阀、漏液检测及 IT 负载均缺少主因证据',
          '✓ 压差升高、下游可用压差下降、支路流量降低三项证据相互印证',
        ], id);
        append(body, causeCard());
        C.setClock('08:30');
        await stream(body, '初步研判：客户侧过滤器 **FLT-L2-01 疑似杂质堵塞**，导致 L2 支路流量下降、POD-01 局部过热。16 台机柜散热受影响、4 台高温，IT 业务暂未中断。**该结论仍需现场核查确认。**', id);
        append(body, `<div class="card gold">
          <div class="card-head">
            <div>
              <div class="card-kicker"><span class="pill gold">待现场核查</span>初步诊断报告 INC-001</div>
              <div class="card-title">疑似根因：过滤器 FLT-L2-01 堵塞</div>
              <div class="card-sub">08:30 生成，早于 10:00 时限。</div>
            </div>
          </div>
          <div class="card-body">
            ${cells([['影响范围', '1 POD / 16 柜'], ['高温告警', '4 台机柜', 'red'], ['IT 业务', '暂未中断', 'green'], ['降频风险', '存在', 'orange']])}
            <div class="block">
              <div class="block-title"><i class="ph-fill ph-wrench"></i>现场排查建议</div>
              ${talk(['优先核查客户侧过滤器 FLT-L2-01 及压差测点', '复核支路阀门实际状态与局部空气侧散热条件', '确认堵塞后，由授权维护人员在具备冷却保障的条件下按批准流程清理或更换'])}
            </div>
          </div>
          <div class="card-foot">
            <button class="btn btn-primary" data-action="a-dispatch"><i class="ph-bold ph-paper-plane-tilt"></i>派发现场核查</button>
            <button class="btn btn-ghost" data-action="a-download" data-file="INC-001 初步诊断报告.pdf"><i class="ph-bold ph-file-pdf"></i>下载报告</button>
            <span class="card-note">AI 不直接操作液冷设备</span>
          </div>
        </div>`);
        emit('aw2', 'INC-001 初步诊断完成：疑似 FLT-L2-01 堵塞，待现场核查', 'orange', {
          name: 'INC-001 初步异常诊断报告', kind: '报告', w: 'aw2', recipients: ['值班工程师', '运维主管'],
          summary: 'R201 / F2-POD-01 的 L2 液冷支路流量下降 37.5%，过滤器压差 24→82 kPa，Rack-13~16 高温。经液冷、热环境与资产关联分析，初步判断客户侧过滤器 FLT-L2-01 杂质堵塞，待现场核查。',
          metrics: [['支路流量', '30.0 m³/h'], ['过滤器压差', '82 kPa'], ['高温机柜', '4 台'], ['IT 业务', '未中断']],
          chart: { type: 'line', title: '过滤器压差（kPa）00:00–08:00', labels: ['00', '01', '02', '03', '04', '05', '06', '07', '08'], values: [24, 24, 27, 36, 48, 59, 68, 76, 82] },
          findings: ['异常顺序：02:00 压差上升 → 04:00 流量告警 → 06:00 机柜高温。', 'CDU、循环泵、控制阀、漏液检测及 IT 负载均缺少主因证据。', '结论需现场核查确认；AI 不直接操作液冷设备。'],
          sources: ['电力与环境监测数据', '液冷系统拓扑', '3D 场景与页面联动'],
        });
      });
    }
    function trendCard() {
      // normalized 0..1 series over 00:00–08:00 (9 points)
      const dp = [24, 24, 27, 36, 48, 59, 68, 76, 82], fl = [48, 48, 47.5, 45, 40, 36, 33, 31, 30], tp = [25.1, 25.1, 25.2, 25.3, 26, 27.5, 29.6, 31.2, 32.4];
      const W = 300, H = 110, m = { l: 8, r: 8, t: 10, b: 18 };
      const x = (i) => m.l + (i / 8) * (W - m.l - m.r);
      const norm = (arr, lo, hi) => arr.map((v, i) => `${x(i).toFixed(1)},${(m.t + (1 - (v - lo) / (hi - lo)) * (H - m.t - m.b)).toFixed(1)}`).join(' ');
      const line = (pts, c, dash = '') => `<polyline ${dash ? `stroke-dasharray="${dash}"` : 'class="draw"'} points="${pts}" fill="none" style="stroke:${c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
      const marks = [[2, '压差↑'], [4, '流量告警'], [6, '高温告警']].map(([i, t]) => `<line x1="${x(i)}" x2="${x(i)}" y1="${m.t}" y2="${H - m.b}" style="stroke:var(--chart-grid)" stroke-dasharray="2 3"/><text x="${x(i)}" y="${m.t - 2}" text-anchor="middle" font-size="7" font-weight="800" style="fill:var(--text-dim)">${t}</text>`).join('');
      const ticks = [0, 2, 4, 6, 8].map((i) => `<text x="${x(i)}" y="${H - 5}" text-anchor="middle" font-size="7.5" font-weight="700" style="fill:var(--text-dim)">${String(i).padStart(2, '0')}:00</text>`).join('');
      return `<div class="block">
        <div class="chart-top"><div class="block-title" style="margin:0"><i class="ph-fill ph-chart-line"></i>多源数据 · 历史趋势（归一化）</div>
        <div class="chart-legend"><span><i style="background:var(--orange)"></i>压差</span><span><i style="background:var(--cyan)"></i>流量</span><span><i style="background:var(--red)"></i>进风温度</span></div></div>
        <svg class="trend-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="00:00 至 08:00 过滤器压差、支路流量、进风温度趋势">${marks}${line(norm(dp, 20, 85), 'var(--orange)')}${line(norm(fl, 28, 50), 'var(--cyan)')}${line(norm(tp, 24, 33), 'var(--red)', '4 3')}${ticks}</svg>
        <table class="tbl">
          <thead><tr><th>关键指标</th><th class="num">正常参考</th><th class="num">08:00 当前</th></tr></thead>
          <tbody>
            <tr><td>L2 支路流量</td><td class="num">48.0 m³/h</td><td class="num"><span class="delta up">30.0 m³/h</span></td></tr>
            <tr><td>过滤器压差</td><td class="num">24 kPa</td><td class="num"><span class="delta up">82 kPa</span></td></tr>
            <tr><td>回液温度</td><td class="num">30.0°C</td><td class="num"><span class="delta up">32.5°C</span></td></tr>
            <tr><td>最高进风温度</td><td class="num">25.1°C</td><td class="num"><span class="delta up">32.4°C</span></td></tr>
          </tbody>
        </table>
      </div>`;
    }
    const rackGrid = (hotFrom = 13, temps = { 13: '30.4°', 14: '31.0°', 15: '31.8°', 16: '32.4°' }) => `<div class="rack-grid">${Array.from({ length: 16 }, (_, k) => { const n = k + 1, hot = n >= hotFrom; return `<div class="rack ${hot ? 'hot' : ''}"><b>R${String(n).padStart(2, '0')}</b><small>${hot ? temps[n] : '正常'}</small></div>`; }).join('')}</div>`;
    async function locate(body, id) {
      const card = append(body, `<div class="card cyan" data-await>
        <div class="card-head">
          <div>
            <div class="card-kicker"><i class="ph-fill ph-cube"></i>3D 资产定位 · 需要你确认</div>
            <div class="card-title">B01 › F2 › R201 › POD-01</div>
            <div class="card-sub">资产关系已关联完成；确认后 3D 镜头一次性定位至 F2-POD-01</div>
          </div>
          <span class="pill gold">待确认</span>
        </div>
        <div class="card-body">
          <div class="pod-view">
            <div class="pod-row">${[1, 2, 3, 4, 5].map((n) => `<div class="pod ${n === 1 ? 'hot' : ''}"><b>POD-0${n}</b><small>${n === 1 ? '待定位' : '正常'}</small></div>`).join('')}</div>
            <div class="anote" style="margin:0">R201 机房 · F2 · 5 组 IT Pod 资产映射完成</div>
          </div>
          ${cells([['关联液冷设备', 'CDU-02'], ['异常支路', 'L2', 'red'], ['客户侧过滤器', 'FLT-L2-01'], ['高温机柜', 'Rack-13–16', 'red']])}
        </div>
        <div class="card-foot">
          <button class="btn btn-primary"><i class="ph-bold ph-crosshair"></i>确认并定位至 POD-01</button>
          <span class="card-note">人工确认后联动主页面</span>
        </div>
      </div>`);
      const btn = card.querySelector('.card-foot .btn');
      await waitClick(card, btn, id);
      btn.classList.add('is-done'); btn.innerHTML = '<i class="ph-bold ph-check"></i>已定位至 POD-01';
      setPill(card, 'green', '已定位');
      card.querySelector('.card-kicker').innerHTML = '<i class="ph-fill ph-cube"></i>3D 资产定位 · F2-POD-01 局部视角';
      card.querySelector('.pod-view').innerHTML = `${rackGrid()}<div class="anote" style="margin:0">16 台机柜 · 2 排布局 · Rack-13 至 Rack-16 已标识</div>`;
      toast('主页面：3D 镜头已定位至 F2-POD-01', 'ph-crosshair');
      C.scrollTo(card);
      await sleep(500); guard(id);
    }
    function liquidCard() {
      return `<div class="block">
        <div class="block-title"><i class="ph-fill ph-drop"></i>液冷监控 · L2 异常支路定位</div>
        <div class="liquid">
          <div class="lq-dev"><b>CDU-02</b><small>供液 24.0°C<br>运行正常</small></div>
          <div class="lq-pipe">
            <div class="lq-label"><span>供液</span><b class="red">L2 · 30.0 m³/h</b></div>
            <div class="lq-line supply"><span class="lq-filter"><i class="ph-fill ph-funnel"></i>FLT-L2-01 · ΔP 82 kPa</span></div>
            <div class="lq-line return"></div>
            <div class="lq-label"><span>回液</span><span>32.5°C</span></div>
          </div>
          <div class="lq-dev bad"><b>POD-01</b><small>4 台高温<br>支路异常</small></div>
        </div>
        ${cells([['过滤器入口', '270 kPa'], ['过滤器出口', '188 kPa', 'red'], ['下游可用压差', '38 kPa', 'red'], ['控制阀开度', '100%']])}
      </div>`;
    }
    function thermalCard() {
      return `<div class="block">
        <div class="chart-top"><div class="block-title" style="margin:0"><i class="ph-fill ph-thermometer-hot"></i>热环境 · POD-01 温度场</div>
        <div class="chart-legend"><span><i style="background:var(--surface-3)"></i>正常</span><span><i style="background:var(--red)"></i>高温告警</span></div></div>
        ${rackGrid()}
        <table class="tbl">
          <thead><tr><th>机柜</th><th class="num">上部进风</th><th class="num">中部</th><th class="num">下部</th><th class="num">出风</th></tr></thead>
          <tbody>
            <tr><td class="code">Rack-13</td><td class="num">30.4°C</td><td class="num">29.2</td><td class="num">27.8</td><td class="num">38.6</td></tr>
            <tr><td class="code">Rack-14</td><td class="num">31.0°C</td><td class="num">29.8</td><td class="num">28.3</td><td class="num">39.2</td></tr>
            <tr><td class="code">Rack-15</td><td class="num">31.8°C</td><td class="num">30.5</td><td class="num">29.1</td><td class="num">40.1</td></tr>
            <tr><td class="code">Rack-16</td><td class="num"><span class="delta up">32.4°C</span></td><td class="num">31.2</td><td class="num">29.8</td><td class="num">41.2</td></tr>
          </tbody>
        </table>
      </div>`;
    }
    function causeCard() {
      const row = (c, e, v, hit) => `<tr class="${hit ? 'is-hl' : ''}"><td>${hit ? `<b>${c}</b>` : c}</td><td>${e}</td><td class="num"><span class="pill ${hit ? 'red' : 'gray'}">${v}</span></td></tr>`;
      return `<div class="block">
        <div class="block-title"><i class="ph-fill ph-git-diff"></i>跨系统证据关联 · 候选原因排除</div>
        <table class="tbl">
          <thead><tr><th>候选原因</th><th>关键证据</th><th class="num">研判</th></tr></thead>
          <tbody>
            ${row('CDU 供液异常', '供液温度稳定，其他支路正常', '可能性低')}
            ${row('循环泵故障', '运行反馈正常，无故障告警', '可能性低')}
            ${row('支路阀门异常', '开度反馈 100%', '可能性低')}
            ${row('IT 负载突增', '负载稳定在约 480 kW', '可能性低')}
            ${row('过滤器堵塞', '压差 24→82 kPa；流量 -37.5%', '最可能', true)}
          </tbody>
        </table>
      </div>`;
    }
    function dispatchConfirm() {
      const S = C.S;
      if (S.dispatched) { toast('已派发现场核查', 'ph-info'); return; }
      if (!S.diag) { diagnose(); return; }
      if (S.dispatchOpen) { toast('请在下方确认卡片中操作', 'ph-hand-pointing'); return; }
      run(async (id) => {
        S.dispatchOpen = true;
        const body = aiMsg('数字值班工程师', { text: '人工确认', cls: 'cyan' });
        await typing(body, 500, id);
        append(body, `<div class="card gold" data-hitl>
          <div class="card-head">
            <div><div class="card-title">派发现场核查工单</div></div>
            <span class="pill gold">待确认</span>
          </div>
          <div class="card-body">
            <dl class="confirm-grid">
              <dt>工单</dt><dd>WO-INC-001-01 · 关联 INC-001</dd>
              <dt>对象</dt><dd>客户侧过滤器 FLT-L2-01 · L2 液冷支路</dd>
              <dt>派发至</dt><dd>液冷维护组（授权维护人员）</dd>
              <dt>核查项</dt><dd>过滤器杂质与压差测点 · 支路阀门实际状态 · 空气侧散热</dd>
              <dt>时限</dt><dd>10:00 前反馈核查结果</dd>
            </dl>
            <div class="human-note"><i class="ph-fill ph-user-check"></i>派发属于对外操作，需你确认；清理或更换须按批准的维护流程执行</div>
          </div>
          <div class="card-foot">
            <button class="btn btn-primary" data-action="a-dispatchSend"><i class="ph-bold ph-paper-plane-tilt"></i>确认派发</button>
            <button class="btn btn-ghost" data-action="a-dispatchCancel">取消</button>
          </div>
        </div>`);
      });
    }
    function dispatchSend(btn) {
      const S = C.S;
      if (S.dispatched) return;
      run(async (id) => {
        S.dispatched = true;
        const card = disableFoot(btn, '已派发');
        setPill(card, 'green', '已派发');
        document.querySelectorAll('[data-action="a-dispatch"]').forEach((b) => (b.disabled = true));
        const body = aiMsg('数字值班工程师');
        await typing(body, 600, id);
        C.setClock('08:36');
        receipt(body, '已派发至 <b>液冷维护组</b> · 08:36 · 工单 WO-INC-001-01；INC-001 状态：<b>待现场核查</b>');
        toast('现场核查工单已派发');
        emit('aw2', '已派发 WO-INC-001-01 至液冷维护组，INC-001 待现场核查', 'cyan');
      });
    }
    function fieldReport() {
      const S = C.S;
      if (S.fieldDone) { toast('分析报告已生成', 'ph-info'); return; }
      if (!S.diag) { fallback('请先查看 INC-001 的诊断过程并派发现场核查。'); return; }
      run(async (id) => {
        S.fieldDone = true; S.dispatched = true;
        C.resolveAlert('inc-001');
        C.setClock('09:48');
        const body = aiMsg('数字值班工程师', { text: 'INC-001 · 结论报告', cls: 'cyan' });
        await steps(body, '整理异常分析报告', [
          ['回填现场核查结果', 'WO-INC-001-01'],
          ['复核恢复趋势', '液冷 · 热环境监控'],
          ['生成分析报告', '报告模板'],
        ], id);
        await stream(body, '现场核查确认：FLT-L2-01 内积累杂质，与 AI 初判一致。清理后 L2 支路流量回升至 **46.8 m³/h**，Rack-16 进风温度回落至 **26.1°C**。分析报告已生成，可提交班长。', id);
        append(body, `<div class="card">
          <div class="card-head">
            <div>
              <div class="card-kicker"><i class="ph-fill ph-file-text"></i>异常分析报告 · INC-001</div>
              <div class="card-title">L2 支路过滤器堵塞 · 已处置</div>
              <div class="card-sub">08:00 发现 → 08:30 初判 → 09:40 现场确认并清理</div>
            </div>
            <span class="pill green">已处置</span>
          </div>
          <div class="card-body">
            <div class="kpis">
              ${kpi('green', 'ph-drop', 'L2 支路流量', '46.8<small>m³/h</small>', '30.0 → 46.8 · 恢复中', true)}
              ${kpi('green', 'ph-thermometer-simple', 'Rack-16 进风', '26.1<small>°C</small>', '32.4 → 26.1', true)}
              ${kpi('cyan', 'ph-timer', '排查用时', '1h48m', '要求 10:00 前完成')}
            </div>
            <dl class="confirm-grid">
              <dt>异常原因</dt><dd>客户侧过滤器 FLT-L2-01 杂质堵塞（现场确认）</dd>
              <dt>影响范围</dt><dd>F2-POD-01 · 16 台机柜，4 台高温；IT 业务未中断</dd>
              <dt>处置结果</dt><dd>授权维护人员按流程清理过滤器，流量与温度回落</dd>
              <dt>改进建议</dt><dd>将 FLT-L2-01 压差纳入预警（＞50 kPa 提前推送）；过滤器纳入季度巡检</dd>
            </dl>
          </div>
          <div class="card-foot">
            <button class="btn btn-primary" data-action="a-submitLead"><i class="ph-bold ph-paper-plane-tilt"></i>提交班长</button>
            <button class="btn btn-ghost" data-action="a-download" data-file="INC-001 异常分析报告.pdf"><i class="ph-bold ph-file-pdf"></i>下载 PDF</button>
            
          </div>
        </div>`);
      });
    }
    function submitLead(btn) {
      const S = C.S;
      if (S.submitted) return;
      run(async (id) => {
        S.submitted = true;
        const card = disableFoot(btn, '已提交');
        setPill(card, 'green', '已提交班长');
        const body = aiMsg('数字值班工程师');
        await typing(body, 500, id);
        C.setClock('09:52');
        receipt(body, '分析报告已提交 <b>班长</b> · 09:52 · 早于 10:00 时限；INC-001 转入<b>闭环确认</b>');
        toast('INC-001 分析报告已提交班长');
        emit('aw2', 'INC-001 分析报告已提交班长：FLT-L2-01 堵塞已清理，流量恢复', 'green', {
          name: 'INC-001 异常分析报告（已处置）', kind: '报告', recipients: ['值班长'],
          summary: '现场确认客户侧过滤器 FLT-L2-01 杂质堵塞，与 AI 初判一致。清理后 L2 支路流量 30.0→46.8 m³/h，Rack-16 进风温度 32.4→26.1°C；IT 业务全程未中断。',
          metrics: [['L2 流量', '46.8 m³/h'], ['Rack-16 进风', '26.1°C'], ['排查用时', '1h48m'], ['IT 业务', '未中断']],
          findings: ['AI 主动发现并自主完成跨系统诊断，3D 定位与液冷、热环境视图联动。', '建议将 FLT-L2-01 压差纳入预警阈值，并将过滤器纳入季度巡检。'],
          sources: ['液冷系统拓扑', '历史工单与巡检记录'],
        });
      });
    }

    // ==========================================================
    // 04 · 运维工程师：UPS 电池老化（故障前预警 → 诊断 → 工单）
    // ==========================================================
    function pushUps() {
      if (C.S.upsPushed) { C.openChat(); return; }
      C.setClock('09:20');
      C.push('预测性维护专家 · 09:20', 'UPS-B02-07 蓄电池健康度持续下降，存在老化风险，建议专项检查。', () => run((id) => renderUps(id, true)));
      emit('aw5', '主动提醒：UPS-B02-07 蓄电池 SOH 持续下降，存在老化风险', 'orange');
    }
    async function renderUps(id, proactive) {
      const S = C.S;
      S.beats[3] = true; S.upsPushed = true;
      if (!proactive) C.setClock('09:20');
      const body = aiMsg(proactive ? '预测性维护专家 · 12/09 09:20' : '预测性维护专家', { text: proactive ? '自动推送' : '主动风险提醒', cls: 'gold' });
      await typing(body, 600, id);
      await stream(body, '巡检期间发现一项**潜在风险**：UPS-B02-07 当前运行正常、无故障告警，但其蓄电池健康状态（SOH）近 6 个月持续下降，存在老化风险，建议开展专项检查。', id);
      append(body, `<div class="card gold" data-alert="ups-b02">
        <div class="card-head">
          <div>
            <div class="card-kicker"><span class="pill gold">建议专项检查</span>设备健康风险</div>
            <div class="card-title">UPS-B02-07 蓄电池老化风险</div>
            <div class="card-sub">位于 B02 电源中心 UPS 室，当前无故障告警。</div>
          </div>
        </div>
        <div class="card-body">
          <div class="kpis">
            ${kpi('green', 'ph-check-circle', '运行状态', '正常', '无告警', true)}
            ${kpi('orange', 'ph-battery-medium', '电池 SOH', '81<small>%</small>', '6 个月 <span class="up">-11 pt</span>')}
            ${kpi('orange', 'ph-timer', '估算后备时间', '11.2<small>min</small>', '设计值 15 min')}
          </div>
        </div>
        <div class="card-foot">
          <button class="btn btn-primary" data-action="a-upsWhy"><i class="ph-bold ph-question"></i>为什么判断有风险？</button>
          <button class="btn btn-ghost" data-action="a-upsLater"><i class="ph-bold ph-clock"></i>稍后提醒</button>
          
        </div>
      </div>`);
    }
    function upsDiagnose() {
      const S = C.S;
      if (S.upsDiag) { toast('诊断结果已在上方展示', 'ph-info'); return; }
      run(async (id) => {
        S.upsDiag = true; S.upsPushed = true; S.beats[3] = true;
        C.setClock('09:26');
        const body = aiMsg('预测性维护专家', { text: '风险诊断', cls: 'gold' });
        await steps(body, '电池老化风险分析', [
          ['调取 UPS-B02-07 历史运行数据', '近 12 个月'],
          ['分析蓄电池健康趋势', '退化趋势预测'],
          ['核对告警与维护记录', '工单 · 巡检'],
          ['Ontology 关联供电回路与 IT 负载', '设备知识图谱'],
        ], id);
        await stream(body, '诊断依据：SOH 由 **92% 降至 81%**，近 6 个月退化明显加快；单体内阻平均上升 **18%**，浮充电压离散度扩大。按当前趋势，约 **3 个月后低于 80% 更换阈值**。电池室温度正常，可排除环境因素。', id);
        append(body, `<div class="card">
          <div class="card-head">
            <div>
              <div class="card-kicker"><i class="ph-fill ph-chart-line-down"></i>诊断依据 · 退化趋势</div>
              <div class="card-title">UPS-B02-07 · 蓄电池 SOH 近 12 个月</div>
              <div class="card-sub">虚线为按当前退化速率外推 · 红线为 80% 更换阈值</div>
            </div>
            <span class="pill orange">加速退化</span>
          </div>
          <div class="card-body">
            <div class="block">${sohSVG()}</div>
            <table class="tbl">
              <thead><tr><th>指标</th><th class="num">当前</th><th class="num">基线</th><th class="num">判定</th></tr></thead>
              <tbody>
                <tr><td>电池 SOH</td><td class="num">81%</td><td class="num">92%</td><td class="num"><span class="pill orange">下降</span></td></tr>
                <tr><td>单体平均内阻</td><td class="num">+18%</td><td class="num">—</td><td class="num"><span class="pill orange">偏高</span></td></tr>
                <tr><td>浮充电压离散度</td><td class="num">±42 mV</td><td class="num">±15 mV</td><td class="num"><span class="pill orange">扩大</span></td></tr>
                <tr><td>电池室温度</td><td class="num">24.5°C</td><td class="num">25°C</td><td class="num"><span class="pill green">正常</span></td></tr>
              </tbody>
            </table>
          </div>
        </div>`);
        append(body, `<div class="card cyan">
          <div class="card-head">
            <div>
              <div class="card-kicker"><i class="ph-fill ph-graph"></i>Ontology 关联 · 影响范围</div>
              <div class="card-title">B 路后备供电裕度下降</div>
            </div>
            <span class="pill cyan">影响评估</span>
          </div>
          <div class="card-body">
            <div class="onto">
              <div class="onto-node warn"><i class="ph-fill ph-lightning"></i><b>UPS-B02-07</b><small>B02 电源中心</small></div>
              <div class="onto-node warn"><i class="ph-fill ph-battery-medium"></i><b>BAT-B02-07</b><small>40 节 · 2021 投运</small></div>
              <div class="onto-node"><i class="ph-fill ph-plugs"></i><b>B 路 UPS 输出母线</b><small>PDU-B2-03 / B2-04</small></div>
              <div class="onto-node"><i class="ph-fill ph-hard-drives"></i><b>R202 · POD-03</b><small>32 柜 · A/B 双路中的 B 路</small></div>
            </div>
            <div class="block">
              <div class="block-title"><i class="ph-fill ph-warning"></i>风险评估</div>
              <div class="watch-list">
                <div><span class="dot dot-green"></span>A 路正常时，POD-03 IT 负载不受影响</div>
                <div><span class="dot dot-orange"></span>A 路检修 / 故障叠加市电中断时，B 路后备时间约 11.2 min，低于 15 min 设计值</div>
                <div><span class="dot dot-gold"></span>继续退化将进一步压缩发电机切换失败时的人工处置窗口</div>
              </div>
            </div>
            <div class="block">
              <div class="block-title"><i class="ph-fill ph-wrench"></i>维护建议</div>
              ${talk(['电池专项检测：单体内阻、电压与温度', '在 A 路保障下开展容量放电测试', '测试不达标时计划整组更换'])}
            </div>
          </div>
          <div class="card-foot">
            <button class="btn btn-primary" data-action="a-wo"><i class="ph-bold ph-clipboard-text"></i>生成维护工单草案</button>
            <span class="card-note">设备尚未故障 · 提前安排维护</span>
          </div>
        </div>`);
        emit('aw5', 'UPS-B02-07 电池老化诊断完成：SOH 81%，B 路后备裕度下降', 'orange');
      });
    }
    function sohSVG() {
      const v = [94, 94, 93.5, 93, 92.6, 92, 90.8, 89.2, 87.5, 85.6, 83.4, 81], proj = [81, 80.2, 79.4, 78.6];
      const W = 300, H = 120, m = { l: 26, r: 10, t: 10, b: 18 }, lo = 76, hi = 96, N = 15;
      const x = (i) => m.l + (i / (N - 1)) * (W - m.l - m.r), y = (val) => m.t + (1 - (val - lo) / (hi - lo)) * (H - m.t - m.b);
      const pts = v.map((val, i) => `${x(i).toFixed(1)},${y(val).toFixed(1)}`).join(' ');
      const ppts = proj.map((val, i) => `${x(i + 11).toFixed(1)},${y(val).toFixed(1)}`).join(' ');
      const grid = [80, 85, 90, 95].map((g) => `<line x1="${m.l}" x2="${W - m.r}" y1="${y(g)}" y2="${y(g)}" style="stroke:var(--chart-grid)"/><text x="${m.l - 5}" y="${y(g) + 3}" text-anchor="end" font-size="7.5" font-weight="700" style="fill:var(--text-dim)">${g}%</text>`).join('');
      const labels = ['1月', '4月', '7月', '10月', '12月', '+3 月'].map((t, k) => { const i = [0, 3, 6, 9, 11, 14][k]; return `<text x="${x(i)}" y="${H - 5}" text-anchor="middle" font-size="7.5" font-weight="700" style="fill:var(--text-dim)">${t}</text>`; }).join('');
      return `<svg class="trend-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="UPS-B02-07 蓄电池 SOH 12 个月趋势：92% 降至 81%，预计 3 个月后低于 80% 阈值">
        ${grid}
        <line x1="${m.l}" x2="${W - m.r}" y1="${y(80)}" y2="${y(80)}" style="stroke:var(--red)" stroke-width="1.2" stroke-dasharray="4 3"/>
        <text x="${m.l + 4}" y="${y(80) + 10}" font-size="7.5" font-weight="800" style="fill:var(--red)">更换阈值 80%</text>
        <polyline class="draw" points="${pts}" fill="none" style="stroke:var(--orange)" stroke-width="2.2" stroke-linejoin="round"/>
        <polyline points="${ppts}" fill="none" style="stroke:var(--orange)" stroke-width="1.6" stroke-dasharray="3 3" opacity="0.7"/>
        <circle cx="${x(11)}" cy="${y(81)}" r="3.5" style="fill:var(--orange);stroke:var(--card-solid)" stroke-width="1.5"/>
        <text x="${x(11) - 4}" y="${y(81) + 13}" text-anchor="end" font-size="8" font-weight="900" style="fill:var(--text-title)">81%</text>
        ${labels}
      </svg>`;
    }
    function woDraft() {
      const S = C.S;
      if (S.woSubmitted) { toast('工单已提交', 'ph-info'); return; }
      if (!S.upsDiag) { upsDiagnose(); return; }
      if (S.woOpen) { toast('请在下方工单草案中审核', 'ph-hand-pointing'); return; }
      run(async (id) => {
        S.woOpen = true;
        const body = aiMsg('预测性维护专家', { text: '人工审核', cls: 'cyan' });
        await steps(body, '生成维护工单草案', [['整理风险设备与诊断依据', 'Ontology'], ['匹配检查项目与维护规程', '维护知识库'], ['推荐低负载维护窗口', '负载预测']], id);
        await stream(body, '维护工单草案已生成，请审核。**提交前不会进入维护流程。**', id);
        append(body, `<div class="card gold" data-hitl>
          <div class="card-head">
            <div><div class="card-title">维护工单草案 · WO-UPS-1209-01</div></div>
            <span class="pill gold">待审核</span>
          </div>
          <div class="card-body">
            <dl class="confirm-grid">
              <dt>设备</dt><dd>UPS-B02-07 / 电池组 BAT-B02-07</dd>
              <dt>风险等级</dt><dd>中 · 预测性维护（设备未故障）</dd>
              <dt>诊断依据</dt><dd>SOH 81%（6 个月 -11 pt）；内阻 +18%；浮充离散度 ±42 mV</dd>
              <dt>检查项目</dt><dd>单体内阻与电压测试 · 容量放电测试 · 连接件与温度检查</dd>
              <dt>建议措施</dt><dd>测试不达标则计划整组更换</dd>
              <dt>计划窗口</dt><dd>12/12 02:00–05:00 低负载时段，执行前确认 A 路正常</dd>
              <dt>执行</dt><dd>电气运维组</dd>
            </dl>
            <div class="human-note"><i class="ph-fill ph-user-check"></i>工单提交后进入维护流程；放电测试须在 A 路保障下执行</div>
          </div>
          <div class="card-foot">
            <button class="btn btn-primary" data-action="a-woSubmit"><i class="ph-bold ph-paper-plane-tilt"></i>确认提交工单</button>
            <button class="btn btn-ghost" data-action="a-woEdit"><i class="ph-bold ph-pencil-simple"></i>修改</button>
            <button class="btn btn-ghost" data-action="a-woCancel">取消</button>
          </div>
        </div>`);
      });
    }
    function woSubmit(btn) {
      const S = C.S;
      if (S.woSubmitted) return;
      run(async (id) => {
        S.woSubmitted = true;
        C.resolveAlert('ups-b02');
        const card = disableFoot(btn, '已提交');
        setPill(card, 'green', '已提交');
        const body = aiMsg('预测性维护专家');
        await typing(body, 600, id);
        C.setClock('09:34');
        receipt(body, '工单 <b>WO-UPS-1209-01</b> 已提交 · 进入维护流程（电气运维组）· 预测性维护专家将持续跟踪 SOH');
        toast('维护工单已提交');
        emit('aw5', '维护工单 WO-UPS-1209-01 已提交：UPS-B02-07 电池专项检测', 'green', {
          name: 'UPS-B02-07 电池老化风险诊断', kind: '报告', recipients: ['运维主管', '电气运维组'],
          summary: 'UPS-B02-07 运行正常、无告警，但蓄电池 SOH 近 6 个月由 92% 降至 81%，内阻 +18%。经 Ontology 关联，B 路后备时间约 11.2 min，低于 15 min 设计值。已生成并提交维护工单。',
          metrics: [['电池 SOH', '81%'], ['内阻变化', '+18%'], ['后备时间', '11.2 min'], ['工单', 'WO-UPS-1209-01']],
          chart: { type: 'line', title: '蓄电池 SOH（%）近 12 个月', labels: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'], values: [94, 94, 93.5, 93, 92.6, 92, 90.8, 89.2, 87.5, 85.6, 83.4, 81] },
          findings: ['设备尚未故障，AI 基于退化趋势提前识别风险。', '影响范围：B 路 UPS 输出母线 → R202 POD-03（32 柜）。', '工单经运维工程师审核后提交。'],
          sources: ['预测性维护模型', '电气单线图', '历史工单与巡检记录'],
        });
      });
    }

    // ---------- Lightbox for engineering drawings ----------
    function zoom(b) {
      let lb = document.getElementById('eeoLightbox');
      if (!lb) {
        lb = C.html(`<div class="eeo-lightbox" id="eeoLightbox" role="dialog" aria-label="工程资料预览"><figure><img alt=""><figcaption></figcaption></figure><button class="icon-btn" aria-label="关闭"><i class="ph ph-x"></i></button></div>`);
        lb.addEventListener('click', () => lb.classList.remove('is-open'));
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && lb.classList.contains('is-open')) { e.stopImmediatePropagation(); lb.classList.remove('is-open'); } }, true);
        document.getElementById('eeo').appendChild(lb);
      }
      lb.querySelector('img').src = b.dataset.src;
      lb.querySelector('img').alt = b.dataset.title;
      lb.querySelector('figcaption').textContent = `${b.dataset.title} · 附件原图`;
      lb.classList.add('is-open');
    }

    return {
      agentLine: '数字员工团队在线',
      placeholder: '描述数据中心场景构建、扩容评估或运维排查需求…',
      fresh, greet, chips, route,
      boot: (ms) => setTimeout(() => { const S = C.S; if (window.EEOChat?.scenario() === 'aidc' && !S.alertShown && !S.pendingPush) pushIncident(); }, ms),
      actions: {
        'a-build': () => { if (C.S.pendingPush) C.clearPush(); C.ask(PROMPTS.build); },
        'a-expand': () => { if (C.S.pendingPush) C.clearPush(); C.ask(PROMPTS.expand); },
        'a-incident': () => (C.S.alertShown ? diagnose() : (C.S.pendingPush ? C.openChat() : run((id) => renderIncident(id, false)))),
        'a-ups': () => (C.S.upsPushed ? C.ask(PROMPTS.upsWhy) : run((id) => renderUps(id, false))),
        'a-diag': () => diagnose(),
        'a-dispatch': () => dispatchConfirm(),
        'a-dispatchSend': (b) => dispatchSend(b),
        'a-dispatchCancel': (b) => { C.S.dispatchOpen = false; disableFoot(b, '已取消'); toast('已取消派发', 'ph-info'); },
        'a-field': () => C.ask(PROMPTS.field),
        'a-submitLead': (b) => submitLead(b),
        'a-etap': (b) => etap(b),
        'a-etapReport': (b) => { const d = b.closest('.card').querySelector('.etap-detail'); d.hidden = !d.hidden; b.innerHTML = d.hidden ? '<i class="ph-bold ph-file-text"></i>查看仿真报告' : '<i class="ph-bold ph-caret-up"></i>收起仿真报告'; C.scrollTo(d); },
        'a-brief': () => toast('决策简报已生成：R304 可承接 240 kW，前置复核 UPS-A03-03', 'ph-presentation-chart'),
        'a-upsWhy': () => C.ask(PROMPTS.upsWhy),
        'a-upsLater': () => toast('已设置：明日 09:00 再次提醒', 'ph-clock'),
        'a-wo': () => woDraft(),
        'a-woSubmit': (b) => woSubmit(b),
        'a-woEdit': () => toast('工单字段可在此直接编辑', 'ph-pencil-simple'),
        'a-woCancel': (b) => { C.S.woOpen = false; disableFoot(b, '已取消'); toast('已取消，工单保留为草稿', 'ph-info'); },
        'a-openCockpit': () => toast('已在 EEO 中打开 10 MW 园区驾驶舱', 'ph-cube'),
        'a-saveTask': (b) => { disableFoot(b, '已保存'); toast('已保存为「数据中心场景构建师」任务', 'ph-floppy-disk'); emit('aw1', '驾驶舱构建流程已保存为可复用任务', 'green'); },
        'a-studioInc': () => window.AgentStudio?.openWorker('aw2', 'aidc'), // docks left of the chat
        'a-download': (b) => toast(`已生成 ${b.dataset.file}`, 'ph-download-simple'),
        'a-zoom': (b) => zoom(b),
      },
    };
  };
})();
