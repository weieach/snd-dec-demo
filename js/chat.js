/* ==========================================================
   AI 助手（悬浮对话面板）· 场景随顶栏 SEMI / AIDC 切换
   SEMI（本文件）：厂务经理 · Flow #1
   AIDC（js/chat-aidc.js）：新建驾驶舱 · 扩容仿真 · 液冷异常 · UPS 预警
   Runs on top of Agent Studio (js/agent-studio.js): shares its theme and
   toasts via window.AgentStudio, and reports actions back through the
   `eeo:event` window event so they appear in the Studio feed and outputs.
   SEMI flow: 0 晨报推送 · 1 领导汇报要点 · 2 能评电量报表 · 3 隐患整改复查 · 4 晚报汇总
   Each scenario owns its own state + thread; switching stashes the other.
   界面与数据为演示示意，非实际运行数据
   ========================================================== */
(() => {
  'use strict';

  // ---------- Demo data (PDF p.11–14) ----------
  const DATA = {
    depts: [
      { name: '水课', text: '纯水、废水系统运行稳定，水质达标' },
      { name: '电课', text: '供电稳定，值班工程师交接报告已确认' },
      { name: '气化课', text: '特气侦测无异常，大宗气体压力正常' },
      { name: '机械课', text: '冷冻机、洁净室温湿度运行正常' },
    ],
    energy: [
      { dept: '水课', nov: 1820, oct: 1765 },
      { dept: '电课', nov: 2460, oct: 2512 },
      { dept: '气化课', nov: 1135, oct: 1098 },
      { dept: '机械课', nov: 3905, oct: 3870 },
    ],
    hazards: [
      { code: 'H-01', text: '特气柜排风压差偏低', status: 'pending', label: '已整改 · 待验收' },
      { code: 'H-02', text: '化学品库洗眼器水压不足', status: 'closed', label: '已关闭' },
      { code: 'H-03', text: '危废暂存区标识缺失', status: 'due', label: '整改中 · 今日到期' },
      { code: 'H-04', text: '配电室消防通道堆物', status: 'evidence', label: '证据不足 · 待核查' },
    ],
  };
  const HZ_STATUS = {
    closed: { name: '已关闭', color: 'var(--green)', pill: 'green' },
    pending: { name: '已整改 · 待验收', color: 'var(--orange)', pill: 'orange' },
    due: { name: '整改中 · 今日到期', color: 'var(--red)', pill: 'red' },
    evidence: { name: '证据不足 · 待核查', color: 'var(--accent-gold)', pill: 'gold' },
  };
  const BEAT_CLOCK = ['08:20', '09:30', '10:30', '11:30', '17:20'];
  const PROMPTS = {
    1: '帮我准备 9:30 领导汇报的要点',
    2: '帮我生成 11 月全厂分科室用电量报表，与 10 月做环比，发给能源管理组。',
    3: '昨天登记的安全隐患现在整改得怎么样了？哪些还需要我跟进？',
  };

  // ---------- State ----------
  const fresh = () => ({
    open: false, wide: false, busy: false,
    beats: [false, false, false, false, false],
    todos: [
      { id: 't1', time: '09:00', text: '发送能评报表', done: false, beat: 2, doneAt: '' },
      { id: 't2', time: '10:00', text: '检查前日隐患整改', done: false, beat: 3, doneAt: '' },
    ],
    subscribed: false,
    report: { period: '2026-11', to: '能源管理组', sent: false },
    hazardNotified: false,
    pendingPush: null,
    clock: '08:20',
  });
  let S = fresh();
  let runId = 0; // invalidates async work on reset / scenario switch
  let SCN = 'semi';            // active scenario, follows Agent Studio's SEMI / AIDC toggle
  const SCENARIOS = {};        // id -> scenario module (greet, chips, route, beats, actions…)
  const stash = {};            // id -> { S, nodes } for the scenario not on screen
  const SC = () => SCENARIOS[SCN];
  // SEMI has two personas (Agent Studio user chip): 厂务经理 → 'semi', 电课经理 → 'semi-elec'
  let semiPersona = 'semi';
  const scnFor = (scn) => (scn === 'semi' ? semiPersona : scn);

  // ---------- DOM ----------
  const $ = (id) => document.getElementById(id);
  const thread = $('thread'), chat = $('chat'), fab = $('fab'), input = $('input');
  const chipsEl = $('chips'), todoStrip = $('todoStrip'), todoItems = $('todoItems');

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => n.toLocaleString('en-US');
  const pct = (a, b) => ((a - b) / b) * 100;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const html = (str) => { const t = document.createElement('template'); t.innerHTML = str.trim(); return t.content.firstElementChild; };
  const guard = (id) => { if (id !== runId) throw new Error('reset'); };

  // ---------- Clock ----------
  function setClock(t) {
    S.clock = t;
  }

  // ---------- Toast ----------
  function toast(text, icon = 'ph-check-circle') {
    window.AgentStudio?.toast(esc(text), 'green', icon.replace(/^ph-/, ''));
  }
  // Tell Agent Studio what happened so it lands in the activity feed / outputs
  const emit = (type, detail = {}) => window.dispatchEvent(new CustomEvent('eeo:event', { detail: { type, time: S.clock, ...detail } }));

  // ---------- Panel open / close ----------
  function openChat() {
    if (S.open) return;
    window.AgentStudio?.closePicks?.(); // header dropdowns give way to the chat
    S.open = true;
    document.body.classList.add('eeo-chat-open');
    chat.hidden = false;
    chat.classList.remove('is-leaving'); chat.classList.add('is-entering');
    fab.classList.add('is-open'); fab.setAttribute('aria-expanded', 'true');
    $('fabPeek').hidden = true; $('fabBadge').hidden = true;
    setTimeout(() => chat.classList.remove('is-entering'), 450);
    if (S.pendingPush) { const p = S.pendingPush; S.pendingPush = null; p(); }
    else if (!thread.children.length) greet();
    setTimeout(() => input.focus({ preventScroll: true }), 300);
  }
  function closeChat() {
    if (!S.open) return;
    S.open = false;
    document.body.classList.remove('eeo-chat-open');
    closeDock();
    chat.classList.add('is-leaving');
    fab.classList.remove('is-open'); fab.setAttribute('aria-expanded', 'false');
    closePopover();
    setTimeout(() => { if (!S.open) chat.hidden = true; chat.classList.remove('is-leaving'); }, 280);
  }

  // Proactive push: badge + peek if closed, straight into thread if open
  function push(peekTitle, peekText, render) {
    if (S.open) { render(); return; }
    S.pendingPush = render;
    $('peekTitle').textContent = peekTitle;
    $('peekText').textContent = peekText;
    $('fabPeek').hidden = false;
    $('fabBadge').hidden = false;
  }

  // ---------- Thread primitives ----------
  function scrollTo(node) {
    requestAnimationFrame(() => {
      const tall = node && node.offsetHeight > thread.clientHeight * 0.75;
      thread.scrollTop = tall
        ? thread.scrollTop + node.getBoundingClientRect().top - thread.getBoundingClientRect().top - 10
        : thread.scrollHeight;
    });
  }
  function addUser(text) {
    const m = html(`<div class="msg msg-user"><div class="bubble-user">${esc(text)}</div></div>`);
    thread.appendChild(m); scrollTo(m);
    return m;
  }
  // Relative to the demo day (12/09): today shows the time only, then 昨天 / 前天, else the date
  const DEMO_DAY = new Date(2026, 11, 9);
  function relTime(md, hm) {
    const [mo, d] = md.split('/').map(Number);
    const days = Math.round((DEMO_DAY - new Date(2026, mo - 1, d)) / 864e5);
    return days === 0 ? hm : days === 1 ? `昨天 ${hm}` : days === 2 ? `前天 ${hm}` : `${md} ${hm}`;
  }
  function aiMsg(meta = 'EEO AI Chat', tag = '') {
    // Only automatic pushes carry a tag next to the sender line
    tag = tag?.text === '自动推送' ? { text: '自动推送' } : '';
    // A time code in the sender line ("经理助理 · 12/09 08:20") moves below the message
    const tm = /^(.*?)\s*·\s*(\d{2}\/\d{2}) (\d{2}:\d{2})$/.exec(meta);
    if (tm) meta = tm[1];
    const when = tm && relTime(tm[2], tm[3]);
    const m = html(`<div class="msg msg-ai">
      <span class="msg-avatar"><i class="ph-fill ph-sparkle"></i></span>
      <div class="msg-body"><div class="msg-meta">${meta}${tag ? ` <span class="tag ${tag.cls || ''}">${tag.text}</span>` : ''}</div>${tm ? `<div class="msg-time">${when}</div>` : ''}</div>
    </div>`);
    thread.appendChild(m); scrollTo(m);
    return m.querySelector('.msg-body');
  }
  function append(body, node) {
    const n = typeof node === 'string' ? html(node) : node;
    body.appendChild(n); scrollTo(n);
    mountCharts(n);
    markExpandable(n);
    if (n.matches?.('[data-alert]')) renderStatus();
    return n;
  }

  // ---------- Header status: 空闲 / 执行中… / N 条预警 ----------
  // Warning cards carry data-alert; a scenario marks one resolved with resolveAlert(key).
  // When more than one state applies (busy while a warning is open), the line flips between them.
  let statusKey = '', statusFlip = 0, statusTimer = 0;
  const activeAlerts = () => [...thread.querySelectorAll('[data-alert]:not([data-alert-done])')];
  function renderStatus() {
    const n = activeAlerts().length;
    const states = [];
    if (S.busy) states.push(['run', '执行中…']);
    if (n) states.push(['warn', `${n} 条预警（点击定位）`]);
    if (!states.length) states.push(['idle', '空闲']);
    clearInterval(statusTimer);
    if (states.length > 1) statusTimer = setInterval(() => { statusFlip++; paintStatus(states); }, 2800);
    paintStatus(states);
  }
  function paintStatus(states) {
    const [kind, text] = states[statusFlip % states.length];
    const el = $('chatStatus');
    if (!el || statusKey === kind + text) return;
    statusKey = kind + text;
    el.className = `chat-status is-${kind}`;
    el.title = kind === 'warn' ? '查看预警' : '';
    el.innerHTML = `<span class="cs-dot"></span><span class="cs-text">${text}</span>`;
  }
  function resolveAlert(key) {
    thread.querySelectorAll(`[data-alert="${key}"]`).forEach((c) => c.setAttribute('data-alert-done', ''));
    renderStatus();
  }
  function goToAlert() {
    const card = activeAlerts().pop();
    if (!card) return;
    // Land on the message that carries the card (its sender line and text), not the card itself
    const anchor = card.closest('.msg') || card;
    thread.scrollTop += anchor.getBoundingClientRect().top - thread.getBoundingClientRect().top - 10;
    card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash');
  }
  async function typing(body, ms, id) {
    const t = append(body, '<div class="typing"><i></i><i></i><i></i></div>');
    await sleep(ms); t.remove(); guard(id);
  }
  // Typewriter (~16ms/char); **bold** supported
  async function stream(body, text, id) {
    const p = append(body, '<div class="ai-text is-streaming"></div>');
    const plain = text.replace(/\*\*/g, '');
    for (let i = 1; i <= plain.length; i += 2) {
      p.textContent = plain.slice(0, i);
      await sleep(16); guard(id);
      if (i % 24 === 1) thread.scrollTop = thread.scrollHeight;
    }
    p.classList.remove('is-streaming');
    p.innerHTML = esc(text).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    return p;
  }
  // Working steps with timer
  async function steps(body, title, list, id) {
    const card = append(body, `<div class="steps">
      <div class="steps-head"><span>${title}</span><span class="timer"><i class="ph ph-clock"></i><span>工作中… (0.0s)</span></span></div>
      ${list.map((s) => `<div class="step"><span class="s-icon"></span><span>${s[0]}</span></div>`).join('')}
      <div class="steps-bar"><i></i></div>
    </div>`);
    const rows = card.querySelectorAll('.step'), timer = card.querySelector('.timer span'), bar = card.querySelector('.steps-bar i');
    const t0 = performance.now();
    const tick = setInterval(() => { timer.textContent = `工作中… (${((performance.now() - t0) / 1000).toFixed(1)}s)`; }, 100);
    try {
      for (let i = 0; i < rows.length; i++) {
        rows[i].classList.add('is-active');
        await sleep(520 + Math.random() * 380); guard(id);
        rows[i].classList.replace('is-active', 'is-done');
        rows[i].querySelector('.s-icon').innerHTML = '<i class="ph-bold ph-check"></i>';
        bar.style.width = `${((i + 1) / rows.length) * 100}%`;
      }
    } finally { clearInterval(tick); }
    card.classList.add('is-done');
    card.querySelector('.timer').innerHTML = `<span>用时 ${((performance.now() - t0) / 1000).toFixed(1)}s</span>`;
  }
  function receipt(body, text, kind = '') {
    const icon = kind === 'warn' ? 'ph-warning-circle' : kind === 'info' ? 'ph-info' : 'ph-check-circle';
    return append(body, `<div class="receipt ${kind}"><i class="ph-fill ${icon}"></i><span>${text}</span></div>`);
  }

  // Busy wrapper: one beat at a time; abandoned on reset
  async function run(fn) {
    if (S.busy) { toast('助手正在处理上一项，请稍候', 'ph-hourglass'); return; }
    S.busy = true; setBusy(true);
    const id = runId;
    try { await fn(id); }
    catch (e) { if (e.message !== 'reset') console.error(e); }
    finally { if (id === runId) { S.busy = false; setBusy(false); renderChips(); } }
  }
  function setBusy(b) {
    renderStatus();
    $('sendBtn').disabled = b;
    chipsEl.style.opacity = b ? 0.45 : 1;
    chipsEl.style.pointerEvents = b ? 'none' : '';
  }

  // ---------- Todo strip ----------
  function renderTodos(flashId) {
    if (!todoStrip) return;
    todoStrip.hidden = SCN !== 'semi' || !S.beats[0];
    if (todoStrip.hidden) return;
    todoItems.innerHTML = S.todos.map((t) => `
      <button class="todo-item ${t.done ? 'is-done' : ''} ${t.id === flashId ? 'flash' : ''}" data-action="todo" data-beat="${t.beat}">
        <i class="${t.done ? 'ph-fill ph-check-circle' : 'ph ph-circle-dashed'}" style="color:var(${t.done ? '--green' : '--orange'})"></i>
        <span class="t-time">${t.time}</span><span class="t-text">${t.text}</span>
        <span class="t-state">${t.done ? '已完成' : '待处理'}</span>
      </button>`).join('');
    const n = S.todos.filter((t) => t.done).length;
    $('todoCount').textContent = `${n}/${S.todos.length}`;
    $('todoBar').style.width = `${(n / S.todos.length) * 100}%`;
  }
  function completeTodo(id) {
    const t = S.todos.find((x) => x.id === id);
    if (!t || t.done) return;
    t.done = true; t.doneAt = S.clock;
    renderTodos(id);
  }

  // ---------- Chips ----------
  function semiChips() {
    const c = [];
    if (!S.beats[0]) c.push(['查看今日晨报', 'ph-sun-horizon', 'ask0']);
    else {
      if (!S.beats[1]) c.push(['准备领导汇报要点', 'ph-presentation-chart', 'ask1']);
      if (!S.todos[0].done) c.push(['生成 11 月能评电量报表', 'ph-chart-bar', 'ask2']);
      if (!S.todos[1].done) c.push(['检查前日隐患整改', 'ph-shield-check', 'ask3']);
      if (S.todos.every((t) => t.done) && !S.beats[4]) c.push(['预览今日晚报汇总', 'ph-moon-stars', 'beat4']);
      c.push(['今天还有哪些待办？', 'ph-list-checks', 'askTodos']);
      if (S.beats[1] && S.beats[2] && S.beats[3]) c.push(['重新查看晨报', 'ph-sun-horizon', 'ask0']);
    }
    return c;
  }
  function renderChips() {
    const c = SC().chips();
    chipsEl.innerHTML = c.map((x, i) => `<button class="chip ${i === 0 ? 'next' : ''}" data-action="${x[2]}"><i class="ph ${x[1]}"></i>${x[0]}</button>`).join('');
  }
  // Header copy + composer placeholder come from the active scenario
  function renderChrome() {
    const sc = SC();
    input.placeholder = sc.placeholder;
    renderChips(); renderTodos(); renderPins(); renderStatus();
  }

  // ---------- Composer ----------
  async function ask(text) {
    if (S.busy) { toast('助手正在处理上一项，请稍候', 'ph-hourglass'); return; }
    const id = runId;
    openChat();
    while (S.busy) { await sleep(120); if (id !== runId) return; } // e.g. a queued push just rendered
    input.value = '';
    for (let i = 1; i <= text.length; i++) {
      input.value = text.slice(0, i);
      await sleep(22);
      if (id !== runId) return;
    }
    await sleep(160);
    send();
  }
  function send() {
    const text = input.value.trim();
    if (!text || S.busy) return;
    input.value = '';
    addUser(text);
    route(text);
  }
  function route(text) { return SC().route(text); }
  function semiRoute(text) {
    if (/报表|用电|电量|能评/.test(text)) {
      const hasPeriod = /\d+\s*月|上月|本月|上个月|周期/.test(text);
      return hasPeriod ? beatReport() : clarifyReport();
    }
    if (/隐患|整改|安全/.test(text)) return beatHazard();
    if (/汇报|领导|驾驶舱|看板/.test(text)) return beatBrief();
    if (/晚报|日终|收尾/.test(text)) return run((id) => renderEvening(id, false));
    if (/晨报|日报|运行|早上|今天.*(怎么样|情况)/.test(text)) return run((id) => renderMorning(id, false));
    if (/待办|计划|安排|还有/.test(text)) return answerTodos();
    return fallback();
  }

  // ==========================================================
  // Beat 0 · 08:20 厂务运行晨报（经理助理自动推送）
  // ==========================================================
  function pushMorning() {
    setClock('08:20');
    push('经理助理 · 08:20', '今日厂务运行日报已生成：整体正常，今日待办 2 项已排程。', () => run((id) => renderMorning(id, true)));
    emit('morning-brief');
  }
  function greet() { SC().greet(); }
  function semiGreet() {
    const body = aiMsg('EEO AI Chat');
    append(body, `<div class="ai-text">你好，我是 EEO AI 助手。可以用一句话查询厂务数据、生成报表、跟踪隐患整改。<br>今天 08:20 的厂务运行日报即将由<b>经理助理</b>推送。</div>`);
  }
  async function renderMorning(id, proactive) {
    const existing = thread.querySelector('[data-report="morning"]');
    if (existing) {
      if (docked !== existing) openDock(existing);
      return;
    }
    S.beats[0] = true;
    const body = aiMsg(proactive ? '经理助理 · 12/09 08:20' : '经理助理', { text: proactive ? '自动推送' : '厂务运行日报' });
    await typing(body, 650, id);
    await stream(body, '早上好！过去 12 小时厂务运行日报已生成：**四科室整体正常**，无告警、无新增工单；今日 **2 项重点待办**已为你排程。', id);
    const card = append(body, `
      <div class="card" data-report="morning" data-dock-only data-dock-icon="ph-sun-horizon" hidden>
        <div class="card-head">
          <div>
            <div class="card-title">厂务运行日报</div>
            <div class="card-sub">12/09 08:20</div>
          </div>
        </div>
        <div class="card-body">
          <p class="card-lead">过去 12 小时（20:00–08:00）四科室运行平稳，无告警、无新增工单，废水与废气排放达标。全厂用电 236 MWh，环比下降 1.2%。目前仍有 2 项隐患未闭环，其中危废暂存区标识整改今日到期；今日 2 项重点待办已排程，14:45 另有一项承包商高风险作业需现场监督。</p>
          <div class="kpis four">
            ${kpi('cyan', 'ph-bell-simple', '告警 / 工单', '0 / 0', '过去 12 小时 · 无新增工单')}
            ${kpi('orange', 'ph-warning', '未闭环隐患', '2', '1 项今日到期', true)}
            ${kpi('purple', 'ph-lightning', '全厂用电', '236<small>MWh</small>', '环比 <span class="down">-1.2%</span>')}
            ${kpi('green', 'ph-leaf', '环保排放', '达标', '废水 / 废气在线监测', true)}
          </div>
          <div class="block flat">
            <div class="block-title"><i class="ph-fill ph-list-checks"></i>今日重点待办</div>
            <div class="todo-list">
              <button class="todo-row entry" data-action="ask2"><span class="prio high">高</span><span class="tr-main"><b>09:00</b> 发送能评报表<span class="tr-sub">AI Chat 生成用电量报表</span></span><i class="ph-bold ph-caret-right entry-go"></i></button>
              <button class="todo-row entry" data-action="ask3"><span class="prio high">高</span><span class="tr-main"><b>10:00</b> 检查前日隐患整改<span class="tr-sub">AI Chat 查询整改进度</span></span><i class="ph-bold ph-caret-right entry-go"></i></button>
              <button class="todo-row entry" data-action="note-tip" data-tip="14:45 高风险作业监督 · 已设置开工前 15 分钟提醒"><span class="prio mid">中</span><span class="tr-main"><b>14:45</b> 高风险作业监督<span class="tr-sub">承包商作业 · 现场人工</span></span><i class="ph-bold ph-caret-right entry-go"></i></button>
            </div>
          </div>
          <div class="block flat">
            <div class="block-title"><i class="ph-fill ph-eye"></i>今日关注</div>
            <div class="watch-list">
              <button class="entry" data-action="ask3"><span class="dot dot-orange"></span>危废暂存区标识整改今日到期<i class="ph-bold ph-caret-right entry-go"></i></button>
              <button class="entry" data-action="note-tip" data-tip="13:30 跨部门风险评审 · 已加入日程提醒"><span class="dot dot-cyan"></span>13:30 跨部门风险评审<i class="ph-bold ph-caret-right entry-go"></i></button>
              <button class="entry" data-action="note-tip" data-tip="已开启雷雨预警跟踪，预警升级时第一时间提醒你"><span class="dot dot-gold"></span>午后雷雨预警，关注排水与防雷<i class="ph-bold ph-caret-right entry-go"></i></button>
            </div>
          </div>
        </div>
        <div class="card-foot">
          <button class="btn btn-primary" data-action="ask2"><i class="ph-bold ph-chart-bar"></i>生成能评报表</button>
          <button class="btn btn-secondary" data-action="ask3"><i class="ph-bold ph-shield-check"></i>检查隐患整改</button>
          <button class="btn btn-ghost" data-action="subscribe" ${S.subscribed ? 'disabled' : ''}><i class="ph-bold ph-bell-ringing"></i>${S.subscribed ? '已订阅日终汇总' : '订阅日终汇总'}</button>
          
        </div>
      </div>`);
    append(body, '<button class="btn btn-ghost" data-action="pin" data-pin="morning"><i class="ph ph-sun-horizon"></i>查看晨报</button>');
    renderTodos();
    renderPins();
    if (S.open) openDock(card);
  }
  // Reports pinned under the chat header once generated: one click opens them, even mid-run
  function renderPins() {
    const strip = $('pinStrip');
    // Only reports the user has opened and then closed: never shown while the panel is up
    const reports = [...thread.querySelectorAll('[data-report][data-dock-only][data-seen]')].filter((c) => c !== docked);
    const was = strip.hidden;
    strip.hidden = !reports.length;
    if (was && !strip.hidden) { strip.classList.remove('is-in'); void strip.offsetWidth; strip.classList.add('is-in'); }
    strip.innerHTML = reports.map((c) => `<button class="pin-pill" data-action="pin" data-pin="${c.dataset.report}">
      <i class="ph ${c.dataset.dockIcon || 'ph-file-text'}"></i>${c.querySelector('.card-title')?.textContent || '报告'}<span>${c.querySelector(':scope > .card-head .card-sub')?.textContent.split(' ').pop() || ''}</span></button>`).join('');
  }
  // Download pill: pick the format from a small menu
  const dlPick = (name) => `<details class="dl-pick"><summary class="btn btn-ghost"><i class="ph-bold ph-download-simple"></i>下载<i class="ph-bold ph-caret-down dl-caret"></i></summary>
    <div class="dl-menu"><button data-action="download" data-file="${name}.xlsx"><i class="ph-bold ph-microsoft-excel-logo"></i>Excel</button><button data-action="download" data-file="${name}.pdf"><i class="ph-bold ph-file-pdf"></i>PDF</button></div></details>`;
  function kpi(color, icon, label, value, sub, colored = false) {
    return `<div class="kpi ${color}">
      <div class="kpi-label"><i class="ph-fill ${icon}"></i>${label}</div>
      <div class="kpi-value ${colored ? 'ok' : ''}">${value}</div>
      <div class="kpi-sub">${sub}</div></div>`;
  }

  // ==========================================================
  // Beat 1 · 09:30 领导汇报要点（交给宿主页面 3D 驾驶舱）
  // ==========================================================
  function beatBrief() {
    run(async (id) => {
      setClock('09:30');
      S.beats[1] = true;
      const body = aiMsg('EEO AI Chat', { text: '领导汇报', cls: 'cyan' });
      await steps(body, '准备汇报材料', [
        ['汇总四科室关键指标', 'EEO 运营看板'],
        ['关联 3D 驾驶舱视角', '数字孪生'],
        ['生成汇报提纲', '经理助理'],
      ], id);
      await stream(body, '汇报材料已就绪：**3D 驾驶舱看全局，运营看板讲细节**。以下为今日汇报要点，可直接在驾驶舱中逐级下钻讲解。', id);
      append(body, `
        <div class="card cyan">
          <div class="card-head">
            <div>
              <div class="card-kicker"><i class="ph-fill ph-presentation-chart"></i>领导汇报 · 厂务运营全貌</div>
              <div class="card-title">全厂运行平稳 · 四科室指标可视、可追溯</div>
              <div class="card-sub">指标取自一体化运营管理平台</div>
            </div>
            <span class="pill cyan">09:30 汇报</span>
          </div>
          <div class="card-body">
            <div class="brief-grid">
              <div class="gauge-box">
                <div class="g-label">EHS 综合指数</div>
                <div data-chart="gauge" data-value="98.5"></div>
              </div>
              <div class="kpis" style="grid-template-columns:1fr 1fr">
                ${kpi('green', 'ph-lightning', '电 & 能源', '28.6<small>MWh</small>', '环比 <span class="down">-2.8%</span>')}
                ${kpi('cyan', 'ph-drop', '水课 · 总用水量', '12,580<small>m³</small>', '取水 12,000 m³/d')}
                ${kpi('purple', 'ph-wind', '气化课', '1,248<small>Nm³</small>', '环比 <span class="up">+3.1%</span>')}
                ${kpi('orange', 'ph-gear-six', '机械课 · 设备', '1,320<small>台</small>', '综合指标 98.1%')}
              </div>
            </div>
            <div class="grid-2">
              <div class="meter"><div class="meter-top"><span>水平衡 · 重复利用率</span><b>66.7%</b></div><div class="meter-track"><i class="cyan" data-w="66.7"></i></div></div>
              <div class="meter"><div class="meter-top"><span>机械课 · 设备综合指标</span><b>98.1%</b></div><div class="meter-track"><i data-w="98.1"></i></div></div>
            </div>
            <div class="block">
              <div class="block-title"><i class="ph-fill ph-microphone-stage"></i>汇报提纲</div>
              <div class="talk">
                <div><span class="n">1</span>3D 驾驶舱逐级下钻：厂区 → 建筑 → 房间，空间与指标联动</div>
                <div><span class="n">2</span>同屏呈现 EHS、电、水、气、机械关键指标；告警列表一键定位到建筑与设备</div>
                <div><span class="n">3</span>结论：全厂运行平稳；告警与待办一屏跟踪，无需会前人工汇总 PPT</div>
              </div>
            </div>
          </div>
          <div class="card-foot">
            <button class="btn btn-primary" data-action="cockpit"><i class="ph-bold ph-cube"></i>在 3D 驾驶舱中打开</button>
            <button class="btn btn-ghost" data-action="dashboard"><i class="ph-bold ph-squares-four"></i>运营看板</button>
            <button class="btn btn-ghost" data-action="copy-brief"><i class="ph-bold ph-copy"></i>复制提纲</button>
            
          </div>
        </div>`);
      emit('brief-ready');
    });
  }

  // ==========================================================
  // Beat 2 · 10:30 AI Chat 生成能评电量报表（待办 1）
  // ==========================================================
  function clarifyReport() {
    run(async (id) => {
      const body = aiMsg('EEO AI Chat', { text: '待办 1 · 能评报表' });
      await typing(body, 600, id);
      await stream(body, '收到。为按能评口径出表，请先确认**统计周期**：', id);
      append(body, `<div class="card-foot" style="border:1px solid var(--line);border-radius:12px">
        <button class="btn btn-primary" data-action="ask2"><i class="ph-bold ph-calendar-check"></i>2026-11（上月 · 完整自然月）</button>
        <button class="btn btn-ghost" data-action="period-insufficient"><i class="ph-bold ph-calendar-dots"></i>2026-12（本月至今）</button>
      </div>`);
    });
  }
  function beatReport() {
    run(async (id) => {
      setClock('10:30');
      S.beats[2] = true;
      const body = aiMsg('EEO AI Chat', { text: '待办 1 · 发送能评报表' });
      await typing(body, 500, id);
      await steps(body, '生成能评报表', [
        ['识别周期 / 对象 / 指标', '意图识别'],
        ['查询授权范围内用电数据', 'EEO 用电数据'],
        ['按能评口径计算环比', '能评口径'],
        ['生成报表与图表', '报表渲染'],
      ], id);
      const tot = DATA.energy.reduce((a, d) => ({ nov: a.nov + d.nov, oct: a.oct + d.oct }), { nov: 0, oct: 0 });
      const top = DATA.energy.reduce((a, d) => (d.nov > a.nov ? d : a));
      await stream(body, `报表已生成：11 月全厂用电 **${fmt(tot.nov)} MWh**，环比 **+${pct(tot.nov, tot.oct).toFixed(1)}%**；电课下降 2.1%，气化课增幅最大（+3.4%）。`, id);
      append(body, `
        <div class="card">
          <div class="card-head">
            <div>
              <div class="card-kicker"><i class="ph-fill ph-file-xls"></i>能评报表 · 预览</div>
              <div class="card-title">2026 年 11 月全厂分科室用电量报表</div>
            </div>
          </div>
          <div class="card-body">
            <div class="kpis">
              ${kpi('green', 'ph-lightning', '11 月合计', `${fmt(tot.nov)}<small>MWh</small>`, `10 月 ${fmt(tot.oct)} MWh`)}
              ${kpi('orange', 'ph-trend-up', '环比', `+${pct(tot.nov, tot.oct).toFixed(1)}%`, `+${fmt(tot.nov - tot.oct)} MWh`)}
              ${kpi('purple', 'ph-gear-six', '用电最大', top.dept, `占比 ${((top.nov / tot.nov) * 100).toFixed(1)}%`)}
            </div>
            <div class="block">
              <div class="chart-top">
                <div class="block-title" style="margin:0"><i class="ph-fill ph-chart-bar"></i>分科室用电量对比</div>
                <div class="chart-legend"><span><i style="background:var(--chart-base)"></i>10 月</span><span><i style="background:var(--green)"></i>11 月</span></div>
              </div>
              <div class="chart-wrap" data-chart="bars"></div>
              <div class="chart-note">数据来源 EEO 计量（授权范围）</div>
            </div>
            <table class="tbl" data-table="energy">
              <thead><tr><th>科室</th><th class="num">11月 (MWh)</th><th class="num">10月 (MWh)</th><th class="num">环比</th></tr></thead>
              <tbody>${DATA.energy.map((d, i) => { const p = pct(d.nov, d.oct); return `<tr data-i="${i}"><td class="code">${d.dept}</td><td class="num">${fmt(d.nov)}</td><td class="num">${fmt(d.oct)}</td><td class="num"><span class="delta ${p >= 0 ? 'up' : 'down'}">${p >= 0 ? '+' : ''}${p.toFixed(1)}%</span></td></tr>`; }).join('')}</tbody>
              <tfoot><tr><td>合计</td><td class="num">${fmt(tot.nov)}</td><td class="num">${fmt(tot.oct)}</td><td class="num">+${pct(tot.nov, tot.oct).toFixed(1)}%</td></tr></tfoot>
            </table>
          </div>
          <div class="card-foot">
            ${dlPick('11月分科室用电量报表')}
            <button class="btn btn-primary" data-action="mail"><i class="ph-bold ph-envelope-simple"></i>邮件发送</button>
            
          </div>
        </div>`);
    });
  }
  function recogChips() {
    return `<div class="recog">
      <button class="rchip" data-action="edit-chip" data-key="period"><span class="rk">周期</span><span data-v="period">${S.report.period}</span><i class="ph ph-pencil-simple"></i></button>
      <button class="rchip" data-action="edit-chip" data-key="fixed"><span class="rk">对比</span>2026-10</button>
      <button class="rchip" data-action="edit-chip" data-key="fixed"><span class="rk">范围</span>全厂 · 按科室</button>
      <button class="rchip" data-action="edit-chip" data-key="fixed"><span class="rk">指标</span>用电量、环比</button>
      <button class="rchip" data-action="edit-chip" data-key="to"><span class="rk">接收</span><span data-v="to">${S.report.to}</span><i class="ph ph-pencil-simple"></i></button>
    </div>`;
  }
  function mailConfirm() {
    if (S.mailOpen) { toast('请在下方确认卡片中操作', 'ph-hand-pointing'); return; }
    run(async (id) => {
      S.mailOpen = true;
      const body = aiMsg('EEO AI Chat', { text: '人工确认', cls: 'cyan' });
      await typing(body, 500, id);
      await stream(body, '邮件已代拟，请确认收件人与内容。**未经你确认不会发送。**', id);
      const tot = DATA.energy.reduce((a, d) => a + d.nov, 0);
      append(body, `
        <div class="card gold" data-hitl data-card="mail">
          <div class="card-head">
            <div>
              <div class="card-title">发送能评报表</div>
            </div>
            <span class="pill gold">待确认</span>
          </div>
          <div class="card-body">
            <dl class="confirm-grid">
              <dt>收件人</dt><dd data-v="to">${S.report.to}</dd>
              <dt>抄送</dt><dd>厂务经理（本人）</dd>
              <dt>主题</dt><dd>【能评】2026 年 11 月全厂分科室用电量报表</dd>
              <dt>附件</dt><dd><span class="file-chip"><i class="ph-fill ph-microsoft-excel-logo"></i>11月分科室用电量报表.xlsx <small>24 KB</small></span></dd>
            </dl>
            <div class="mail-preview">各位好：<br>附件为 2026 年 11 月全厂分科室用电量报表（能评口径）。合计 ${fmt(tot)} MWh，环比 +0.8%；电课环比 -2.1%，气化课 +3.4% 为主要增量。请查收。<br><span style="color:var(--text-dim)">—— 经理助理代拟</span></div>
            <div class="human-note"><i class="ph-fill ph-user-check"></i>发送属于对外操作，需厂务经理确认</div>
          </div>
          <div class="card-foot">
            <button class="btn btn-primary" data-action="mail-send"><i class="ph-bold ph-paper-plane-tilt"></i>确认发送</button>
            <button class="btn btn-ghost" data-action="mail-edit"><i class="ph-bold ph-pencil-simple"></i>修改正文</button>
            <button class="btn btn-ghost" data-action="mail-cancel">取消</button>
          </div>
        </div>`);
    });
  }
  function mailSend(btn) {
    if (S.report.sent) return;
    run(async (id) => {
      S.report.sent = true;
      const card = btn.closest('.card');
      card.querySelectorAll('.card-foot .btn').forEach((b) => (b.disabled = true));
      btn.disabled = false; btn.classList.add('is-done'); btn.innerHTML = '<i class="ph-bold ph-check"></i>已发送';
      card.querySelector('.pill').className = 'pill green'; card.querySelector('.pill').textContent = '已发送';
      const body = aiMsg('EEO AI Chat');
      await typing(body, 700, id);
      setClock('10:42');
      receipt(body, `已发送至 <b>${esc(S.report.to)}</b>（邮件附 Excel）· 10:42 · <b>待办 1 已更新为完成</b>`);
      completeTodo('t1');
      toast('能评报表已发送 · 待办 1 已完成');
      const tot = DATA.energy.reduce((a, r) => a + r.nov, 0), prev = DATA.energy.reduce((a, r) => a + r.oct, 0);
      emit('report-sent', { to: S.report.to, rows: DATA.energy, total: fmt(tot), delta: `${pct(tot, prev) >= 0 ? '+' : ''}${pct(tot, prev).toFixed(1)}%` });
    });
  }

  // ==========================================================
  // Beat 3 · 11:30 AI Chat 检查前日隐患整改（待办 2）
  // ==========================================================
  function beatHazard() {
    run(async (id) => {
      setClock('11:30');
      S.beats[3] = true;
      const body = aiMsg('EEO AI Chat', { text: '待办 2 · 隐患整改复查' });
      await steps(body, '查询隐患整改进度', [
        ['确定日期与权限范围', '12/07 · EHS 权限'],
        ['查询隐患记录', '隐患台账'],
        ['关联整改工单、照片与检测记录', '工单 · 附件'],
        ['按规则识别整改状态', '验收规则'],
      ], id);
      await stream(body, '12/07 共登记隐患 **4 项**：已关闭 1 · 待验收 1 · **需跟进 2**。H-03 今日到期，H-04 缺少整改证据。', id);
      const counts = Object.keys(HZ_STATUS).map((k) => ({ k, n: DATA.hazards.filter((h) => h.status === k).length }));
      append(body, `
        <div class="card orange">
          <div class="card-head">
            <div>
              <div class="card-kicker"><i class="ph-fill ph-shield-warning"></i>隐患整改复查 · 12/07 登记</div>
              <div class="card-title">已关闭 1 · 待验收 1 · 需跟进 2</div>
              <div class="card-sub">关联整改工单、照片与检测记录 · 按验收规则识别状态</div>
            </div>
            <span class="pill red">需跟进 2</span>
          </div>
          <div class="card-body">
            <div class="block status-viz">
              <div data-chart="donut"></div>
              <div class="status-legend">
                ${counts.map((c) => `<div class="sl-row" data-status="${c.k}"><span class="sw" style="background:${HZ_STATUS[c.k].color}"></span><span>${HZ_STATUS[c.k].name}</span><b>${c.n}</b></div>`).join('')}
              </div>
            </div>
            <table class="tbl" data-table="hazard">
              <thead><tr><th>编号</th><th>隐患描述</th><th>整改状态</th></tr></thead>
              <tbody>${DATA.hazards.map((h) => `<tr data-status="${h.status}"><td class="code">${h.code}</td><td>${h.text}</td><td><span class="pill ${HZ_STATUS[h.status].pill}">${h.label}</span></td></tr>`).join('')}</tbody>
            </table>
          </div>
          <div class="card-foot">
            <button class="btn btn-primary" data-action="evidence"><i class="ph-bold ph-camera"></i>查看整改证据</button>
            <button class="btn btn-secondary" data-action="notify"><i class="ph-bold ph-bell-ringing"></i>通知责任人跟进</button>
            <span class="card-note">检查完成 ≠ 隐患关闭</span>
          </div>
        </div>`);
    });
  }
  function showEvidence() {
    run(async (id) => {
      const body = aiMsg('EEO AI Chat', { text: '整改证据', cls: 'cyan' });
      await steps(body, '调取整改证据', [['读取工单与附件', '工单系统'], ['核对照片与检测记录', '证据规则']], id);
      const row = (code, title, pillCls, pillText, items, thumbs) => `
        <div class="evi-row">
          <span class="code">${code}</span>
          <div>
            <div class="evi-title"><span>${title}</span><span class="pill ${pillCls}">${pillText}</span></div>
            <div class="evi-items">${items.map(([k, t]) => `<span class="evi-item ${k}"><i class="ph-fill ${k === 'ok' ? 'ph-check-circle' : k === 'miss' ? 'ph-x-circle' : 'ph-clock'}"></i>${t}</span>`).join('')}</div>
            <div class="thumbs">${thumbs.map((m) => `<span class="thumb ${m ? '' : 'missing'}"><i class="ph ${m ? 'ph-image' : 'ph-image-broken'}"></i></span>`).join('')}</div>
          </div>
        </div>`;
      append(body, `
        <div class="card cyan">
          <div class="card-head">
            <div>
              <div class="card-kicker"><i class="ph-fill ph-folder-open"></i>证据链 · 工单 / 照片 / 检测记录</div>
              <div class="card-title">整改证据核对</div>
              <div class="card-sub">缺失证据如实标记，不代替授权人员验收</div>
            </div>
          </div>
          <div class="card-body">
            <div class="evi">
              ${row('H-01', '特气柜排风压差偏低', 'orange', '待验收', [['ok', '整改工单'], ['ok', '现场照片 ×2'], ['ok', '压差复测记录'], ['wait', '验收签字 · 待 EHS 授权人']], [1, 1])}
              ${row('H-02', '化学品库洗眼器水压不足', 'green', '已关闭', [['ok', '整改工单'], ['ok', '现场照片'], ['ok', '水压检测'], ['ok', '验收签字']], [1])}
              ${row('H-03', '危废暂存区标识缺失', 'red', '今日到期', [['ok', '整改工单'], ['wait', '整改中'], ['miss', '完成照片 未上传']], [0])}
              ${row('H-04', '配电室消防通道堆物', 'gold', '证据不足', [['ok', '整改工单'], ['miss', '清理后照片 未上传'], ['miss', '现场复核 未记录']], [0, 0])}
            </div>
          </div>
          <div class="card-foot">
            <button class="btn btn-primary" data-action="notify"><i class="ph-bold ph-bell-ringing"></i>通知责任人跟进</button>
            
          </div>
        </div>`);
      await stream(body, 'H-04 工单显示已处理，但缺少清理后照片与现场复核记录，按规则判定为**证据不足 · 待核查**，不视为已整改。', id);
    });
  }
  function notifyConfirm() {
    if (S.hazardNotified) { toast('已通知过责任人', 'ph-info'); return; }
    if (S.notifyOpen) { toast('请在下方确认卡片中操作', 'ph-hand-pointing'); return; }
    run(async (id) => {
      S.notifyOpen = true;
      const body = aiMsg('EEO AI Chat', { text: '人工确认', cls: 'cyan' });
      await typing(body, 500, id);
      append(body, `
        <div class="card gold" data-hitl>
          <div class="card-head">
            <div>
              <div class="card-title">通知责任人跟进 · 2 项</div>
            </div>
            <span class="pill gold">待确认</span>
          </div>
          <div class="card-body">
            <div class="evi">
              <div class="evi-row"><span class="code">H-03</span><div><div class="evi-title"><span>危废暂存区标识缺失</span><span class="pill red">今日到期</span></div>
                <div class="evi-items"><span class="evi-item"><i class="ph-fill ph-user"></i>EHS 科 · 危废管理责任人</span><span class="evi-item"><i class="ph-fill ph-target"></i>17:00 前完成整改并上传照片</span></div></div></div>
              <div class="evi-row"><span class="code">H-04</span><div><div class="evi-title"><span>配电室消防通道堆物</span><span class="pill gold">证据不足</span></div>
                <div class="evi-items"><span class="evi-item"><i class="ph-fill ph-user"></i>电课 · 配电室责任人</span><span class="evi-item"><i class="ph-fill ph-target"></i>补充清理照片并现场复核</span></div></div></div>
            </div>
            <div class="human-note"><i class="ph-fill ph-info"></i>通知不改变隐患状态；销项需授权人员验收签字</div>
          </div>
          <div class="card-foot">
            <button class="btn btn-primary" data-action="notify-send"><i class="ph-bold ph-paper-plane-tilt"></i>确认通知</button>
            <button class="btn btn-ghost" data-action="notify-cancel">取消</button>
          </div>
        </div>`);
    });
  }
  function notifySend(btn) {
    if (S.hazardNotified) return;
    run(async (id) => {
      S.hazardNotified = true;
      const card = btn.closest('.card');
      card.querySelectorAll('.card-foot .btn').forEach((b) => (b.disabled = true));
      btn.disabled = false; btn.classList.add('is-done'); btn.innerHTML = '<i class="ph-bold ph-check"></i>已通知';
      card.querySelector('.pill').className = 'pill green'; card.querySelector('.pill').textContent = '已通知';
      const body = aiMsg('EEO AI Chat');
      await typing(body, 650, id);
      setClock('11:46');
      receipt(body, '已通知 2 位责任人，H-03 / H-04 标记为<b>跟进中</b>；隐患状态保持不变', 'info');
      await sleep(500); guard(id);
      receipt(body, '<b>检查完成，待办 2 已更新</b>；未关闭隐患继续跟踪，不自动销项');
      completeTodo('t2');
      toast('隐患复查完成 · 待办 2 已完成');
      emit('hazard-notified');
    });
  }

  // ==========================================================
  // Beat 4 · 17:20 晚报汇总（chip「预览今日晚报汇总」）
  // ==========================================================
  async function renderEvening(id, proactive) {
    if (!S.beats[0]) { S.beats[0] = true; renderTodos(); }
    S.beats[4] = true;
    const done = S.todos.filter((t) => t.done).length;
    const body = aiMsg(proactive ? '经理助理 · 12/09 17:20' : '经理助理', { text: proactive ? '自动推送' : '晚报汇总' });
    await typing(body, 650, id);
    await stream(body, `今日晚报汇总：厂务运行平稳，**${done}/${S.todos.length}** 项重点待办已完成；${S.hazardNotified ? '2 项隐患仍在跟踪。' : '仍有事项待处理，已顺延至明日计划。'}`, id);
    const t1 = S.todos[0], t2 = S.todos[1];
    const item = (ok, title, sub) => `<div class="todo-row"><i class="ph-fill ${ok ? 'ph-check-circle' : 'ph-clock-countdown'}" style="color:var(${ok ? '--green' : '--orange'});font-size:15px;margin-top:1px"></i><span class="tr-main">${title}<span class="tr-sub">${sub}</span></span></div>`;
    append(body, `
      <div class="card">
        <div class="card-head">
          <div>
            <div class="card-kicker"><i class="ph-fill ph-moon-stars"></i>经理助理 · 晚报汇总</div>
            <div class="card-title">12/09 厂务运行日终汇总</div>
            <div class="card-sub">17:20 推送 · 明日计划已预排</div>
          </div>
          <span class="pill ${done === 2 ? 'green' : 'orange'}">${done === 2 ? '待办全部完成' : `待办 ${done}/2`}</span>
        </div>
        <div class="card-body">
          <div class="block eve-grid">
            <div data-chart="ring" data-value="${done}" data-total="${S.todos.length}"></div>
            <div class="todo-list">
              ${item(t1.done, t1.done ? '能评报表已发送' : '发送能评报表', t1.done ? `${esc(S.report.to)} · ${t1.doneAt}` : '未完成 · 顺延至明日 09:00')}
              ${item(t2.done, '前日隐患整改复查', t2.done ? `${t2.doneAt} 完成 · H-03 / H-04 继续跟踪` : '未完成 · 顺延至明日 10:00')}
              ${item(true, '14:45 高风险作业监督', '人工 · 现场完成')}
            </div>
          </div>
          <div class="grid-2 stack-narrow">
            <div class="block">
              <div class="block-title"><i class="ph-fill ph-calendar-plus"></i>明日预排</div>
              <div class="todo-list">
                <div class="todo-row"><span class="prio mid">推</span><span class="tr-main"><b>08:20</b> 厂务运行晨报</span></div>
                <div class="todo-row"><span class="prio high">高</span><span class="tr-main"><b>09:00</b> 复核 H-03 / H-04 整改结果</span></div>
                <div class="todo-row"><span class="prio mid">中</span><span class="tr-main"><b>10:00</b> 月度能评基线复核</span></div>
              </div>
            </div>
            <div class="block">
              <div class="block-title"><i class="ph-fill ph-shield-check"></i>夜间值守</div>
              <div class="watch-list">
                <div><span class="dot dot-green"></span>经理助理夜间监控已开启</div>
                <div><span class="dot dot-cyan"></span>异常即时推送 · 重大事件升级</div>
                <div><span class="dot dot-gold"></span>雷雨预警持续关注排水与防雷</div>
              </div>
            </div>
          </div>
        </div>
        <div class="card-foot">
          <button class="btn btn-primary" data-action="confirm-plan"><i class="ph-bold ph-check"></i>确认明日计划</button>
          <button class="btn btn-ghost" data-action="adjust-plan"><i class="ph-bold ph-sliders-horizontal"></i>调整</button>
          
        </div>
      </div>`);
  }

  // ---------- Misc answers ----------
  function answerTodos() {
    run(async (id) => {
      const body = aiMsg('经理助理');
      await typing(body, 500, id);
      const left = S.todos.filter((t) => !t.done);
      if (!S.beats[0]) { await stream(body, '今日待办将在 08:20 晨报中推送。', id); return; }
      await stream(body, left.length ? `今日还有 **${left.length} 项**重点待办：${left.map((t) => `${t.time} ${t.text}`).join('；')}。另有 14:45 高风险作业监督（现场人工）。` : '今日 2 项重点待办均已完成 ✓ 剩余 14:45 高风险作业监督为现场人工事项。', id);
    });
  }
  function fallback() {
    run(async (id) => {
      const body = aiMsg('EEO AI Chat');
      await typing(body, 500, id);
      await stream(body, '这个问题暂不在我的授权范围内。你可以试试：生成用电量报表、检查隐患整改、准备领导汇报要点，或查看今日待办。', id);
    });
  }

  // ==========================================================
  // Charts (SVG, sized to container, re-render on resize)
  // ==========================================================
  const chartRO = new ResizeObserver((entries) => entries.forEach((e) => drawChart(e.target)));
  function mountCharts(root) {
    root.querySelectorAll?.('[data-chart]').forEach((c) => { drawChart(c); chartRO.observe(c); });
    root.querySelectorAll?.('.meter-track i[data-w]').forEach((i) => requestAnimationFrame(() => setTimeout(() => (i.style.width = i.dataset.w + '%'), 60)));
    wireTables(root);
  }
  function drawChart(c) {
    const kind = c.dataset.chart;
    if (kind !== 'bars') { // fixed-size marks: draw once
      if (c.dataset.drawn) return;
      c.dataset.drawn = '1';
    } else {
      const w = c.clientWidth;
      if (!w || c.dataset.w === String(w)) return;
      c.dataset.w = w;
    }
    const w = c.clientWidth;
    if (kind === 'bars') drawBars(c, w);
    if (kind === 'donut') drawDonut(c);
    if (kind === 'gauge') drawGauge(c, +c.dataset.value);
    if (kind === 'ring') drawRing(c, +c.dataset.value, +c.dataset.total);
  }
  const roundTop = (x, y, w, h, r) => {
    r = Math.min(r, h, w / 2);
    return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
  };
  function drawBars(c, W) {
    const H = 182, m = { l: 40, r: 6, t: 22, b: 24 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b, max = 4000;
    const band = iw / DATA.energy.length, bw = Math.min(20, band / 3.2), gap = 2;
    const y = (v) => m.t + ih - (v / max) * ih;
    let s = `<svg width="${W}" height="${H}" role="img" aria-label="分科室 10 月与 11 月用电量对比柱状图（MWh）">`;
    s += `<text x="${m.l - 8}" y="9" text-anchor="end" font-size="10" font-weight="800" style="fill:var(--text-dim)">MWh</text>`;
    for (let v = 0; v <= max; v += 1000) {
      s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}" style="stroke:var(--chart-grid)" stroke-width="1"/>`;
      s += `<text x="${m.l - 8}" y="${y(v) + 3.5}" text-anchor="end" font-size="10" font-weight="700" style="fill:var(--text-dim)">${fmt(v)}</text>`;
    }
    DATA.energy.forEach((d, i) => {
      const cx = m.l + band * i + band / 2;
      const x1 = cx - bw - gap / 2, x2 = cx + gap / 2;
      s += `<g class="bar-g" data-i="${i}">`;
      s += `<path class="bar" d="${roundTop(x1, y(d.oct), bw, ih + m.t - y(d.oct), 4)}" style="fill:var(--chart-base);transition:opacity .16s"/>`;
      s += `<path class="bar" d="${roundTop(x2, y(d.nov), bw, ih + m.t - y(d.nov), 4)}" style="fill:var(--green);transition:opacity .16s"/>`;
      s += `<text x="${x2 + bw / 2}" y="${y(d.nov) - 5}" text-anchor="middle" font-size="10" font-weight="800" style="fill:var(--text-secondary)">${fmt(d.nov)}</text>`;
      s += `<text x="${cx}" y="${H - 7}" text-anchor="middle" font-size="11" font-weight="800" style="fill:var(--text-secondary)">${d.dept}</text>`;
      s += `<rect class="bar-hit" x="${m.l + band * i}" y="${m.t}" width="${band}" height="${ih}" fill="transparent"/>`;
      s += `</g>`;
    });
    s += `</svg><div class="tooltip" style="opacity:0"></div>`;
    c.innerHTML = s;
    const tip = c.querySelector('.tooltip');
    const table = c.closest('.card')?.querySelector('[data-table="energy"]');
    c.querySelectorAll('.bar-g').forEach((g) => {
      const i = +g.dataset.i, d = DATA.energy[i], p = pct(d.nov, d.oct);
      g.addEventListener('mouseenter', () => {
        c.querySelectorAll('.bar-g').forEach((o) => o.querySelectorAll('.bar').forEach((b) => (b.style.opacity = o === g ? 1 : 0.35)));
        tip.innerHTML = `<b>${d.dept}</b><div class="tt-row"><span class="tt-sw" style="background:var(--green)"></span>11 月 <b>${fmt(d.nov)}</b> MWh</div><div class="tt-row"><span class="tt-sw" style="background:var(--chart-base)"></span>10 月 <b>${fmt(d.oct)}</b> MWh</div><div>环比 <b>${p >= 0 ? '+' : ''}${p.toFixed(1)}%</b></div>`;
        tip.style.left = `${m.l + band * i + band / 2}px`; tip.style.top = `${y(Math.max(d.nov, d.oct))}px`; tip.style.opacity = 1;
        table?.querySelectorAll('tbody tr').forEach((r) => r.classList.toggle('is-hl', +r.dataset.i === i));
      });
      g.addEventListener('mouseleave', () => {
        c.querySelectorAll('.bar').forEach((b) => (b.style.opacity = 1));
        tip.style.opacity = 0;
        table?.querySelectorAll('tbody tr').forEach((r) => r.classList.remove('is-hl'));
      });
    });
  }
  function arcPath(cx, cy, r0, r1, a0, a1) {
    const p = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const [x0, y0] = p(r1, a0), [x1, y1] = p(r1, a1), [x2, y2] = p(r0, a1), [x3, y3] = p(r0, a0);
    return `M${x0},${y0}A${r1},${r1} 0 ${large} 1 ${x1},${y1}L${x2},${y2}A${r0},${r0} 0 ${large} 0 ${x3},${y3}Z`;
  }
  function drawDonut(c) {
    const size = 112, cx = 56, cy = 56, r1 = 52, r0 = 37, total = DATA.hazards.length;
    const gapA = 0.05;
    let a = -Math.PI / 2, s = `<svg width="${size}" height="${size}" role="img" aria-label="隐患整改状态分布">`;
    DATA.hazards.forEach((h) => {
      const span = (Math.PI * 2) / total;
      s += `<path class="seg-arc" data-status="${h.status}" d="${arcPath(cx, cy, r0, r1, a + gapA / 2, a + span - gapA / 2)}" style="fill:${HZ_STATUS[h.status].color};transition:opacity .16s"><title>${h.code} ${HZ_STATUS[h.status].name}</title></path>`;
      a += span;
    });
    s += `<text x="${cx}" y="${cy + 3}" text-anchor="middle" font-size="24" font-weight="900" style="fill:var(--text-title)">${total}</text>`;
    s += `<text x="${cx}" y="${cy + 19}" text-anchor="middle" font-size="10" font-weight="800" style="fill:var(--text-secondary)">项隐患</text></svg>`;
    c.innerHTML = s;
    const card = c.closest('.card');
    const hl = (st) => {
      card.querySelectorAll('.seg-arc').forEach((p) => (p.style.opacity = !st || p.dataset.status === st ? 1 : 0.3));
      card.querySelectorAll('.sl-row').forEach((r) => r.classList.toggle('is-hl', r.dataset.status === st));
      card.querySelectorAll('[data-table="hazard"] tbody tr').forEach((r) => r.classList.toggle('is-hl', r.dataset.status === st));
    };
    card.querySelectorAll('.seg-arc, .sl-row, [data-table="hazard"] tbody tr').forEach((n) => {
      n.addEventListener('mouseenter', () => hl(n.dataset.status));
      n.addEventListener('mouseleave', () => hl(null));
    });
  }
  function drawGauge(c, v) {
    const W = 116, H = 70, cx = 58, cy = 62, r = 46, L = Math.PI * r;
    c.innerHTML = `<svg width="${W}" height="${H + 6}" role="img" aria-label="EHS 综合指数 ${v}">
      <path d="M${cx - r},${cy} A${r},${r} 0 0 1 ${cx + r},${cy}" fill="none" stroke-width="10" stroke-linecap="round" style="stroke:var(--surface-3)"/>
      <path class="g-fill" d="M${cx - r},${cy} A${r},${r} 0 0 1 ${cx + r},${cy}" fill="none" stroke-width="10" stroke-linecap="round" style="stroke:var(--green);stroke-dasharray:${L};stroke-dashoffset:${L};transition:stroke-dashoffset 1.4s cubic-bezier(.22,1,.36,1)"/>
      <text x="${cx}" y="${cy - 6}" text-anchor="middle" font-size="22" font-weight="900" style="fill:var(--text-title)">${v}</text>
      <text x="${cx}" y="${cy + 10}" text-anchor="middle" font-size="9" font-weight="800" style="fill:var(--text-dim)">/ 100</text></svg>`;
    requestAnimationFrame(() => setTimeout(() => (c.querySelector('.g-fill').style.strokeDashoffset = L * (1 - v / 100)), 60));
  }
  function drawRing(c, v, total) {
    const size = 96, r = 38, C = 2 * Math.PI * r, f = total ? v / total : 0;
    c.innerHTML = `<svg width="${size}" height="${size}" role="img" aria-label="待办完成 ${v}/${total}">
      <circle cx="48" cy="48" r="${r}" fill="none" stroke-width="9" style="stroke:var(--surface-3)"/>
      <circle class="r-fill" cx="48" cy="48" r="${r}" fill="none" stroke-width="9" stroke-linecap="round" transform="rotate(-90 48 48)" style="stroke:var(${f === 1 ? '--green' : '--orange'});stroke-dasharray:${C};stroke-dashoffset:${C};transition:stroke-dashoffset 1.2s cubic-bezier(.22,1,.36,1)"/>
      <text x="48" y="52" text-anchor="middle" font-size="20" font-weight="900" style="fill:var(--text-title)">${v}/${total}</text>
      <text x="48" y="66" text-anchor="middle" font-size="9" font-weight="800" style="fill:var(--text-dim)">待办完成</text></svg>`;
    requestAnimationFrame(() => setTimeout(() => (c.querySelector('.r-fill').style.strokeDashoffset = C * (1 - f)), 60));
  }
  function wireTables(root) {
    root.querySelectorAll?.('[data-table="energy"] tbody tr').forEach((r) => {
      const card = r.closest('.card');
      r.addEventListener('mouseenter', () => card.querySelectorAll('.bar-g').forEach((g) => g.querySelectorAll('.bar').forEach((b) => (b.style.opacity = g.dataset.i === r.dataset.i ? 1 : 0.35))));
      r.addEventListener('mouseleave', () => card.querySelectorAll('.bar').forEach((b) => (b.style.opacity = 1)));
    });
  }

  // ==========================================================
  // Docked expanded view: click a result card → it opens in a panel
  // docked to the left of the chat. The panel shows a live clone: it
  // re-renders when the source card changes, and its buttons act on the
  // source card, so both views stay in step.
  // ==========================================================
  const eeoRoot = $('eeo'), dock = $('dock'), dockBody = $('dockBody'), dockFoot = $('dockFoot');
  let docked = null, dockMO = null, dockTimer = 0;
  // Result cards only: not human-in-the-loop prompts or bare action cards
  const isExpandable = (c) => !!c.closest('#thread') && !!c.querySelector(':scope > .card-body')
    && !c.matches('[data-await], [data-hitl]');
  function markExpandable(n) {
    const list = n.matches?.('.card') ? [n] : [...(n.querySelectorAll?.('.card') || [])];
    list.forEach((c) => {
      if (c.classList.contains('is-expandable') || !isExpandable(c)) return;
      c.classList.add('is-expandable');
      const head = c.querySelector(':scope > .card-head');
      if (!head) return;
      const end = html('<div class="card-head-end"></div>');
      const pill = head.querySelector(':scope > .pill');
      if (pill) end.appendChild(pill);
      end.insertAdjacentHTML('beforeend', '<button class="card-expand" data-action="dock" title="展开查看" aria-label="在侧边面板中展开"><i class="ph-bold ph-arrows-out-simple"></i></button>');
      head.appendChild(end);
    });
  }
  const srcButtons = () => [...docked.querySelectorAll('[data-action]:not(.card-expand)')];
  function renderDock(first) {
    if (!docked) return;
    const top = first ? 0 : dockBody.scrollTop;
    const opened = first ? [] : [...dockBody.querySelectorAll('details')].map((d) => d.open);
    const clone = docked.cloneNode(true);
    clone.classList.remove('is-docked', 'is-expandable', 'flash');
    clone.classList.add('is-dock-clone');
    if (!first) clone.classList.add('no-anim');
    clone.querySelector('.card-expand')?.remove();
    // Charts are drawn for their container: redraw at the dock's width
    clone.querySelectorAll('[data-chart]').forEach((c) => { c.innerHTML = ''; delete c.dataset.drawn; delete c.dataset.w; });
    const standalone = docked.hasAttribute('data-dock-only');
    dock.classList.toggle('is-report', standalone);
    dockBody.classList.toggle('no-anim', !first);
    if (standalone) {
      // The dock supplies the report shell and title; render its sections directly.
      clone.querySelector('.card-kicker')?.remove();
      clone.querySelector('.card-title')?.remove();
      clone.querySelector(':scope > .card-head .card-sub')?.remove();
      // Nothing left in the head once the dock header has its text: drop it
      const head = clone.querySelector(':scope > .card-head');
      if (head && !head.textContent.trim()) head.remove();
      // Actions sit in a footer pinned to the bottom of the panel, outside the scroller.
      const foot = clone.querySelector(':scope > .card-foot');
      dockFoot.replaceChildren(...(foot ? [foot] : []));
      dockBody.replaceChildren(...clone.childNodes);
    } else { dockFoot.replaceChildren(); dockBody.replaceChildren(clone); }
    dockFoot.hidden = !dockFoot.childElementCount;
    dockBody.querySelectorAll('details').forEach((d, i) => { if (opened[i]) d.open = true; });
    $('dockKicker').innerHTML = docked.querySelector('.card-kicker')?.innerHTML || '';
    $('dockTitle').textContent = docked.querySelector('.card-title')?.textContent || '详情';
    const mark = $('dockMark'), ic = standalone && docked.dataset.dockIcon;
    mark.hidden = !ic; mark.innerHTML = ic ? `<i class="ph-fill ${ic}"></i>` : '';
    $('dockSub').textContent = standalone ? (docked.querySelector(':scope > .card-head .card-sub')?.textContent || '') : '';
    mountCharts(dockBody);
    dockBody.scrollTop = top;
  }
  // Reports open in the dock panel; any other result card floats on its own (see floatCard)
  function openDock(card) {
    if (!card) return;
    if (card.hasAttribute('data-dock-only')) openReport(card); else floatCard(card);
  }
  function closeDock() { closeReport(); closeFloats(); }
  function openReport(card) {
    if (docked === card) { closeReport(); return; }
    closeFloats();
    // The slot holds one panel: an open Studio drawer gives way to the card
    if (document.body.classList.contains('has-drawer')) window.AgentStudio?.closeDrawer?.();
    docked?.classList.remove('is-docked');
    docked = card;
    card.classList.add('is-docked');
    card.dataset.seen = '';
    renderDock(true);
    dockMO?.disconnect();
    dockMO = new MutationObserver((list) => {
      // ignore chart redraws / tooltips inside the source card
      const real = list.some((m) => { const el = m.target.nodeType === 1 ? m.target : m.target.parentElement; return el && !el.closest('[data-chart]'); });
      if (!real) return;
      clearTimeout(dockTimer);
      dockTimer = setTimeout(() => renderDock(false), 120);
    });
    dockMO.observe(card, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'disabled'] });
    if (dock.hidden) {
      dock.hidden = false;
      dock.classList.remove('is-leaving'); dock.classList.add('is-entering');
      setTimeout(() => dock.classList.remove('is-entering'), 420);
    }
    eeoRoot.classList.add('has-dock');
    renderPins();
  }
  function closeReport() {
    if (!docked && dock.hidden) return;
    clearTimeout(dockTimer);
    dockMO?.disconnect(); dockMO = null;
    docked?.classList.remove('is-docked');
    docked = null;
    if (!floats.length) eeoRoot.classList.remove('has-dock');
    renderPins();
    dock.classList.add('is-leaving');
    setTimeout(() => { if (!docked) { dock.hidden = true; dockBody.replaceChildren(); dockFoot.replaceChildren(); } dock.classList.remove('is-leaving'); }, 240);
  }

  // ---------- Floating cards ----------
  // An expanded result card is shown by itself beside the chat (no outer panel), its
  // expand button turned into "exit fullscreen". Up to two at once; a third replaces the
  // oldest. When they don't fit the chat panel's height, both share it and scroll.
  const stackEl = $('dockStack');
  let floats = []; // { src, el, mo, timer }
  const realMutation = (list) => list.some((m) => { const el = m.target.nodeType === 1 ? m.target : m.target.parentElement; return el && !el.closest('[data-chart]'); });
  function renderFloat(f, first) {
    const old = f.el.firstElementChild;
    const top = old ? old.scrollTop : 0;
    const opened = old ? [...old.querySelectorAll('details')].map((d) => d.open) : [];
    const clone = f.src.cloneNode(true);
    clone.classList.remove('is-docked', 'is-expandable', 'flash');
    clone.classList.add('is-float');
    if (!first) clone.classList.add('no-anim');
    clone.querySelectorAll('[data-chart]').forEach((c) => { c.innerHTML = ''; delete c.dataset.drawn; delete c.dataset.w; });
    const ex = clone.querySelector('.card-expand');
    if (ex) { ex.dataset.action = 'float-close'; ex.title = '退出全屏'; ex.setAttribute('aria-label', '退出全屏'); ex.innerHTML = '<i class="ph-bold ph-arrows-in-simple"></i>'; }
    clone.querySelectorAll('details').forEach((d, i) => { if (i < opened.length) d.open = opened[i]; });
    f.el.replaceChildren(clone);
    mountCharts(clone);
    clone.scrollTop = top;
    fitStack();
  }
  function floatCard(card) {
    if (floats.some((f) => f.src === card)) { closeFloat(card); return; }
    closeReport();
    if (document.body.classList.contains('has-drawer')) window.AgentStudio?.closeDrawer?.();
    if (floats.length >= 2) closeFloat(floats[0].src);
    const f = { src: card, el: html('<div class="float-slot is-entering"></div>'), mo: null, timer: 0 };
    floats.push(f);
    stackEl.appendChild(f.el);
    setTimeout(() => f.el.classList.remove('is-entering'), 420);
    card.classList.add('is-docked');
    stackEl.hidden = false;
    eeoRoot.classList.add('has-dock');
    renderFloat(f, true);
    f.mo = new MutationObserver((list) => {
      if (!realMutation(list)) return;
      clearTimeout(f.timer);
      f.timer = setTimeout(() => renderFloat(f, false), 120);
    });
    f.mo.observe(card, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'disabled'] });
  }
  function closeFloat(card) {
    const f = floats.find((x) => x.src === card);
    if (!f) return;
    clearTimeout(f.timer); f.mo?.disconnect();
    card.classList.remove('is-docked');
    floats = floats.filter((x) => x !== f);
    f.el.remove();
    if (!floats.length) { stackEl.hidden = true; if (!docked) eeoRoot.classList.remove('has-dock'); }
    fitStack();
  }
  function closeFloats() { [...floats].forEach((f) => closeFloat(f.src)); }
  // Natural height when the cards fit the chat panel's height; otherwise both fill it and scroll
  function fitStack() {
    stackEl.classList.remove('is-fill');
    if (!floats.length) return;
    const need = floats.reduce((h, f) => h + f.el.scrollHeight, 0) + 10 * (floats.length - 1);
    stackEl.classList.toggle('is-fill', need > stackEl.clientHeight + 1);
  }
  window.addEventListener('resize', () => fitStack());
  // Buttons in a floating card act on its source card (same order, minus the expand button)
  stackEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-action]');
    if (!b) return;
    e.stopPropagation();
    const slot = b.closest('.float-slot');
    const f = floats.find((x) => x.el === slot);
    if (!f) return;
    if (b.dataset.action === 'float-close') { closeFloat(f.src); return; }
    const i = [...slot.querySelectorAll('[data-action]:not([data-action="float-close"])')].indexOf(b);
    const src = [...f.src.querySelectorAll('[data-action]:not(.card-expand)')][i];
    b.closest('details.dl-pick')?.removeAttribute('open');
    if (src && !src.disabled) src.click();
  });

  function locateDocked() {
    if (!docked) return;
    thread.scrollTop += docked.getBoundingClientRect().top - thread.getBoundingClientRect().top - 10;
    docked.classList.remove('flash'); void docked.offsetWidth; docked.classList.add('flash');
  }
  // Buttons in the clone act on the source card (same order, minus the expand button)
  const onDockClick = (e) => {
    const b = e.target.closest('[data-action]');
    if (!b || !docked) return;
    e.stopPropagation();
    const i = [...dockBody.querySelectorAll('[data-action]'), ...dockFoot.querySelectorAll('[data-action]')].indexOf(b);
    const src = srcButtons()[i];
    b.closest('details.dl-pick')?.removeAttribute('open');
    if (src && !src.disabled) src.click();
  };
  dockBody.addEventListener('click', onDockClick);
  dockFoot.addEventListener('click', onDockClick);

  // ---------- Recognition chip popover ----------
  let popEl = null;
  function closePopover() { popEl?.remove(); popEl = null; }
  function openPopover(chip) {
    closePopover();
    const key = chip.dataset.key;
    let opts;
    if (key === 'period') opts = [['2026-11', '上月 · 完整自然月', 'period:2026-11'], ['2026-12', '本月至今', 'period-insufficient']];
    else if (key === 'to') opts = [['能源管理组', '默认', 'to:能源管理组'], ['能源管理组、厂长办公室', '增加抄报', 'to:能源管理组、厂长办公室']];
    else { toast('该条件由能评模板固定', 'ph-lock-simple'); return; }
    const cur = key === 'period' ? S.report.period : S.report.to;
    popEl = html(`<div class="popover">${opts.map((o) => `<button data-action="pick" data-pick="${o[2]}" class="${o[0] === cur ? 'is-current' : ''}">${o[0]}<small>${o[0] === cur ? '当前' : o[1]}</small></button>`).join('')}</div>`);
    document.body.appendChild(popEl);
    const r = chip.getBoundingClientRect();
    popEl.style.position = 'fixed';
    popEl.style.left = `${Math.min(r.left, window.innerWidth - 230)}px`;
    popEl.style.top = `${r.bottom + 6}px`;
    popEl.style.zIndex = 90;
  }
  function pick(v) {
    closePopover();
    if (v === 'period-insufficient') {
      run(async (id) => {
        const body = aiMsg('EEO AI Chat');
        await typing(body, 500, id);
        receipt(body, '2026-12 为本月至今（截至 12/09），能评口径要求<b>完整自然月</b>，当前数据不足以生成正式报表；不会补造缺失数据。已保留 <b>2026-11</b> 条件。', 'warn');
      });
      return;
    }
    const [k, val] = v.split(':');
    if (k === 'period') { toast('周期未变更'); return; }
    if (k === 'to' && val !== S.report.to) {
      S.report.to = val;
      document.querySelectorAll('[data-v="to"]').forEach((n) => { n.textContent = val; n.closest('.rchip')?.classList.add('changed'); });
      run(async (id) => {
        const body = aiMsg('EEO AI Chat');
        await typing(body, 400, id);
        receipt(body, `接收对象已更新为 <b>${esc(val)}</b>，发送前会再次请你确认。`, 'info');
      });
    }
  }

  // ---------- Reset ----------
  function clearPush() {
    S.pendingPush = null;
    $('fabPeek').hidden = true; $('fabBadge').hidden = true;
  }
  function freshFor(sc) { return { ...sc.fresh(), open: S.open, wide: S.wide }; }
  function reset() {
    runId++;
    closeDock();
    S = freshFor(SC());
    thread.innerHTML = '';
    closePopover();
    setBusy(false);
    setClock(S.clock);
    renderChrome();
    clearPush();
    input.value = '';
    toast('对话已重置', 'ph-arrow-counter-clockwise');
    SC().boot(900);
  }

  // ---------- Scenario switch (Agent Studio header SEMI / AIDC) ----------
  // Aborts any in-flight run, parks this scenario's thread + state, restores (or boots) the other.
  function switchScenario(next) {
    if (next === SCN || !SCENARIOS[next]) return;
    runId++;
    closeDock();
    closePopover();
    thread.querySelectorAll('.typing').forEach((n) => n.remove());
    thread.querySelectorAll('.is-streaming').forEach((n) => n.classList.remove('is-streaming'));
    // Human-in-the-loop cards whose run was just aborted can no longer continue
    thread.querySelectorAll('[data-await]:not(.is-done)').forEach((c) => {
      c.classList.add('is-done', 'is-stale');
      c.querySelectorAll('button, input').forEach((b) => (b.disabled = true));
    });
    const panel = { open: S.open, wide: S.wide };
    stash[SCN] = { S: { ...S, busy: false, pendingPush: null }, nodes: [...thread.childNodes] };
    SCN = next;
    const saved = stash[next];
    S = saved ? { ...saved.S, ...panel } : { ...SCENARIOS[next].fresh(), ...panel };
    thread.replaceChildren(...(saved ? saved.nodes : []));
    setBusy(false);
    clearPush();
    setClock(S.clock);
    input.value = '';
    renderChrome();
    thread.scrollTop = thread.scrollHeight;
    if (!thread.children.length) { // first visit, or left before anything happened: start it again
      if (S.open) greet();
      SC().boot(1000);
    }
  }

  // ---------- Events ----------
  const ACTIONS = {
    ask0: () => ask('查看今日厂务运行晨报'),
    ask1: () => ask(PROMPTS[1]),
    ask2: () => ask(PROMPTS[2]),
    ask3: () => ask(PROMPTS[3]),
    askTodos: () => ask('今天还有哪些待办？'),
    // Opens the docked report directly: no new turn, so it works while the agent is busy
    pin: (b) => { const c = thread.querySelector(`[data-report="${b.dataset.pin}"]`); if (c) openDock(c); },
    'note-tip': (b) => toast(b.dataset.tip, 'ph-bell-ringing'),
    'status-go': () => goToAlert(),
    beat4: () => { setClock('17:20'); run((id) => renderEvening(id, true)); },
    todo: (b) => { const t = S.todos.find((x) => x.beat === +b.dataset.beat); if (t?.done) toast(`${t.text} · 已完成`); else ask(PROMPTS[b.dataset.beat]); },
    subscribe: (b) => { S.subscribed = true; b.disabled = true; b.innerHTML = '<i class="ph-bold ph-check"></i>已订阅日终汇总'; toast('已订阅：17:20 自动推送日终汇总'); },
    cockpit: () => toast('已在宿主页面打开 3D 驾驶舱 · 厂区总览', 'ph-cube'),
    dashboard: () => toast('已打开厂务一体化运营看板', 'ph-squares-four'),
    'copy-brief': () => toast('汇报提纲已复制', 'ph-copy'),
    download: (b) => { b.closest('details')?.removeAttribute('open'); toast(`已生成 ${b.dataset.file}`, 'ph-download-simple'); },
    mail: () => (S.report.sent ? toast('报表已发送', 'ph-info') : mailConfirm()),
    'mail-send': (b) => mailSend(b),
    'mail-edit': () => toast('正文可在此直接编辑', 'ph-pencil-simple'),
    'mail-cancel': (b) => { S.mailOpen = false; b.closest('.card').querySelectorAll('.card-foot .btn').forEach((x) => (x.disabled = true)); toast('已取消发送，报表保留为草稿', 'ph-info'); },
    evidence: () => showEvidence(),
    notify: () => notifyConfirm(),
    'notify-send': (b) => notifySend(b),
    'notify-cancel': (b) => { S.notifyOpen = false; b.closest('.card').querySelectorAll('.card-foot .btn').forEach((x) => (x.disabled = true)); toast('已取消通知', 'ph-info'); },
    'period-insufficient': () => pick('period-insufficient'),
    'edit-chip': (b) => openPopover(b),
    pick: (b) => pick(b.dataset.pick),
    'confirm-plan': (b) => { b.classList.add('is-done'); b.innerHTML = '<i class="ph-bold ph-check"></i>已确认'; toast('明日计划已确认 · 经理助理夜间值守中', 'ph-moon-stars'); emit('plan-confirmed'); },
    'adjust-plan': () => run(async (id) => {
      const body = aiMsg('经理助理');
      await typing(body, 450, id);
      receipt(body, '可直接告诉我要调整的事项，例如“把明天 09:00 的复核改到 08:40”。', 'info');
    }),
    expand: () => { S.wide = !S.wide; chat.classList.toggle('is-wide', S.wide); document.body.classList.toggle('eeo-chat-wide', S.wide); },
    dock: (b) => openDock(b.closest('.card')),
    'dock-close': () => closeDock(),
    'dock-locate': () => locateDocked(),
    reset: () => reset(),
    close: () => closeChat(),
    attach: () => toast('附件上传暂未开放', 'ph-paperclip'),
    voice: () => toast('语音输入暂未开放', 'ph-microphone'),
    'peek-close': () => { $('fabPeek').hidden = true; },
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-action]');
    document.querySelectorAll('details.dl-pick[open]').forEach((d) => { if (!d.contains(e.target)) d.removeAttribute('open'); });
    if (popEl && !e.target.closest('.popover') && !e.target.closest('[data-action="edit-chip"]')) closePopover();
    if (b) { e.stopPropagation(); (SC().actions?.[b.dataset.action] || ACTIONS[b.dataset.action])?.(b); return; }
    // Clicking anywhere on a result card opens it in the docked panel
    const card = e.target.closest('#thread .card.is-expandable');
    if (card && !e.target.closest('input, label, summary, a, textarea')) { openDock(card); return; }
    if (e.target.closest('#fabPeek')) openChat();
  });
  fab.addEventListener('click', () => (S.open ? closeChat() : openChat()));
  $('composer').addEventListener('submit', (e) => { e.preventDefault(); send(); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } });
  thread.addEventListener('scroll', closePopover);

  document.addEventListener('keydown', (e) => {
    if (e.target.matches?.('textarea, input')) return;
    // M (theme) is handled by Agent Studio
    if (e.key === 'Escape') {
      closePopover();
      if (floats.length) { closeFloat(floats[floats.length - 1].src); return; }
      if (docked) { closeDock(); return; }
      if (!window.AgentStudio?.hasOverlay()) closeChat();
    }
  });

  // ---------- Scenarios ----------
  SCENARIOS.semi = {
    agentLine: '经理助理在线',
    placeholder: '描述你想查询或处理的厂务事项…',
    fresh, greet: semiGreet, chips: semiChips, route: semiRoute,
    boot: (ms) => setTimeout(() => { if (SCN === 'semi' && !S.beats[0] && !S.pendingPush) pushMorning(); }, ms),
  };
  // Other scenarios register a factory on window.EEOChatScenarios (loaded before this file)
  const core = {
    get S() { return S; },
    get runId() { return runId; },
    $, esc, fmt, sleep, html, guard, setClock, toast, emit, openChat, push, clearPush, scrollTo,
    addUser, aiMsg, append, typing, stream, steps, receipt, run, kpi, ask, renderChips, resolveAlert,
    lastUser: () => [...thread.querySelectorAll('.msg-user')].pop(),
  };
  Object.entries(window.EEOChatScenarios || {}).forEach(([id, make]) => { SCENARIOS[id] = make(core); });

  // ---------- Boot ----------
  window.EEOChat = { open: openChat, close: closeChat, closeDock, scenario: () => SCN };
  window.addEventListener('as:scn', (e) => switchScenario(scnFor(e.detail?.scn)));
  window.addEventListener('as:persona', (e) => {
    semiPersona = e.detail?.persona === 'elec' && SCENARIOS['semi-elec'] ? 'semi-elec' : 'semi';
    if (SCN.startsWith('semi')) switchScenario(semiPersona);
  });
  if (window.AgentStudio?.persona?.() === 'elec' && SCENARIOS['semi-elec']) semiPersona = 'semi-elec';
  const initial = scnFor(window.AgentStudio?.scn?.());
  if (initial && SCENARIOS[initial]) { SCN = initial; S = SC().fresh(); }
  setClock(S.clock);
  renderChrome();
  SC().boot(1200);
})();
