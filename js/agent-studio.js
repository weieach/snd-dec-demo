/* =====================================================================
   Static catalogs
   ===================================================================== */
const TODAY='2026-12-09', NOW_HM='10:24', STEP_SEC=6;
const WD=['周日','周一','周二','周三','周四','周五','周六'];
const IMG='assets/equipment/';

/* Device catalog — knowledge graphs are one-per-device-type (same as the PowerGPT 知识图谱 page) */
// Devices are listed flat (no categories); this is just the display order
const DEV_ORDER=['busway','acb','dpb','mccb','ats','smarthvx','evopact','ion9000','p7','vamp','svg','pcsplus','pcsu','pcsn','chiller','inrow','ups'];
const DEV={
  busway:{n:'母线',img:'busway.png'},acb:{n:'空气断路器',img:'air-circuit-breaker.png'},
  dpb:{n:'配电保护断路器',img:'distribution-protection-breaker.png'},mccb:{n:'塑壳断路器',img:'molded-case-breaker.png'},
  ats:{n:'自动转换开关',img:'automatic-transfer-switch.png'},smarthvx:{n:'Smart HVX 真空断路器',img:'smart-hvx-vacuum-breaker.png'},
  evopact:{n:'EvoPacT HVX 真空断路器',img:'evopact-hvx-vacuum-breaker.png'},ion9000:{n:'ION9000 电能质量监测',img:'ION9000.png'},
  p7:{n:'P7 继电保护',img:'p7-relay-protection.png'},vamp:{n:'Vamp 电弧保护',img:'vamp-arc-protection.png'},
  svg:{n:'静止无功发生器',img:'static-var-generator.png'},pcsplus:{n:'PCS+ 有源滤波器',img:'pcs-plus-active-filter.png'},
  pcsu:{n:'PCSU 有源滤波器',img:'pcsu-active-filter.png'},pcsn:{n:'PCSn 有源滤波器',img:'pcsn-active-filter.png'},
  chiller:{n:'冷水机组',img:'chiller.png'},inrow:{n:'InRow 列间空调',img:'inrow-cooling.png'},ups:{n:'UPS 不间断电源',img:'ups.png'}
};
/* Built knowledge graphs, shared across scenarios (跨场景复用) */
const KGS={
  busway:{e:128,r:342,c:46,up:'12-02'},acb:{e:112,r:298,c:41,up:'11-28'},ion9000:{e:96,r:251,c:37,up:'12-05'},
  p7:{e:71,r:176,c:26,up:'11-20'},svg:{e:61,r:150,c:22,up:'11-18'},ups:{e:84,r:203,c:31,up:'12-01'},
  chiller:{e:73,r:188,c:28,up:'11-30'},inrow:{e:58,r:141,c:21,up:'12-03'}
};
const KG_STRUCT={
  busway:{b:['接头与连接排','绝缘系统','外壳与散热','测温点'],l:[['螺栓欠扭矩','接触电阻增大','接头氧化'],['绝缘老化','局部放电','受潮凝露'],['通风受阻','柜内积尘','环境温度高'],['测温失效','温差异常','温升速率越限']],
    card:{dev:'母线 · 1D8-1 A 相接头',sym:'接头温升速率为正常 4.1 倍，电流波动约 217 A，逼近 110℃ 阈值',logic:'核查螺栓扭矩 → 测量接触电阻 → 比对同类工单温升曲线',safe:'逼近阈值时先通过 EMS 降载遏制；转冷备用后方可复紧接头'}},
  ups:{b:['电池组','整流/逆变','旁路','散热风扇'],l:[['单体电压偏低','内阻升高','鼓包漏液'],['IGBT 过温','直流母线波动','输出畸变'],['静态开关故障','切换失败','旁路过载'],['风扇停转','滤网堵塞','进风温度高']],
    card:{dev:'UPS · 电池组',sym:'3 节单体电压偏低，放电测试时间缩短 18%',logic:'读取单体内阻 → 比对同批次曲线 → 评估剩余寿命',safe:'更换电池前确认旁路可用；禁止带载拆卸'}},
  ion9000:{b:['电压暂降','谐波','闪变','录波触发'],l:[['外部电网扰动','大负载启动','线路故障'],['变频器注入','谐振','滤波器失效'],['电弧炉负载','电压波动','照明闪烁'],['阈值设置','录波丢失','时钟不同步']],
    card:{dev:'ION9000 · 110kV 进线',sym:'A 相电压暂降至 68%，持续 120 ms',logic:'比对上下游监测点波形 → 判别暂降源方向 → 关联 SOE',safe:'调整录波阈值需双人确认'}}
};
const kgName=d=>DEV[d].n+' 知识图谱';

const SKILLS=[
  {id:'s-query',name:'数据查询',cat:'common',icon:'database',desc:'实时及历史业务数据查询'},
  {id:'s-trend',name:'趋势分析',cat:'common',icon:'trend-up',desc:'指标变化、趋势及异常分析'},
  {id:'s-kb',name:'知识检索',cat:'common',icon:'books',desc:'检索设备知识图谱、设备手册、运维规范及历史案例'},
  {id:'s-topo',name:'拓扑分析',cat:'common',icon:'graph',desc:'设备连接关系、上下游关系及影响路径分析'},
  {id:'s-event',name:'事件分析',cat:'common',icon:'siren',desc:'告警关联、事件聚合及时间线分析'},
  {id:'s-table',name:'报表生成',cat:'common',icon:'table',desc:'指标计算、图表及动态报表生成'},
  {id:'s-report',name:'报告生成',cat:'common',icon:'file-text',desc:'结构化分析报告及管理摘要生成'},
  {id:'s-plan',name:'任务规划',cat:'common',icon:'list-checks',desc:'任务拆解、优先级排序及执行计划生成'},
  {id:'s-page',name:'页面操作',cat:'common',icon:'cursor-click',desc:'页面跳转、对象定位及 3D / 拓扑高亮展示'},
  {id:'s-push',name:'消息推送',cat:'common',icon:'paper-plane-tilt',desc:'报告、提醒及待处理事项定向推送'},
  {id:'m-nlr',name:'自然语言报表',cat:'semi',icon:'chat-centered-text',desc:'理解自然语言报表需求，自动选择指标、时间与图表'},
  {id:'m-spc',name:'SPC 分析',cat:'semi',icon:'chart-line',desc:'统计过程控制：控制图、Cpk 及失控点识别'},
  {id:'m-kpi',name:'指标计算',cat:'semi',icon:'calculator',desc:'按厂务口径计算能耗、产能及运行指标'},
  {id:'m-alarm',name:'告警关联',cat:'semi',icon:'bell-ringing',desc:'多监测点告警聚合、去重与根因关联'},
  {id:'m-sag',name:'电压暂降分析',cat:'semi',icon:'wave-sine',desc:'暂降幅值、持续时间及影响等级分析'},
  {id:'m-wave',name:'事件波形分析',cat:'semi',icon:'waveform',desc:'录波数据比对，判别扰动类型与方向'},
  {id:'m-trace',name:'电气故障溯源',cat:'semi',icon:'path',desc:'结合电气拓扑定位故障源并给出置信度'},
  {id:'m-soe',name:'SOE 分析',cat:'semi',icon:'clock-counter-clockwise',desc:'事件顺序记录与保护动作时序分析'},
  {id:'m-relate',name:'设备关联分析',cat:'semi',icon:'share-network',desc:'识别受影响设备及其上下游关联'},
  {id:'m-impact',name:'跨科室影响分析',cat:'semi',icon:'buildings',desc:'评估事件对各科室与生产系统的影响范围'},
  {id:'m-econ',name:'经济影响评估',cat:'semi',icon:'currency-cny',desc:'停机、报废与恢复成本的经济损失估算'},
  {id:'m-ops',name:'运营分析',cat:'semi',icon:'presentation-chart',desc:'运营指标分析及管理报告生成'},
  {id:'d-parse',name:'工程资料解析',cat:'aidc',icon:'file-magnifying-glass',desc:'解析 CAD、BIM 与设备清单等工程资料'},
  {id:'d-build',name:'场景构建',cat:'aidc',icon:'cube-focus',desc:'自动构建数据中心 3D 场景与设备映射'},
  {id:'d-verify',name:'工程校验',cat:'aidc',icon:'seal-check',desc:'校验位置冲突、回路编号与配置一致性'},
  {id:'d-monitor',name:'运行监测',cat:'aidc',icon:'monitor',desc:'电力、环境与液冷系统实时监测'},
  {id:'d-inspect',name:'巡检报告',cat:'aidc',icon:'clipboard-text',desc:'按巡检规范生成每日巡检报告'},
  {id:'d-cool',name:'液冷系统分析',cat:'aidc',icon:'drop',desc:'CDU、泵组、流量及压力分析'},
  {id:'d-heat',name:'热点识别',cat:'aidc',icon:'thermometer-hot',desc:'识别机柜热点与气流组织异常'},
  {id:'d-thermal',name:'温度分布分析',cat:'aidc',icon:'thermometer',desc:'机房温度场分布与热风险分析'},
  {id:'d-health',name:'设备健康度评估',cat:'aidc',icon:'heartbeat',desc:'多维指标综合评估设备健康度'},
  {id:'d-degrade',name:'退化趋势预测',cat:'aidc',icon:'chart-line-down',desc:'预测退化趋势与剩余寿命（RUL）'},
  {id:'d-cap',name:'电力容量分析',cat:'aidc',icon:'gauge',desc:'电力容量、余量与扩容约束分析'},
  {id:'d-sim',name:'电气仿真调用',cat:'aidc',icon:'circuitry',desc:'调用已有电气仿真工具验证方案'}
];
const CAT_L={common:'通用 Skill',semi:'SEMI 专业 Skill',aidc:'AIDC 专业 Skill'};
const RES_T={data:{l:'业务数据',i:'database'},topo:{l:'设备拓扑',i:'graph'},algo:{l:'专业算法',i:'function'},tool:{l:'业务工具',i:'toolbox'}};
const PERMS=[
  {k:'read',l:'数据查询与分析',d:'读取授权范围内的实时与历史数据',i:'eye',tone:'green',locked:true},
  {k:'report',l:'生成报告并推送',d:'生成报表 / 报告并推送给指定对象',i:'paper-plane-tilt',tone:'green'},
  {k:'page',l:'页面联动',d:'页面跳转、设备定位、3D / 拓扑高亮',i:'cursor-click',tone:'cyan'},
  {k:'order',l:'下发工单',d:'向运维班组或具身智能下发处置工单',i:'clipboard-text',tone:'orange'},
  {k:'control',l:'设备控制',d:'调整负载、切换运行方式（每次需审批）',i:'sliders-horizontal',tone:'red'}
];
const TS={pending:{l:'待执行',tone:'neutral',c:'var(--text-dim)'},running:{l:'执行中',tone:'cyan',c:'var(--cyan)'},confirm:{l:'待人工确认',tone:'orange',c:'var(--orange)'},done:{l:'已完成',tone:'green',c:'var(--green)'},error:{l:'异常',tone:'red',c:'var(--red)'}};
const WS={working:{l:'工作中',tone:'green',p:1},waiting:{l:'待确认',tone:'orange'},blocked:{l:'需协助',tone:'red'},idle:{l:'空闲',tone:'neutral'},off:{l:'已停用',tone:'dim'}};
const TT={once:{l:'即时',i:'lightning'},scheduled:{l:'定时',i:'alarm'},recurring:{l:'周期',i:'arrows-clockwise'},event:{l:'事件',i:'siren'}};
const COLORS=['cyan','green','gold','purple','orange'];
const ICONS=['robot','headset','chart-bar','lightning','gauge','leaf','drop','thermometer','wrench','tree-structure'];

/* =====================================================================
   Scenario data
   ===================================================================== */
const DATA={
semi:{
  label:'SEMI 电子厂房',user:'厂务经理',
  areas:['Fab1','Fab2','CUB 动力站','110kV 变电站','厂务办公区'],
  recips:['厂长','动力科经理','设备科经理','厂务科经理','值班长','能源管理组'],
  events:['电压暂降告警（任一 PQ 监测点）','变压器负载率 > 85%','UPS 告警','洁净室温湿度越限','任意 P1 级告警'],
  devCount:{busway:24,acb:18,mccb:126,ats:4,smarthvx:9,ion9000:28,p7:12,svg:6,pcsplus:8,chiller:6,ups:10},
  res:[
    {id:'sr1',n:'电能质量监测数据',t:'data',note:'28 个 PQ 监测点 · 秒级'},
    {id:'sr2',n:'厂务运行数据',t:'data',note:'实时 + 3 年历史'},
    {id:'sr3',n:'供配电单线图',t:'topo',note:'110kV → 0.4kV 全路径'},
    {id:'sr4',n:'设备台账与科室归属',t:'topo',note:'4,820 台设备'},
    {id:'sr5',n:'历史事件与工单库',t:'data',note:'近 5 年 · 12,600 条'},
    {id:'sr6',n:'电压暂降分析算法',t:'algo',note:'复用已有能力'},
    {id:'sr7',n:'SPC 统计算法',t:'algo',note:'复用已有能力'},
    {id:'sr8',n:'生产及成本参数',t:'data',note:'产能 · 单片成本 · 停机损失'},
    {id:'sr9',n:'报表模板库',t:'tool',note:'42 个模板'},
    {id:'sr10',n:'组织架构与消息通道',t:'tool',note:'科室 · 负责人 · 推送通道'}
  ],
  workers:[
    {id:'sw6',chat:true,name:'经理助理',role:'厂务经理的专属助理：晨报晚报、汇报要点、报表发送与隐患跟踪（AI 助手）',icon:'sparkle',color:'green',skills:['s-query','s-plan','s-report','s-table','m-kpi','s-push'],kgs:[],res:['sr2','sr5','sr9','sr10'],duties:['08:20 推送厂务运行晨报，17:20 推送晚报汇总','准备领导汇报要点','生成能评用电量报表并经确认后发送','跟踪隐患整改并提醒责任人'],perms:{read:1,report:1,page:1,order:0,control:0},scope:['Fab1','Fab2','CUB 动力站','110kV 变电站','厂务办公区'],rules:{confirm:true,escalate:true,hours:'工作日 08:00–18:00',notify:['厂务经理','能源管理组']},done:264,rate:'99.6%',enabled:true},
    {id:'sw1',name:'数字值班工程师',role:'7×24 事件监测、告警关联与任务协调',icon:'headset',color:'green',skills:['m-alarm','s-event','s-plan','s-push','s-page'],kgs:['busway','ion9000','ups'],res:['sr2','sr4','sr5','sr10'],duties:['7×24 监测厂务告警与事件','聚合关联告警，发起协同排查','协调数字员工分工并跟踪进度','按职责定向推送报告与提醒'],perms:{read:1,report:1,page:1,order:1,control:0},scope:['Fab1','Fab2','CUB 动力站','110kV 变电站'],rules:{confirm:true,escalate:false,hours:'7×24 全天候',notify:['值班长']},done:412,rate:'99.2%',enabled:true},
    {id:'sw2',name:'报表分析员',role:'自然语言报表、SPC 分析与指标计算',icon:'chart-bar',color:'cyan',skills:['m-nlr','m-spc','m-kpi','s-query','s-table','s-trend'],kgs:['ion9000'],res:['sr2','sr7','sr8','sr9'],duties:['理解自然语言报表需求','查询数据并计算指标','生成日报、周报及 SPC 分析报表'],perms:{read:1,report:1,page:1,order:0,control:0},scope:['Fab1','Fab2','CUB 动力站','厂务办公区'],rules:{confirm:false,escalate:true,hours:'工作日 08:00–18:00',notify:['厂长','厂务科经理']},done:186,rate:'98.4%',enabled:true},
    {id:'sw3',name:'电能质量分析专家',role:'电压暂降、波形分析与电气故障溯源',icon:'lightning',color:'gold',skills:['m-sag','m-wave','m-trace','m-soe','s-topo'],kgs:['ion9000','p7','svg'],res:['sr1','sr3','sr6'],duties:['分析电压暂降幅值与持续时间','事件波形与 SOE 时序分析','定位故障源并给出置信度'],perms:{read:1,report:1,page:1,order:0,control:0},scope:['110kV 变电站','Fab1','Fab2'],rules:{confirm:true,escalate:true,hours:'按任务触发',notify:['动力科经理']},done:57,rate:'97.1%',enabled:true},
    {id:'sw4',name:'厂务影响分析专家',role:'设备关联与跨科室影响范围分析',icon:'tree-structure',color:'purple',skills:['m-relate','m-impact','s-topo','s-kb','s-query'],kgs:['busway','acb','ups'],res:['sr3','sr4','sr5'],duties:['基于拓扑识别受影响设备','评估跨科室影响范围','输出受影响清单与恢复建议'],perms:{read:1,report:1,page:1,order:0,control:0},scope:['Fab1','Fab2','CUB 动力站'],rules:{confirm:true,escalate:true,hours:'按任务触发',notify:['设备科经理']},done:49,rate:'96.8%',enabled:true},
    {id:'sw5',name:'运营分析专家',role:'经济影响评估、运营分析与管理报告',icon:'coins',color:'orange',skills:['m-econ','m-ops','s-report','s-trend','s-plan'],kgs:[],res:['sr8','sr9','sr10'],duties:['评估停机与报废经济损失','分析运营指标','生成管理摘要与经济影响报告'],perms:{read:1,report:1,page:0,order:0,control:0},scope:['Fab1','Fab2','厂务办公区'],rules:{confirm:true,escalate:false,hours:'工作日 08:00–18:00',notify:['厂长']},done:73,rate:'99.0%',enabled:true}
  ],
  combos:[
    {name:'电压暂降排查',desc:'告警聚合 → 暂降溯源 → 波形与 SOE → 报告',skills:['m-alarm','m-sag','m-wave','m-trace','m-soe','s-report'],kgs:['ion9000','p7']},
    {name:'自然语言报表',desc:'理解需求 → 取数计算 → 生成报表 → 推送',skills:['m-nlr','s-query','m-kpi','s-table','s-push'],kgs:[]},
    {name:'影响与经济评估',desc:'设备关联 → 跨科室影响 → 经济损失 → 管理报告',skills:['m-relate','m-impact','m-econ','s-report'],kgs:['busway']}
  ],
  wTpls:[
    {kw:['变压器','负载','主变'],name:'变压器负载监测员',role:'监测主变负载与温升，超限提醒并输出趋势报告',icon:'gauge',color:'cyan',duties:['监测各主变负载率与温度','负载率超过 85% 时生成提醒','每周输出负载趋势分析报告'],skills:['s-query','s-trend','m-alarm','s-report','s-push'],kgs:['busway','acb'],res:['sr2','sr3','sr4'],recs:['m-kpi','s-topo','s-kb'],test:'用近 7 天数据模拟：识别 2 次负载率超 85%，生成趋势报告 1 份，推送提醒 2 条。'},
    {kw:['能耗','节能','能效','用电'],name:'能效分析专家',role:'分析厂务能耗结构与能效指标，给出节能建议',icon:'leaf',color:'green',duties:['按系统 / 区域分析能耗结构','跟踪冷站 COP 等能效指标','每月输出节能建议'],skills:['s-query','s-trend','m-kpi','s-table','s-report'],kgs:['chiller','svg'],res:['sr2','sr8','sr9'],recs:['m-ops','s-push'],test:'用 11 月数据模拟：冷站能耗占比 31%，识别 3 项节能机会，预计年节省 ¥126 万。'},
    {kw:['巡检','点检'],name:'智能巡检员',role:'按计划巡检关键厂务系统并生成巡检报告',icon:'clipboard-text',color:'purple',duties:['按巡检计划检查关键点位','对比历史数据识别异常','生成巡检报告并推送'],skills:['s-query','s-event','s-kb','s-report'],kgs:['busway','ups','acb'],res:['sr2','sr4','sr5'],recs:['s-page','s-push'],test:'模拟一次 CUB 巡检：检查 42 个点位，发现 1 项异常，生成巡检报告 1 份。'}
  ],
  wSuggest:['监测 1#、2# 主变负载，超过 85% 时提醒我，并每周出趋势报告','分析厂务能耗结构，每月给出节能建议','每天巡检 CUB 动力站并生成巡检报告'],
  tTpls:[
    {kw:['暂降','电压'],title:'电压暂降自动排查',goal:'电压暂降告警触发时，自动溯源、评估影响与经济损失，并向相关负责人推送报告。',type:'event',event:'电压暂降告警（任一 PQ 监测点）',steps:[{w:'sw1',title:'告警聚合与事件确认',skills:['m-alarm','s-event']},{w:'sw3',title:'暂降溯源与波形分析',skills:['m-sag','m-wave','m-trace']},{w:'sw4',title:'影响范围分析',skills:['m-relate','m-impact']},{w:'sw5',title:'经济影响评估',skills:['m-econ','s-report']}],deliver:['分析报告','管理摘要'],recipients:['动力科经理','设备科经理','厂长']},
    {kw:['SPC','洁净'],title:'洁净室 SPC 月报',goal:'汇总洁净室关键参数，生成 SPC 控制图与失控点分析。',type:'recurring',freq:'monthly',time:'09:00',steps:[{w:'sw2',title:'采集洁净室参数',skills:['s-query']},{w:'sw2',title:'SPC 控制图分析',skills:['m-spc']},{w:'sw2',title:'生成月报',skills:['s-table']}],deliver:['报表'],recipients:['厂务科经理']},
    {kw:['变压器','负载','主变'],title:'主变负载超限跟踪',goal:'主变负载率超过 85% 时，分析原因并提醒动力科。',type:'event',event:'变压器负载率 > 85%',steps:[{w:'sw1',title:'告警确认',skills:['m-alarm']},{w:'sw2',title:'负载趋势分析',skills:['s-trend']},{w:'sw3',title:'供电路径分析',skills:['s-topo']},{w:'sw1',title:'提醒推送',skills:['s-push']}],deliver:['提醒消息','分析报告'],recipients:['动力科经理']},
    {kw:['报表','用电','能耗'],title:'各 Fab 用电量报表',goal:'按 Fab 与分区统计用电量并与上期对比，生成图表报表。',type:'recurring',freq:'monthly',time:'08:30',steps:[{w:'sw2',title:'解析报表需求',skills:['m-nlr']},{w:'sw2',title:'查询数据并计算指标',skills:['s-query','m-kpi']},{w:'sw2',title:'生成报表',skills:['s-table']},{w:'sw1',title:'定向推送',skills:['s-push']}],deliver:['报表'],recipients:['厂长']}
  ],
  tSuggest:['每月 1 号 8:30 生成各 Fab 用电量报表发给厂长','发生电压暂降时自动排查并推送报告','主变负载超过 85% 时分析原因并提醒动力科'],
  tasks:[
    {id:'st1',urgent:true,title:'电压暂降协同排查',goal:'对 09:42 外部电网电压暂降事件进行溯源、影响范围与经济影响评估，并向相关负责人推送报告。',type:'event',schedule:{date:TODAY,time:'09:42'},trigger:'电压暂降告警 · 3 个 PQ 监测点',status:'confirm',created:'2026-11-01',
      steps:[
        {w:'sw1',title:'告警聚合与事件确认',skills:['m-alarm','s-event'],st:'done',out:'3 条 PQ 告警聚合为 1 起事件：110kV 进线 A 相电压暂降至 68%，持续 120 ms。'},
        {w:'sw3',title:'暂降溯源与波形分析',skills:['m-sag','m-wave','m-trace'],st:'done',out:'暂降源判定为上游 220kV 变电站（外部电网），厂内保护动作正常，置信度 92%。'},
        {w:'sw4',title:'影响范围分析',skills:['m-relate','m-impact'],st:'done',out:'影响 Fab2 光刻区 4 台设备、CUB 2 台冷水机组重启；涉及动力科、设备科。'},
        {w:'sw5',title:'经济影响评估',skills:['m-econ','s-report'],st:'done',out:'预估停机 46 分钟、在制品报废 12 片，经济损失约 ¥38.6 万。'},
        {w:'sw1',title:'定向推送报告',skills:['s-push'],st:'confirm',confirm:true,gate:['已核对暂降溯源结论与证据链','已确认经济影响测算口径','推送对象无误'],out:'技术分析报告 → 动力科经理、设备科经理；经济损失报告 → 厂长'}
      ],deliver:['技术分析报告','经济损失报告'],recipients:['动力科经理','设备科经理','厂长'],needConfirm:true,outputs:['so1','so2']},
    {id:'st5',title:'Fab2 用电量周对比报表',goal:'厂务经理通过 AI 助手委派：对比 Fab2 各分区本周与上周用电量，生成图表报表。',type:'once',schedule:{date:TODAY,time:'10:05'},status:'running',created:TODAY,
      steps:[
        {w:'sw2',title:'解析报表需求',skills:['m-nlr'],st:'done',out:'指标：Fab2 分区用电量；时间：本周 vs 上周；图表：分组柱状图。'},
        {w:'sw2',title:'查询数据并计算指标',skills:['s-query','m-kpi'],st:'running',out:'本周 Fab2 用电 1,284 MWh，环比 +3.6%，光刻区增幅最大（+7.2%）。'},
        {w:'sw2',title:'生成报表',skills:['s-table'],st:'pending',out:'报表已生成，含 6 个分区对比图及环比说明。'}
      ],deliver:['报表'],recipients:['厂长'],needConfirm:false,outputs:[],
      result:{name:'Fab2 用电量周对比报表',kind:'报表',summary:'本周 Fab2 总用电 1,284 MWh，环比上升 3.6%。光刻区因新机台调试增幅最大，其余分区基本持平。',metrics:[['本周用电','1,284 MWh'],['环比','+3.6%'],['峰值负载','8.9 MW'],['增幅最大','光刻区']],chart:{type:'bar',title:'各分区本周用电量（MWh）',labels:['光刻','刻蚀','薄膜','扩散','CMP','测试'],values:[312,268,241,196,154,113]},findings:['光刻区用电 +7.2%，与 2 台新机台调试时段吻合。','刻蚀、薄膜区环比波动 < 1%，处于正常区间。','建议持续跟踪光刻区，新机台量产后重新评估基线。']}},
    {id:'st6',title:'2# UPS 告警持续跟踪',goal:'2# UPS 电池组告警后持续跟踪电池状态，评估风险并汇报。',type:'event',schedule:{date:TODAY,time:'08:51'},trigger:'UPS 告警 · 2# UPS 电池组',status:'error',created:'2026-11-01',
      errorMsg:'数据不足：2# UPS 通讯中断（08:47 起），无法获取电池内阻数据。可补充现场读数，或待通讯恢复后重试。',
      steps:[
        {w:'sw1',title:'告警接收与关联',skills:['m-alarm'],st:'done',out:'2# UPS 电池组 3 节单体电压偏低告警，关联 Fab1 洁净室 UPS 回路。'},
        {w:'sw4',title:'查询电池内阻与关联负载',skills:['m-relate','s-query'],st:'error',out:'',recover:'已用现场读数补全：3 节单体内阻偏高 22%，关联负载为 Fab1 洁净室 FFU 控制回路。'},
        {w:'sw1',title:'持续跟踪并汇报',skills:['s-push'],st:'pending',out:'已建立 4 小时跟踪，结果同步至值班长。'}
      ],deliver:['提醒消息'],recipients:['值班长'],needConfirm:false,outputs:[],
      result:{name:'2# UPS 电池告警跟踪报告',kind:'报告',summary:'2# UPS 电池组 3 节单体内阻偏高 22%，存在放电能力下降风险，建议 48 小时内更换。',metrics:[['异常单体','3 节'],['内阻偏高','22%'],['关联回路','FFU 控制'],['建议时限','48 h']],chart:{type:'bar',title:'单体内阻（mΩ）',labels:['#11','#12','#13','#14','#15','#16'],values:[3.1,3.2,3.9,3.8,4.0,3.1]},findings:['#13–#15 单体内阻显著高于同批次。','关联 Fab1 FFU 控制回路，断电将影响洁净度。','建议更换前确认旁路可用，避免带载拆卸。']}},
    {id:'st7',title:'厂长晨间工作摘要（Plan My Day）',goal:'汇总运行状态、重要事件、工作成果与待办，生成厂长当日工作计划。',type:'recurring',schedule:{freq:'daily',time:'07:30'},status:'done',created:'2026-11-01',
      steps:[{w:'sw1',title:'汇总运行状态与待办',skills:['s-query','s-plan'],st:'done',out:'昨日告警 14 条（已闭环 13），产能达成 98.7%。'},{w:'sw5',title:'生成今日工作计划',skills:['s-report'],st:'done',out:'今日 2 项待决策、3 项重点跟进。'}],deliver:['管理摘要'],recipients:['厂长'],needConfirm:false,outputs:['so4']},
    {id:'st2',title:'每日厂务运行日报',goal:'汇总前一日厂务运行数据，生成运行日报并推送。',type:'recurring',schedule:{freq:'daily',time:'08:00'},status:'done',created:'2026-11-01',
      steps:[{w:'sw2',title:'数据汇总',skills:['s-query'],st:'done',out:'采集 3,214 个测点、7 条告警。'},{w:'sw2',title:'指标计算与报表生成',skills:['m-kpi','s-table'],st:'done',out:'总用电 182.4 MWh，冷站 COP 5.42。'},{w:'sw1',title:'定向推送',skills:['s-push'],st:'done',out:'已推送厂长、厂务科经理。'}],deliver:['报表'],recipients:['厂长','厂务科经理'],needConfirm:false,outputs:['so3']},
    {id:'st4',title:'2# 主变负载趋势分析',goal:'分析 2# 主变近 30 天负载率与供电路径分布，评估是否需要负载调整。',type:'scheduled',schedule:{date:'2026-12-10',time:'14:00'},status:'pending',created:'2026-12-05',
      steps:[{w:'sw2',title:'查询近 30 天负载数据',skills:['s-query'],st:'pending',out:'近 30 天平均负载率 71%，峰值 88%。'},{w:'sw3',title:'供电路径与负载分布分析',skills:['s-topo'],st:'pending',out:'峰值集中在 Fab2 CUB 回路。'},{w:'sw5',title:'生成分析报告',skills:['s-report'],st:'pending',out:'建议错峰调整 CUB 冷机投运。'}],deliver:['分析报告'],recipients:['动力科经理'],needConfirm:false,outputs:[]},
    {id:'st3',title:'洁净室 SPC 周报',goal:'汇总洁净室温湿度、压差及粒子数，生成 SPC 周报。',type:'recurring',schedule:{freq:'weekly',weekday:1,time:'09:00'},status:'pending',created:'2026-11-01',
      steps:[{w:'sw2',title:'采集洁净室参数',skills:['s-query'],st:'pending',out:'采集 36 个监控参数。'},{w:'sw2',title:'SPC 控制图分析',skills:['m-spc'],st:'pending',out:'识别失控点 2 个。'},{w:'sw2',title:'生成周报',skills:['s-table'],st:'pending',out:'周报已生成。'}],deliver:['报表'],recipients:['厂务科经理'],needConfirm:false,outputs:[]},
    {id:'st8',title:'交接班运行摘要',goal:'在交接班前汇总当班事件、未闭环事项与注意事项。',type:'recurring',schedule:{freq:'daily',time:'17:30'},status:'pending',created:'2026-11-01',
      steps:[{w:'sw1',title:'汇总当班事件',skills:['s-query','s-event'],st:'pending',out:'当班事件汇总完成。'},{w:'sw1',title:'生成交接摘要',skills:['s-report'],st:'pending',out:'交接摘要已推送值班长。'}],deliver:['管理摘要'],recipients:['值班长'],needConfirm:false,outputs:[]}
  ],
  outputs:[
    {id:'so1',name:'技术分析报告 · 12/09 电压暂降',kind:'报告',task:'st1',w:'sw3',date:TODAY,time:'10:12',pushed:false,recipients:['动力科经理','设备科经理'],
      summary:'09:42 110kV 进线 A 相电压暂降至 68%（持续 120 ms）。经波形与 SOE 比对，暂降源位于上游 220kV 变电站，厂内保护动作正常。',
      metrics:[['暂降深度','68% Un'],['持续时间','120 ms'],['受影响设备','6 台'],['溯源置信度','92%']],
      chart:{type:'line',title:'110kV 进线 A 相电压（% Un）',labels:['-40','-20','0','20','40','60','80','100','120','140','160'],values:[100,100,99,72,68,69,70,71,74,97,100]},
      findings:['3 个 PQ 监测点同时检测到暂降，上游监测点幅值更深，判定为外部电网扰动。','SOE 显示厂内保护无动作，排除厂内故障。','Fab2 光刻区 4 台设备与 CUB 2 台冷机因低电压穿越不足重启。','数据缺口：Fab1 3# 监测点录波缺失 20 ms，不影响结论。'],
      sources:['ION9000 电能质量监测 知识图谱','供配电单线图','SOE 记录']},
    {id:'so2',name:'经济损失报告 · 12/09 电压暂降',kind:'报告',task:'st1',w:'sw5',date:TODAY,time:'10:15',pushed:false,recipients:['厂长'],
      summary:'本次暂降导致 Fab2 光刻区停机约 46 分钟，在制品报废 12 片，综合经济损失约 ¥38.6 万。',
      metrics:[['停机时长','46 min'],['报废晶圆','12 片'],['损失估算','¥38.6 万'],['恢复时间','10:28']],
      chart:{type:'bar',title:'损失构成（万元）',labels:['产能损失','在制品报废','能耗与重启','人工'],values:[24.1,11.3,1.8,1.4]},
      findings:['产能损失占比 62%，为主要损失项。','建议评估光刻区关键设备加装动态电压恢复器（DVR）。','管理建议：与供电公司沟通上游变电站检修计划。'],sources:['生产及成本参数','设备台账与科室归属']},
    {id:'so3',name:'厂务运行日报 · 12/09',kind:'报表',task:'st2',w:'sw2',date:TODAY,time:'08:02',pushed:true,recipients:['厂长','厂务科经理'],
      summary:'昨日厂务系统运行平稳，总用电 182.4 MWh，冷站 COP 5.42，告警 7 条均已闭环。',
      metrics:[['总用电','182.4 MWh'],['峰值负载','23.6 MW'],['冷站 COP','5.42'],['告警','7 条']],
      chart:{type:'line',title:'24 小时负载（MW）',labels:['00','02','04','06','08','10','12','14','16','18','20','22'],values:[19.2,18.8,18.5,19.1,21.4,23.1,23.6,23.4,22.8,21.9,20.6,19.8]},
      findings:['负载曲线与生产排程一致。','冷站 COP 较上周提升 0.12。','7 条告警均为一般级别，已闭环。'],sources:['厂务运行数据']},
    {id:'so4',name:'今日工作计划 · 厂长',kind:'摘要',task:'st7',w:'sw1',date:TODAY,time:'07:31',pushed:true,recipients:['厂长'],
      summary:'今日需关注：2 项待决策事项、3 项重点跟进任务。昨日产能达成 98.7%。',
      metrics:[['待决策','2 项'],['重点跟进','3 项'],['昨日告警','14 条'],['产能达成','98.7%']],
      chart:{type:'bar',title:'近 7 日产能达成率（%）',labels:['12/03','12/04','12/05','12/06','12/07','12/08','12/09'],values:[97.9,98.4,99.1,98.2,97.6,98.7,98.7]},
      findings:['09:00 前确认 CUB 冷机检修窗口。','跟进 2# UPS 电池告警。','下午审阅洁净室 SPC 异常点处置。'],sources:['任务看板','告警记录']},
    {id:'so5',name:'洁净室 SPC 周报 · W49',kind:'报表',task:'st3',w:'sw2',date:'2026-12-07',time:'09:06',pushed:true,recipients:['厂务科经理'],
      summary:'本周监控参数 36 个，失控点 2 个，Cpk 均值 1.48，无越限。',
      metrics:[['监控参数','36 个'],['失控点','2 个'],['Cpk 均值','1.48'],['越限','0 次']],
      chart:{type:'line',title:'Fab2 洁净室压差（Pa）',labels:['一','二','三','四','五','六','日'],values:[14.8,15.1,15.0,14.2,15.3,15.2,15.0]},
      findings:['周四压差下探与 FFU 维护时段一致。','建议维护前提前调整新风量。'],sources:['厂务运行数据','SPC 统计算法']}
  ]
},
aidc:{
  label:'AIDC 数据中心',user:'运维主管',
  areas:['A 栋机房','B 栋机房','液冷站','10kV 变配电室','园区公共区'],
  recips:['运维主管','值班工程师','设施经理','FDE 交付工程师','IT 负责人'],
  events:['机柜进风温度越限','CDU 流量 / 压力异常','UPS 告警','PUE 日均 > 1.35','任意 P1 级告警'],
  devCount:{busway:40,acb:22,mccb:208,ats:6,evopact:6,ion9000:12,vamp:4,pcsu:4,chiller:8,inrow:96,ups:16},
  res:[
    {id:'ar1',n:'电力与环境监测数据',t:'data',note:'1,840 个测点 · 实时'},
    {id:'ar2',n:'液冷系统拓扑',t:'topo',note:'CDU · 泵组 · 管路'},
    {id:'ar3',n:'电气单线图',t:'topo',note:'10kV → PDU 全路径'},
    {id:'ar4',n:'历史工单与巡检记录',t:'data',note:'近 3 年 · 8,420 条'},
    {id:'ar5',n:'预测性维护模型',t:'algo',note:'复用已有能力'},
    {id:'ar6',n:'电气仿真工具',t:'algo',note:'调用已有能力'},
    {id:'ar7',n:'工程资料库',t:'tool',note:'CAD · BIM · 设备清单'},
    {id:'ar8',n:'3D 场景与页面联动',t:'tool',note:'已注册 Action ID 36 个'}
  ],
  workers:[
    {id:'aw1',name:'数据中心场景构建师',role:'解析工程资料，构建、校验并发布数据中心场景',icon:'cube',color:'purple',skills:['d-parse','d-build','d-verify','s-kb'],kgs:[],res:['ar7','ar8'],duties:['解析 CAD / BIM / 设备清单','自动构建 3D 数据中心场景','执行工程校验并提交确认'],perms:{read:1,report:1,page:1,order:0,control:0},scope:['A 栋机房','B 栋机房'],rules:{confirm:true,escalate:false,hours:'按任务触发',notify:['FDE 交付工程师']},done:14,rate:'100%',enabled:true},
    {id:'aw2',name:'数字值班工程师',role:'运行监测、告警分析与每日巡检报告',icon:'headset',color:'green',skills:['d-monitor','s-event','d-inspect','s-push','s-page'],kgs:['busway','ups','inrow'],res:['ar1','ar3','ar4','ar8'],duties:['实时监测电力、环境与液冷系统','识别异常并发起协同排查','生成每日巡检报告'],perms:{read:1,report:1,page:1,order:1,control:0},scope:['A 栋机房','B 栋机房','液冷站','10kV 变配电室'],rules:{confirm:true,escalate:false,hours:'7×24 全天候',notify:['值班工程师']},done:538,rate:'99.5%',enabled:true},
    {id:'aw3',name:'液冷系统工程师',role:'CDU、泵组、流量与压力分析',icon:'drop',color:'cyan',skills:['d-cool','s-topo','s-trend','s-kb'],kgs:['inrow','chiller'],res:['ar1','ar2','ar4'],duties:['分析 CDU、泵组的流量与压力','定位液冷回路异常','给出液冷系统处置建议'],perms:{read:1,report:1,page:1,order:0,control:0},scope:['液冷站','A 栋机房','B 栋机房'],rules:{confirm:true,escalate:true,hours:'按任务触发',notify:['设施经理']},done:91,rate:'97.8%',enabled:true},
    {id:'aw4',name:'热环境分析专家',role:'温度分布、热点识别与热风险分析',icon:'thermometer-hot',color:'orange',skills:['d-heat','d-thermal','s-trend','s-page'],kgs:['inrow'],res:['ar1','ar8'],duties:['分析机房温度分布','识别热点与气流异常','评估热风险等级'],perms:{read:1,report:1,page:1,order:0,control:0},scope:['A 栋机房','B 栋机房'],rules:{confirm:true,escalate:true,hours:'按任务触发',notify:['运维主管']},done:66,rate:'98.2%',enabled:true},
    {id:'aw5',name:'预测性维护专家',role:'设备健康度、退化趋势与维护建议',icon:'wrench',color:'gold',skills:['d-health','d-degrade','s-trend','s-kb','s-report'],kgs:['ups','acb','busway'],res:['ar1','ar4','ar5'],duties:['评估设备健康度','预测退化趋势与剩余寿命','生成维护建议'],perms:{read:1,report:1,page:1,order:1,control:0},scope:['A 栋机房','B 栋机房','10kV 变配电室'],rules:{confirm:true,escalate:false,hours:'工作日 08:00–18:00',notify:['运维主管']},done:128,rate:'98.9%',enabled:true},
    {id:'aw6',name:'扩容规划专家',role:'电力容量分析、扩建方案与电气仿真调用',icon:'arrows-out',color:'cyan',skills:['d-cap','d-sim','s-topo','s-report'],kgs:['busway','acb','ion9000'],res:['ar3','ar6'],duties:['分析电力容量与余量','调用电气仿真验证方案','输出扩建方案与风险评估'],perms:{read:1,report:1,page:1,order:0,control:0},scope:['10kV 变配电室','A 栋机房','B 栋机房'],rules:{confirm:true,escalate:false,hours:'按任务触发',notify:['运维主管','IT 负责人']},done:9,rate:'100%',enabled:true}
  ],
  combos:[
    {name:'温升异常排查',desc:'运行监测 → 热点识别 → 液冷分析 → 页面定位',skills:['d-monitor','d-heat','d-thermal','d-cool','s-topo','s-page'],kgs:['inrow','chiller']},
    {name:'预测性维护诊断',desc:'健康度 → 退化趋势 → 知识检索 → 维护建议',skills:['d-health','d-degrade','s-trend','s-kb','s-report'],kgs:['ups','busway']},
    {name:'扩容方案评估',desc:'容量分析 → 电气仿真 → 拓扑校核 → 方案报告',skills:['d-cap','d-sim','s-topo','s-report'],kgs:['busway','acb']}
  ],
  wTpls:[
    {kw:['温','热','机柜'],name:'机柜温升巡视员',role:'持续巡视机柜进风温度，发现热点后定位并提醒',icon:'thermometer',color:'orange',duties:['监测机柜进 / 回风温度','识别热点并在 3D 场景中定位','温升越限时提醒值班工程师'],skills:['d-monitor','d-heat','d-thermal','s-page','s-push'],kgs:['inrow','chiller'],res:['ar1','ar2','ar8'],recs:['d-cool','s-trend'],test:'用近 24 小时数据模拟：识别 A3 列热点 1 处，3D 定位成功，推送提醒 1 条。'},
    {kw:['电池','UPS'],name:'UPS 电池健康专家',role:'评估 UPS 电池健康度并预测剩余寿命',icon:'battery-charging',color:'green',duties:['跟踪电池内阻与单体电压','预测电池剩余寿命','生成更换建议与计划'],skills:['d-health','d-degrade','s-trend','s-report'],kgs:['ups'],res:['ar1','ar4','ar5'],recs:['s-kb','s-push'],test:'模拟 16 台 UPS：识别 1 组电池剩余寿命 < 6 个月，生成更换建议 1 份。'},
    {kw:['PUE','能效','能耗'],name:'PUE 能效优化专家',role:'分析 PUE 构成并给出制冷系统优化建议',icon:'leaf',color:'cyan',duties:['按日跟踪 PUE 与制冷能耗','分析冷源与末端能效','输出优化建议'],skills:['s-query','s-trend','d-cool','s-report'],kgs:['chiller','inrow'],res:['ar1','ar2'],recs:['d-thermal','s-table'],test:'用 11 月数据模拟：PUE 1.31，识别冷冻水温可上调 1℃，预计 PUE 降至 1.28。'}
  ],
  wSuggest:['巡视机柜进风温度，发现热点就在 3D 场景定位并提醒我','评估所有 UPS 电池健康度，每月给出更换建议','分析 PUE 构成并给出制冷优化建议'],
  tTpls:[
    {kw:['温','热'],title:'机柜温升自动排查',goal:'机柜进风温度越限时，协同排查热点、液冷与设备健康，并给出处置工单。',type:'event',event:'机柜进风温度越限',steps:[{w:'aw2',title:'识别温升异常',skills:['d-monitor','s-event']},{w:'aw4',title:'热点识别与气流分析',skills:['d-heat','d-thermal']},{w:'aw3',title:'液冷回路排查',skills:['d-cool','s-topo']},{w:'aw5',title:'设备健康度评估',skills:['d-health']}],deliver:['分析报告','工单建议'],recipients:['值班工程师','运维主管']},
    {kw:['扩容','容量'],title:'IT 扩容评估',goal:'评估新增 IT 负载对供电与制冷的影响，输出扩容方案。',type:'scheduled',date:'2026-12-10',time:'10:00',steps:[{w:'aw6',title:'电力容量分析',skills:['d-cap']},{w:'aw6',title:'电气仿真',skills:['d-sim']},{w:'aw4',title:'热负荷评估',skills:['d-thermal']},{w:'aw6',title:'生成扩容方案',skills:['s-report']}],deliver:['分析报告'],recipients:['运维主管','IT 负责人']},
    {kw:['巡检'],title:'每日机房巡检',goal:'按巡检规范检查电力、环境与液冷系统，生成巡检报告。',type:'recurring',freq:'daily',time:'08:00',steps:[{w:'aw2',title:'巡检数据采集',skills:['d-monitor']},{w:'aw2',title:'生成巡检报告',skills:['d-inspect']},{w:'aw2',title:'推送',skills:['s-push']}],deliver:['分析报告'],recipients:['运维主管']}
  ],
  tSuggest:['机柜温度越限时自动排查并给出处置工单','明天 10 点评估 B 栋新增 2MW IT 负载的扩容方案','每天 8 点生成机房巡检报告发给运维主管'],
  tasks:[
    {id:'at1',urgent:true,title:'A3 列机柜温升异常排查',goal:'A3 列机柜进风温度越限，协同热环境、液冷与预测性维护专家完成排查并给出处置工单。',type:'event',schedule:{date:TODAY,time:'09:58'},trigger:'机柜进风温度越限 · A3-07/08/09',status:'running',created:'2026-11-01',
      steps:[
        {w:'aw2',title:'识别温升异常',skills:['d-monitor','s-event'],st:'done',out:'A3-07~09 进风温度 10 分钟内由 24.1℃ 升至 29.6℃，超阈值 27℃。'},
        {w:'aw4',title:'热点识别与气流分析',skills:['d-heat','d-thermal'],st:'done',out:'热点集中在 A3 列中段，冷通道封闭门开启导致回流。'},
        {w:'aw3',title:'液冷回路排查',skills:['d-cool','s-topo'],st:'running',out:'CDU-2 二次侧流量下降 18%，过滤器压差偏高，建议清洗。'},
        {w:'aw5',title:'设备健康度评估',skills:['d-health'],st:'pending',out:'CDU-2 泵组健康度 76（↓9），建议 72 小时内维护。'},
        {w:'aw2',title:'派发处置工单',skills:['s-page','s-push'],st:'pending',confirm:true,gate:['已核对热点定位与液冷排查结论','工单内容与执行班组无误'],out:'工单：关闭 A3 冷通道门 + 清洗 CDU-2 过滤器 → 值班工程师'}
      ],deliver:['分析报告','工单建议'],recipients:['值班工程师','运维主管'],needConfirm:true,outputs:[],
      result:{name:'A3 列温升排查报告',kind:'报告',summary:'A3 列温升由冷通道门开启与 CDU-2 流量下降叠加导致，处置工单已下发。',metrics:[['最高进风温度','29.6 ℃'],['受影响机柜','3 台'],['CDU-2 流量','-18%'],['处置时限','72 h']],chart:{type:'line',title:'A3-08 进风温度（℃）',labels:['09:40','09:45','09:50','09:55','10:00','10:05','10:10'],values:[24.1,24.3,25.2,27.4,29.6,28.1,26.2]},findings:['冷通道门开启导致热回流。','CDU-2 过滤器压差偏高，二次侧流量下降。','建议 72 小时内完成 CDU-2 泵组维护。'],sources:['InRow 列间空调 知识图谱','液冷系统拓扑']}},
    {id:'at5',title:'华东二期场景构建',goal:'基于华东二期工程资料完成 3D 场景构建、校验与发布。',type:'once',schedule:{date:TODAY,time:'09:10'},status:'confirm',created:TODAY,
      steps:[
        {w:'aw1',title:'解析工程资料',skills:['d-parse'],st:'done',out:'解析 CAD 图纸 46 张、设备清单 1,218 项。'},
        {w:'aw1',title:'生成 3D 场景',skills:['d-build'],st:'done',out:'生成 4 层机房场景，含 812 台机柜。'},
        {w:'aw1',title:'工程校验',skills:['d-verify'],st:'done',out:'发现 3 处位置冲突、1 处回路编号缺失，已标注。'},
        {w:'aw1',title:'发布前人工确认',skills:['s-page'],st:'confirm',confirm:true,gate:['已在 3D 场景中复核 4 处校验问题','确认发布至华东二期运维环境'],out:'确认后发布至华东二期运维环境'}
      ],deliver:['场景校验报告'],recipients:['FDE 交付工程师'],needConfirm:true,outputs:['ao3']},
    {id:'at6',title:'UPS-B2 电池退化预测',goal:'UPS-B2 告警后预测电池剩余寿命并生成维护建议。',type:'event',schedule:{date:TODAY,time:'07:40'},trigger:'UPS 告警 · UPS-B2',status:'error',created:'2026-11-01',
      errorMsg:'数据不足：PDU-3 采集器 07:12 起离线，缺失 2.5 小时数据。可补充离线数据，或待采集器恢复后重试。',
      steps:[{w:'aw5',title:'查询电池历史数据',skills:['s-query','d-degrade'],st:'error',out:'',recover:'已补齐历史数据：UPS-B2 电池组预测剩余寿命 7.5 个月。'},{w:'aw5',title:'生成维护建议',skills:['s-report'],st:'pending',out:'建议 Q1 安排更换，已纳入维护计划。'}],
      deliver:['分析报告'],recipients:['运维主管'],needConfirm:false,outputs:[],
      result:{name:'UPS-B2 电池退化预测',kind:'报告',summary:'UPS-B2 电池组预测剩余寿命 7.5 个月，建议 Q1 安排更换。',metrics:[['剩余寿命','7.5 月'],['健康度','71'],['内阻上升','+15%'],['建议','Q1 更换']],chart:{type:'line',title:'健康度趋势',labels:['7月','8月','9月','10月','11月','12月'],values:[88,85,82,79,75,71]},findings:['健康度月均下降 3.4。','建议与 UPS-B1 同批次一并更换。'],sources:['UPS 不间断电源 知识图谱','预测性维护模型']}},
    {id:'at7',title:'运维主管晨间工作摘要（Plan My Day）',goal:'汇总机房运行状态与待办，生成当日工作计划。',type:'recurring',schedule:{freq:'daily',time:'07:30'},status:'done',created:'2026-11-01',
      steps:[{w:'aw2',title:'汇总运行状态与待办',skills:['s-plan'],st:'done',out:'PUE 1.28，昨日告警 9 条。'}],deliver:['管理摘要'],recipients:['运维主管'],needConfirm:false,outputs:['ao2']},
    {id:'at2',title:'每日机房巡检报告',goal:'按巡检规范检查电力、环境与液冷系统，生成巡检报告。',type:'recurring',schedule:{freq:'daily',time:'08:00'},status:'done',created:'2026-11-01',
      steps:[{w:'aw2',title:'巡检数据采集',skills:['d-monitor'],st:'done',out:'巡检 1,840 个测点。'},{w:'aw2',title:'生成巡检报告',skills:['d-inspect'],st:'done',out:'发现 2 项一般异常。'}],deliver:['分析报告'],recipients:['运维主管'],needConfirm:false,outputs:['ao1']},
    {id:'at3',title:'B 栋 2MW IT 扩容评估',goal:'评估 B 栋新增 2MW IT 负载对供电与制冷的影响，输出扩容方案。',type:'scheduled',schedule:{date:'2026-12-11',time:'10:00'},status:'pending',created:'2026-12-04',
      steps:[{w:'aw6',title:'电力容量分析',skills:['d-cap'],st:'pending',out:'B 栋剩余容量 2.6MW。'},{w:'aw6',title:'电气仿真',skills:['d-sim'],st:'pending',out:'仿真通过，N-1 满足。'},{w:'aw4',title:'热负荷评估',skills:['d-thermal'],st:'pending',out:'需新增 12 台列间空调。'},{w:'aw6',title:'生成扩容方案',skills:['s-report'],st:'pending',out:'扩容方案已生成。'}],deliver:['分析报告'],recipients:['运维主管','IT 负责人'],needConfirm:false,outputs:[]},
    {id:'at4',title:'冷却塔风机健康度周检',goal:'每周评估冷却塔风机健康度与退化趋势。',type:'recurring',schedule:{freq:'weekly',weekday:5,time:'16:00'},status:'pending',created:'2026-11-01',
      steps:[{w:'aw5',title:'健康度评估',skills:['d-health','d-degrade'],st:'pending',out:'8 台风机健康度均 > 80。'},{w:'aw5',title:'生成周检报告',skills:['s-report'],st:'pending',out:'周检报告已生成。'}],deliver:['分析报告'],recipients:['设施经理'],needConfirm:false,outputs:[]}
  ],
  outputs:[
    {id:'ao1',name:'机房巡检报告 · 12/09',kind:'报告',task:'at2',w:'aw2',date:TODAY,time:'08:04',pushed:true,recipients:['运维主管'],summary:'巡检 1,840 个测点，发现 2 项一般异常，PUE 1.28。',metrics:[['巡检测点','1,840'],['异常','2 项'],['PUE','1.28'],['IT 负载','7.4 MW']],chart:{type:'line',title:'24 小时 PUE',labels:['00','04','08','12','16','20'],values:[1.26,1.25,1.28,1.31,1.30,1.27]},findings:['A3 列进风温度偏高 0.8℃。','CDU-2 过滤器压差接近上限。'],sources:['电力与环境监测数据']},
    {id:'ao2',name:'今日工作计划 · 运维主管',kind:'摘要',task:'at7',w:'aw2',date:TODAY,time:'07:31',pushed:true,recipients:['运维主管'],summary:'今日 1 项场景发布待确认，1 项扩容评估准备中。',metrics:[['待决策','1 项'],['重点跟进','2 项'],['昨日告警','9 条'],['PUE','1.28']],chart:{type:'bar',title:'近 7 日告警数',labels:['12/03','12/04','12/05','12/06','12/07','12/08','12/09'],values:[11,8,12,7,6,9,4]},findings:['确认华东二期场景发布。','跟进 UPS-B2 电池告警。'],sources:['任务看板']},
    {id:'ao3',name:'场景校验报告 · 华东二期',kind:'报告',task:'at5',w:'aw1',date:TODAY,time:'09:36',pushed:false,recipients:['FDE 交付工程师'],summary:'华东二期 3D 场景已生成，校验发现 3 处位置冲突、1 处回路编号缺失。',metrics:[['图纸','46 张'],['设备','1,218 项'],['机柜','812 台'],['校验问题','4 处']],chart:{type:'bar',title:'各楼层机柜数',labels:['1F','2F','3F','4F'],values:[186,214,214,198]},findings:['2F B 区 3 处机柜位置与 BIM 冲突。','3F 回路编号 PDU-3F-17 缺失。'],sources:['工程资料库']}
  ]
}
};

/* =====================================================================
   State & helpers
   ===================================================================== */
DATA.semi.activity=[
  {time:'10:21',w:'sw2',txt:'开始「查询数据并计算指标」· Fab2 用电量周对比报表',tone:'cyan'},
  {time:'10:15',w:'user',txt:'电压暂降协同排查 进入人工确认节点：定向推送报告',tone:'orange'},
  {time:'10:15',w:'sw5',txt:'完成经济影响评估：经济损失约 ¥38.6 万',tone:'green'},
  {time:'10:05',w:'user',txt:'厂务经理通过 AI 助手委派「Fab2 用电量周对比报表」',tone:'gold'},
  {time:'09:58',w:'sw3',txt:'暂降源判定为外部电网，置信度 92%',tone:'green'},
  {time:'09:42',w:'sw1',txt:'3 条 PQ 告警聚合为 1 起电压暂降事件，发起协同排查',tone:'orange'},
  {time:'08:51',w:'sw4',txt:'「查询电池内阻」失败：2# UPS 通讯中断',tone:'red'}
];
DATA.aidc.activity=[
  {time:'10:19',w:'aw3',txt:'开始「液冷回路排查」· A3 列机柜温升异常排查',tone:'cyan'},
  {time:'10:12',w:'aw4',txt:'热点集中在 A3 列中段，冷通道封闭门开启导致回流',tone:'green'},
  {time:'09:58',w:'aw2',txt:'A3-07~09 进风温度越限，发起协同排查',tone:'orange'},
  {time:'09:36',w:'user',txt:'华东二期场景构建 进入人工确认节点：发布前确认',tone:'orange'},
  {time:'07:40',w:'aw5',txt:'「查询电池历史数据」失败：PDU-3 采集器离线',tone:'red'}
];
const ui={tab:'home',persona:'mgr',main:'tasks',scn:'semi',taskView:'kanban',taskFilter:'all',skillFilter:'all',wq:'',weekOffset:0,drawer:null,focusTask:null,highlight:null,reject:null};
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=o=>JSON.parse(JSON.stringify(o));
const cur=()=>DATA[ui.scn];
const uid=p=>p+Math.random().toString(36).slice(2,8);
function W(id,D=cur()){if(id==='user')return HUMAN(D);return D.workers.find(w=>w.id===id)||{id,name:'已删除',role:'',icon:'user',color:'dim',skills:[],kgs:[],enabled:false,ghost:true}}
function SK(id){return SKILLS.find(s=>s.id===id)||{id,name:id,icon:'puzzle-piece',cat:'common',desc:''}}
const scnSkills=()=>SKILLS.filter(s=>s.cat==='common'||s.cat===ui.scn);
const av=(w,size='')=>`<span class="av ${size}" style="--c:var(--${w.color||'cyan'})" title="${esc(w.name)}"><i class="ph-fill ph-${w.icon}"></i></span>`;
const pill=(l,tone,p)=>`<span class="pill t-${tone}"><span class="dot ${p?'pulse':''}"></span>${l}</span>`;
const skillChip=id=>{const s=SK(id);return `<span class="chip"><i class="ph ph-${s.icon}"></i>${esc(s.name)}</span>`};
const workersOf=t=>[...new Set(t.steps.map(s=>s.w))];
// Worker name in a compact "name +N" line: first 4 characters, the rest as …
const nm4=n=>[...n].length>4?[...n].slice(0,4).join('')+'…':n;
const avStack=(ids,D=cur())=>`<span class="av-stack">${ids.slice(0,4).map(id=>av(W(id,D),'sm')).join('')}</span>`;
const devImg=d=>`<img src="${IMG+DEV[d].img}" alt="${esc(DEV[d].n)}" loading="lazy">`;
const md=d=>{const [,m,dd]=d.split('-');return `${+m}/${+dd}`};
const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const T0=Date.now();
const nowHM=()=>{const m=10*60+24+Math.floor((Date.now()-T0)/60000);return `${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`};
const HUMAN=D=>({id:'user',name:`${D.user}（真人）`,role:'人工确认节点',icon:'user',color:'gold',skills:[],kgs:[],enabled:true,human:true});
const actor=(s,D=cur())=>s.confirm?HUMAN(D):W(s.w,D);
const GATE_DEFAULT=['已核对结果与交付物','确认推送对象无误'];
function log(D,w,txt,tone='cyan'){D.activity.unshift({time:nowHM(),w,txt,tone});if(D.activity.length>40)D.activity.length=40}

function scheduleText(t){
  const s=t.schedule||{};
  if(t.type==='recurring') return s.freq==='daily'?`每日 ${s.time}`:s.freq==='weekly'?`每${WD[s.weekday]} ${s.time}`:`每月 1 日 ${s.time}`;
  if(t.type==='event') return t.trigger||'等待事件触发';
  if(t.type==='scheduled') return `${md(s.date)} ${s.time}`;
  return s.date?`${md(s.date)} ${s.time} 发起`:'立即执行';
}
function workerState(w,D=cur()){
  if(!w.enabled) return {k:'off',act:'已停用'};
  let res=null;
  for(const t of D.tasks){
    for(const s of t.steps){
      if(s.w!==w.id) continue;
      if(s.st==='error') return {k:'blocked',act:`${s.title} · ${t.title}`,t};
      if(s.st==='running') res={k:'working',act:`正在${s.title} · ${t.title}`,t};
      else if(s.st==='confirm'&&(!res||res.k!=='working')) res={k:'waiting',act:`等待确认：${s.title}`,t};
    }
  }
  if(res) return res;
  const next=D.tasks.filter(t=>t.status==='pending'&&t.steps.some(s=>s.w===w.id))[0];
  return {k:'idle',act:next?`下一项：${next.title}`:'待命中'};
}
function load(w,D=cur()){if(!w.enabled)return 0;const a=D.tasks.filter(t=>['running','confirm','error'].includes(t.status)&&t.steps.some(s=>s.w===w.id)).length,p=D.tasks.filter(t=>t.status==='pending'&&t.steps.some(s=>s.w===w.id)).length;return Math.min(95,10+a*30+p*8)}
function occursOn(t,d){
  const s=t.schedule||{},day=ymd(d);
  if(t.created&&day<t.created&&t.type==='recurring') return false;
  if(t.type==='recurring'){if(s.freq==='daily')return true;if(s.freq==='weekly')return d.getDay()===s.weekday;return d.getDate()===1}
  return !!s.date&&s.date===day;
}
function instStatus(t,d){
  const day=ymd(d);
  if(day<TODAY) return 'done';
  if(day>TODAY) return 'pending';
  if(t.type==='recurring'&&!['running','confirm','error'].includes(t.status)) return t.schedule.time<=nowHM()?'done':'pending';
  return t.status;
}
function toast(msg,tone='green',icon='check-circle'){
  const el=document.createElement('div');el.className='toast';
  el.innerHTML=`<i class="ph-fill ph-${icon}" style="color:var(--${tone})"></i><span>${msg}</span>`;
  $('#toasts').appendChild(el);
  setTimeout(()=>{el.classList.add('out');setTimeout(()=>el.remove(),300)},3600);
}
function highlight(id){ui.highlight=id;setTimeout(()=>{if(ui.highlight===id)ui.highlight=null},2600)}

/* =====================================================================
   Render: shell
   ===================================================================== */
function render(quiet){
  document.body.classList.toggle('quiet',!!quiet);
  // 总览's 场景 / 角色 pickers live at the right end of the top header row
  // header right: 场景 / 角色 pickers on 总览; the current time on 工作区 only
  $('#top-actions').innerHTML=ui.tab==='home'?headPickers(cur()):topClock(); // 总览: 场景/角色 pickers · 工作区: current time
  const fn={home:renderHome,studio:renderStudio}[ui.tab];
  const calScroll=$('#view .cal-grid')?.scrollTop;
  $('#view').innerHTML=fn();
  fitCal(calScroll);
  fitTagRows($('#view'));
  renderBnav();
  if(ui.drawer) renderDrawer();
  if(ui.kpiOv) renderKpiOv();
}
/* Floating bottom nav (touch-first): 总览 (home) | 工作区 (studio).
   On 工作区 the bar widens to show its sub-tabs 任务 / Skills / 数字员工.
   Built once; later renders only toggle state, so the widening animates. */
const BNAV_SUBS=[['tasks','kanban','任务'],['skills','puzzle-piece','Skills'],['workers','identification-badge','数字员工']];
/* 任务日历: everything above the grid stays put — the grid fills the rest of the window and
   scrolls inside itself (its day row pinned). Its scroll position survives the periodic re-render. */
function fitCal(top){
  const g=$('#view .cal-grid');if(!g)return;
  g.classList.add('is-fit');
  const strip=$('#view .event-strip'),nav=$('#bnav');
  const docTop=g.getBoundingClientRect().top+scrollY;
  const below=(strip?strip.offsetHeight+12:0)+(nav?innerHeight-nav.getBoundingClientRect().top+12:24);
  g.style.height=Math.max(320,innerHeight-docTop-below)+'px';
  const extra=document.documentElement.scrollHeight-innerHeight; // page padding etc.: no page scroll
  if(extra>0)g.style.height=Math.max(320,g.offsetHeight-extra)+'px';
  if(top!=null)g.scrollTop=top;
}
addEventListener('resize',()=>{const g=$('#view .cal-grid');if(g)fitCal(g.scrollTop)});
function renderBnav(){
  const nav=$('#bnav');if(!nav)return;
  if(!nav.firstChild) nav.innerHTML=`<button class="bn" data-act="tab" data-arg="home" data-bn="home"><i class="ph-fill ph-squares-four"></i><span>总览</span></button><button class="bn" data-act="tab" data-arg="studio" data-bn="studio"><i class="ph-fill ph-briefcase"></i><span>工作区</span></button><div class="bn-subs" role="group" aria-label="工作区">${BNAV_SUBS.map(([k,i,l])=>`<button class="bn-sub" data-act="main" data-arg="${k}" data-bn="${k}"><i class="ph-fill ph-${i}"></i><span>${l}</span></button>`).join('')}</div>`;
  const ws=ui.tab==='studio',sub=ui.main==='kg'?'skills':ui.main;
  nav.classList.toggle('is-open',ws);
  const shade=$('#wsShade');if(shade)shade.hidden=!ws;
  nav.querySelectorAll('[data-bn]').forEach(b=>{const k=b.dataset.bn,on=k==='home'?!ws:k==='studio'?ws:ws&&sub===k;b.classList.toggle('on',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  nav.querySelectorAll('.bn-sub').forEach(b=>{b.tabIndex=ws?0:-1});
  nav.querySelector('.bn-subs').toggleAttribute('aria-hidden',!ws);
}
// Current demo time: header top right on 工作区 only (not on 总览, never inside the 工作区 views)
const topClock=()=>`<span class="top-clock" aria-label="当前时间">12 月 9 日 周三 <b>${nowHM()}</b></span>`;
setInterval(()=>{const c=document.querySelector('.as .top-clock b');if(c)c.textContent=nowHM()},20000);
// A view-switch tab group (.seg) in the actions is pulled to the left, next to the title; other actions stay right
const mainHead=(title,sub,actions)=>{const seg=(actions.match(/<div class="seg"[^>]*>[\s\S]*?<\/div>/)||[''])[0],rest=seg?actions.replace(seg,''):actions;
  return `<div class="main-head enter"><div class="mh-left"><div><h2 class="h2">${title}</h2>${sub?`<p class="sub">${sub}</p>`:''}</div>${seg}</div><div class="head-actions">${rest}</div></div>`};

/* =====================================================================
   Tab 1 · 工作台
   ===================================================================== */
function renderHome(){
  const D=cur();
  const working=D.workers.filter(w=>workerState(w,D).k==='working').length;
  const onDuty=D.workers.filter(w=>w.enabled).length;
  const attn=D.tasks.filter(t=>t.status==='confirm'||t.status==='error');
  const running=D.tasks.filter(t=>t.status==='running');
  const todayOut=D.outputs.filter(o=>o.date===TODAY);
  const nConf=attn.filter(t=>t.status==='confirm').length,nErr=attn.length-nConf;

  // act: [data-act, data-arg] — default opens that tile's overlay
  const kpi=(key,l,v,icon,tone,s,d,act=['kpiOv',key])=>`<button class="panel kpi kpi-btn enter" style="animation-delay:${d}ms" data-act="${act[0]}" data-arg="${act[1]}"${act[0]==='kpiOv'?' aria-haspopup="dialog"':''}><div class="kpi-icon t-${tone}"><i class="ph-fill ph-${icon}"></i></div><div><div class="kpi-l">${l}</div><div class="kpi-v">${v}</div><div class="kpi-s">${s}</div></div><i class="ph-bold ph-arrows-out-simple kpi-more" aria-hidden="true"></i></button>`;

  return `<div class="page home">
  <div class="home-main">
  <section class="hero enter">
    <div>
      <div class="greet-row"><h1 class="h1">早上好，${greetPick('grole',roleAv(ui.scn==='semi'?ui.persona:'',D.user,'scn-ic'),D.user,roleMenu(D),'切换角色',singleRole())}</h1></div>
      <div class="greet-sub">以下是 ${SCN_SHORT[ui.scn]} 运营概况：</div>
    </div>
  </section>
  <section class="kpis">
    ${kpi('workers','在岗数字员工',`${onDuty}<small> / ${D.workers.length}</small>`,'users-three','purple',`${working} 位工作中`,40)}
    ${kpi('running','执行中任务',running.length,'spinner-gap','cyan',`共 ${D.tasks.length} 项任务`,90,['main','tasks'])}
    ${kpi('outputs','今日成果',todayOut.length,'files','green',`${todayOut.filter(o=>o.pushed).length} 份已推送`,140)}
  </section>
  <section class="attn-wrap enter" style="animation-delay:120ms">
    <div class="panel-head"><div class="panel-title"><i class="ph-fill ph-hand-palm" style="color:var(--orange)"></i>待你处理${attn.length?`<span class="attn-n" title="${nConf} 项待确认 · ${nErr} 项异常">${attn.length} 项</span>`:''}</div>${attn.length?`<button class="link attn-more-btn" data-act="kpiOv" data-arg="attn" aria-haspopup="dialog">查看详情<i class="ph-bold ph-arrow-up-right"></i></button>`:''}</div>
    <div class="panel-body">${attn.length?attn.map(attnCard).join(''):`<div class="empty"><i class="ph-fill ph-check-circle"></i>暂无待处理事项，数字员工运行正常。</div>`}</div>
  </section>
  <div class="home-foot enter" style="animation-delay:200ms"><button class="btn btn-ghost" data-act="newWorker"><i class="ph-bold ph-user-plus"></i>新建数字员工</button><button class="btn btn-primary" data-act="newTask"><i class="ph-bold ph-plus"></i>新建任务</button></div>
  </div>
  </div>`;
}
function attnCard(t){
  const conf=t.status==='confirm';
  const s=t.steps.find(x=>x.st===(conf?'confirm':'error'))||{};
  return `<div class="attn ${conf?'is-confirm':'is-error'}">
    <div class="attn-icon"><i class="ph-fill ph-${conf?'hand-palm':'warning-circle'}"></i></div>
    <div class="attn-main">
      <div class="attn-title">${t.urgent?'<span class="pill t-red">紧急</span>':''}${esc(t.title)} ${pill(TS[t.status].l,TS[t.status].tone)}</div>
      <div class="attn-text">${conf?`<b>${esc(s.title)}：</b>${esc(s.out)}`:esc(t.errorMsg)}</div>
      <div class="attn-meta">${(ws=>avStack(ws.slice(0,3))+(ws.length?`<span class="tc-who"><span class="tc-wn" title="${esc(W(ws[0]).name)}">${esc(nm4(W(ws[0]).name))}</span>${ws.length>1?`<span class="tc-more">+${ws.length-1}</span>`:''}</span>`:''))(workersOf(t))}<span><i class="ph ph-${TT[t.type].i}"></i> ${esc(scheduleText(t))}</span></div>
    </div>
    <div class="attn-acts">${conf?`<button class="btn btn-primary btn-sm" data-act="openTask" data-arg="${t.id}"><i class="ph-bold ph-list-checks"></i>核对并确认</button>`:`<button class="btn btn-ghost btn-sm" data-act="openTask" data-arg="${t.id}"><i class="ph-bold ph-wrench"></i>处理异常</button>`}</div>
  </div>`;
}
function collabView(t,D){
  const done=t.steps.filter(s=>s.st==='done').length;
  const lastDone=[...t.steps].reverse().find(s=>s.st==='done'&&s.out);
  const curS=t.steps.find(s=>['running','confirm','error'].includes(s.st));
  return `<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:2px">
      <span class="ttype ${t.type==='event'?'event':''}"><i class="ph-bold ph-${TT[t.type].i}"></i>${TT[t.type].l}</span>
      <b style="font-size:1rem">${esc(t.title)}</b>${pill(TS[t.status].l,TS[t.status].tone,t.status==='running')}
      <span class="muted" style="font-size:.74rem;margin-left:auto">${done} / ${t.steps.length} 步 · 按预定义 SOP 协作</span></div>
    <div class="flow">${t.steps.map(s=>{const w=actor(s,D);const b={done:'<span class="fbadge done"><i class="ph-bold ph-check"></i></span>',confirm:'<span class="fbadge confirm"><i class="ph-bold ph-hand-palm"></i></span>',error:'<span class="fbadge error">!</span>'}[s.st]||'';
      return `<div class="fnode s-${s.st}"><div class="fav">${av(w)}${b}</div><div class="fname">${esc(w.name)}</div><div class="fstep">${esc(s.title)}</div></div>`}).join('')}</div>
    ${curS?`<div class="latest"><i class="ph-fill ph-${curS.st==='running'?'circle-notch':'hand-palm'}" style="color:${TS[curS.st==='running'?'running':curS.st].c}"></i><div style="flex:1"><div class="lk">${curS.st==='running'?'正在进行':curS.st==='error'?'执行异常':'等待人工确认'} · ${esc(actor(curS,D).name)}</div>${curS.st==='running'?`${esc(curS.title)} <span class="typing"><i></i><i></i><i></i></span>`:esc(curS.out)}</div></div>`:''}
    ${lastDone?`<div class="latest"><i class="ph-fill ph-flag-checkered" style="color:var(--green)"></i><div style="flex:1"><div class="lk">最新阶段成果 · ${esc(W(lastDone.w,D).name)}</div>${esc(lastDone.out)}</div><button class="btn btn-ghost btn-sm" data-act="openTask" data-arg="${t.id}">详情</button></div>`:''}`;
}
/* ---------------------------------------------------------------------
   KPI overlays — clicking a 工作台 KPI tile opens its related detail:
   team + activity, items awaiting you + their progress, and today's /
   earlier outputs. (执行中任务 goes straight to the 团队与任务 tab.)
   Re-rendered on every render() so it stays live while open.
   --------------------------------------------------------------------- */
const KPI_OV={
  workers:{icon:'users-three',tone:'purple',title:'在岗数字员工'},
  attn:{icon:'hand-palm',tone:'orange',title:'待你处理'},
  outputs:{icon:'files',tone:'green',title:'今日成果'}
};
const ovPanel=(icon,title,body,extra='',color='')=>`<section class="panel"><div class="panel-head"><div class="panel-title"><i class="ph-fill ph-${icon}"${color?` style="color:var(--${color})"`:''}></i>${title}</div>${extra}</div><div class="panel-body">${body}</div></section>`;
function collabPanel(list,D,title){
  const ft=list.find(t=>t.id===ui.focusTask)||list[0];
  const pills=list.length>1?`<div class="focus-pills">${list.map(t=>`<button class="fchip ${t===ft?'on':''}" data-act="focusTask" data-arg="${t.id}">${esc(t.title)}</button>`).join('')}</div>`:'';
  return ovPanel('users-three',title,ft?collabView(ft,D):`<div class="empty"><i class="ph ph-coffee" style="color:var(--text-dim)"></i>当前没有进行中的协作任务。</div>`,pills);
}
function kpiOvBody(key,D){
  const states=D.workers.map(w=>({w,s:workerState(w,D)}));
  const attn=D.tasks.filter(t=>t.status==='confirm'||t.status==='error');
  const active=D.tasks.filter(t=>t.status==='running'||t.status==='confirm');
  const todayOut=D.outputs.filter(o=>o.date===TODAY);
  const byTime=(a,b)=>(b.date+b.time).localeCompare(a.date+a.time);
  if(key==='workers'){
    const working=states.filter(x=>x.s.k==='working').length,onDuty=D.workers.filter(w=>w.enabled).length;
    return {sub:`${onDuty} / ${D.workers.length} 位在岗 · ${working} 位工作中`,html:`<div class="kov-grid">
      ${ovPanel('identification-badge','数字员工团队',states.map(({w,s})=>`<button class="row" data-act="openWorker" data-arg="${w.id}">${av(w)}<div class="row-main"><div class="row-title">${esc(w.name)}</div><div class="row-sub">${esc(s.act)}</div></div>${pill(WS[s.k].l,WS[s.k].tone,WS[s.k].p)}</button>`).join(''),`<button class="link" data-act="ovGo" data-arg="main:workers">管理<i class="ph-bold ph-arrow-right"></i></button>`)}
      ${ovPanel('pulse','协作动态',`<div class="feed">${D.activity.slice(0,10).map(a=>{const w=W(a.w,D);return `<div class="fi"><span class="fi-time">${a.time}</span>${av(w,'sm')}<span class="fi-txt"><b>${esc(w.name)}</b> ${esc(a.txt)}</span><span class="fi-dot" style="background:var(--${a.tone})"></span></div>`}).join('')}</div>`,`<span class="pill t-green"><span class="dot pulse"></span>实时</span>`)}
    </div>`};
  }
  if(key==='attn'){
    const nConf=attn.filter(t=>t.status==='confirm').length;
    return {sub:`${nConf} 项待确认 · ${attn.length-nConf} 项异常`,html:`
      ${ovPanel('hand-palm','待你处理',attn.length?attn.map(attnCard).join(''):`<div class="empty"><i class="ph-fill ph-check-circle"></i>暂无待处理事项，数字员工运行正常。</div>`,'','orange')}
      ${attn.length?collabPanel(attn,D,'协作进度'):''}`};
  }
  const earlier=D.outputs.filter(o=>o.date!==TODAY).sort(byTime).slice(0,6);
  return {sub:`今日 ${todayOut.length} 份 · ${todayOut.filter(o=>o.pushed).length} 份已推送`,html:`<div class="kov-grid">
    ${ovPanel('files','今日成果',todayOut.length?todayOut.sort(byTime).map(o=>outputRow(o,D)).join(''):`<div class="empty"><i class="ph ph-files" style="color:var(--text-dim)"></i>今日暂无成果。</div>`)}
    ${ovPanel('clock-counter-clockwise','更早成果',earlier.length?earlier.map(o=>outputRow(o,D)).join(''):`<div class="empty">暂无更早成果。</div>`)}
  </div>`};
}
function renderKpiOv(){
  const key=ui.kpiOv,D=cur(),m=KPI_OV[key];if(!m)return;
  const {sub,html}=kpiOvBody(key,D);
  // Drawers sit under the overlay: rows that open one close the overlay first
  const body=html.replace(/data-act="open(Task|Worker)" data-arg="([^"]+)"/g,(_,t,id)=>`data-act="ovGo" data-arg="${t.toLowerCase()}:${id}"`);
  const inner=`<div class="m-head"><span class="kpi-icon t-${m.tone}"><i class="ph-fill ph-${m.icon}"></i></span><div class="dr-id"><div class="dr-kicker">${D.label} · 工作台</div><div class="dr-title">${m.title}</div><div class="dr-sub">${sub}</div></div>${closeBtn('closeModal')}</div><div class="m-body kov-body">${body}</div>`;
  const cur_=$('#modal-root .modal.kov');
  if(cur_&&cur_.dataset.key===key){const b=cur_.querySelector('.m-body'),sc=b.scrollTop;cur_.innerHTML=inner;cur_.querySelector('.m-body').scrollTop=sc;return}
  $('#modal-root').innerHTML=mwrap(inner,'kov');
  $('#modal-root .modal').dataset.key=key;
}
function outputRow(o,D){
  const k={报告:['file-text','cyan'],报表:['table','green'],摘要:['sun-horizon','gold']}[o.kind]||['file','cyan'];
  return `<button class="row" data-act="openOutput" data-arg="${o.id}"><span class="otile t-${k[1]}"><i class="ph-fill ph-${k[0]}"></i></span><div class="row-main"><div class="row-title">${esc(o.name)}</div><div class="row-sub">${esc(W(o.w,D).name)} · ${md(o.date)} ${o.time}</div></div>${o.pushed?`<span class="pill t-green"><i class="ph-bold ph-paper-plane-tilt"></i>已推送 ${o.recipients.length} 人</span>`:pill('待确认推送','orange')}</button>`;
}

/* =====================================================================
   Tab 2 · 团队与任务 — tasks fill the main area; 数字员工 and Skills sit
   in a left column. The column's headers swap the main area to the full
   worker / Skills / knowledge-graph libraries.
   ===================================================================== */
function renderStudio(){
  const D=cur(),sk=scnSkills(),nKg=Object.keys(KGS).length;
  const main={tasks:renderTasks,workers:renderWorkers,skills:renderSkills,kg:renderSkills}[ui.main]();
  const domain=sk.filter(s=>s.cat!=='common'),shown=[...domain,...sk.filter(s=>s.cat==='common')].slice(0,12);
  return `<div class="page studio">
  <div class="studio-grid">
    <aside class="side enter">
      <!-- 工作区 left column: two panels, each one tap target to its library page (no per-item actions, no 新建 here) -->
      <div class="side-panel" role="button" tabindex="0" data-act="main" data-arg="workers" aria-label="查看全部数字员工">
        <div class="side-title"><i class="ph-fill ph-identification-badge"></i>全部数字员工<span class="cnt">${D.workers.length}</span><button class="link side-more" data-act="main" data-arg="workers">查看详情<i class="ph-bold ph-arrow-up-right"></i></button></div>
        <div class="side-list">${D.workers.map(w=>{const st=workerState(w,D),m=WS[st.k],quiet=st.k==='idle'||st.k==='off';/* idle / off: no dot, caption only on hover */return `<div class="side-w ${ui.highlight===w.id?'hl':''} ${w.enabled?'':'is-off'}"${quiet?` title="${esc(st.act)}"`:''}>${av(w,'sm')}<span class="sw-main"><b>${esc(w.name)}</b>${quiet?'':`<small title="${m.l}"><span class="sw-cdot dot ${m.p?'pulse':''}" style="color:var(--${m.tone})"></span><span>${esc(st.act)}</span></small>`}</span></div>`}).join('')}</div>
      </div>
      <div class="side-panel" role="button" tabindex="0" data-act="main" data-arg="skills" aria-label="查看 Skills 库">
        <div class="side-title"><i class="ph-fill ph-puzzle-piece"></i>Skills<span class="cnt">${sk.length}</span><button class="link side-more" data-act="main" data-arg="skills">查看详情<i class="ph-bold ph-arrow-up-right"></i></button></div>
        <div class="chips side-chips">${shown.map(s=>`<span class="chip" title="${esc(s.desc)}"><i class="ph ph-${s.icon}" style="color:var(--${s.cat==='common'?'cyan':'purple'})"></i>${esc(s.name)}</span>`).join('')}${sk.length>shown.length?`<span class="chip more">+${sk.length-shown.length}</span>`:''}</div>
        <div class="side-row"><span class="kg-rot">${Object.keys(KGS).filter(d=>D.devCount[d]).map((d,k)=>`<span class="kg-rot-i ${k===(ui.kgRot||0)%Math.max(1,Object.keys(KGS).filter(x=>D.devCount[x]).length)?'on':''}">${devImg(d)}</span>`).join('')}</span><span class="sw-main"><b>设备知识图谱</b><small>可挂载给数字员工</small></span><span class="cnt">${nKg}</span></div>
        <div class="side-row"><span class="otile t-purple" style="width:26px;height:26px;border-radius:8px;font-size:14px"><i class="ph-fill ph-stack"></i></span><span class="sw-main"><b>推荐技能组合</b><small>一键生成数字员工</small></span><span class="cnt">${D.combos.length}</span></div>
      </div>
    </aside>
    <section class="studio-main">${main}</section>
  </div></div>`;
}

/* =====================================================================
   Main views · 数字员工
   ===================================================================== */
function renderWorkers(){
  return `${mainHead('全部数字员工','',
    `<label class="search"><i class="ph ph-magnifying-glass"></i><input data-input="wq" placeholder="搜索名称、职责或 Skill" value="${esc(ui.wq)}"></label><button class="btn btn-primary" data-act="newWorker"><i class="ph-bold ph-plus"></i>新建数字员工</button>`)}
  <div class="wgrid" id="wgrid">${workerGrid()}</div>`;
}
/* Worker cards show one row of Skill tags: hide tags from the end until the row fits, and count them in "+N". */
function fitTagRows(root=document){
  root.querySelectorAll('.as .wc-meta').forEach(row=>{
    const chips=[...row.querySelectorAll('.chip:not(.more)')],more=row.querySelector('.chip.more');if(!more)return;
    chips.forEach(c=>c.hidden=false);more.hidden=true;
    const over=()=>row.scrollWidth>row.clientWidth+1;
    if(!over())return;
    more.hidden=false;let n=0;
    for(let i=chips.length-1;i>=0&&over();i--){chips[i].hidden=true;more.textContent='+'+(++n)}
  });
}
window.addEventListener('resize',()=>fitTagRows());
// 设备知识图谱 sidebar thumbnail: one tile that cross-fades through every built device graph
setInterval(()=>{ui.kgRot=(ui.kgRot||0)+1;document.querySelectorAll('.as .kg-rot').forEach(r=>{const it=r.querySelectorAll('.kg-rot-i');if(!it.length)return;it.forEach((x,k)=>x.classList.toggle('on',k===ui.kgRot%it.length))})},2000);
// left-column panels are div role=button: Enter / Space activate them like a click
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('.side-panel')){e.preventDefault();e.target.click()}});
// Card footer status as 前缀：detail; only the prefix takes the status colour (workerState().act stays as-is elsewhere)
function statusParts(s){
  if(s.k==='waiting') return ['等待确认',s.act.replace(/^等待确认：/,'')];
  if(s.k==='working') return ['执行中',s.act.replace(/^正在/,'')];
  if(s.k==='blocked') return ['告警',s.act];
  if(s.k==='off') return ['已停用','暂停接收任务'];
  return s.act.startsWith('下一项：')?['下一项',s.act.slice(4)]:['空闲',s.act];
}
function workerGrid(){
  const D=cur(),q=ui.wq.trim();
  const list=D.workers.filter(w=>!q||w.name.includes(q)||w.role.includes(q)||w.skills.some(id=>SK(id).name.includes(q)));
  return list.map((w,i)=>{
    const s=workerState(w,D),m=WS[s.k];
    return `<button class="wcard enter ${ui.highlight===w.id?'hl':''} ${w.enabled?'':'is-off'}" style="animation-delay:${i*40}ms" data-act="openWorker" data-arg="${w.id}">
      <div class="wc-top">${av(w,'lg')}<div class="wc-id"><div class="wc-name">${esc(w.name)}</div><div class="wc-sub">${w.kgs.length?`${w.kgs.length} 项图谱`:'未搭载图谱'}</div></div></div>
      <div class="wc-role">${esc(w.role)}</div>
      <div class="wc-meta">${w.skills.map(skillChip).join('')}<span class="chip more" hidden>+0</span></div>
      <div class="wc-foot"><span class="wc-act tone-${m.tone}"><i class="ph ph-${s.k==='working'?'activity':s.k==='blocked'?'warning':'clock'}"></i><span>${(([k,d])=>`<span class="wc-k">${k}</span>：${esc(d)}`)(statusParts(s))}</span></span></div>
    </button>`;
  }).join('')+(q?'':`<button class="add-card enter" data-act="newWorker"><span class="plus"><i class="ph-bold ph-plus"></i></span><b>新建数字员工</b><span>一句话描述需求，自动生成配置</span></button>`);
}

/* =====================================================================
   Main views · Skills（含设备知识图谱）
   ===================================================================== */
function renderSkills(){
  const D=cur();
  const seg=`<div class="seg"><button class="${ui.main==='skills'?'on':''}" data-act="main" data-arg="skills"><i class="ph ph-puzzle-piece"></i>Skills 能力</button><button class="${ui.main==='kg'?'on':''}" data-act="main" data-arg="kg"><i class="ph ph-graph"></i>设备知识图谱</button></div>`;
  if(ui.main==='kg') return renderKgLib(seg);
  const all=scnSkills();
  const list=all.filter(s=>ui.skillFilter==='all'||(ui.skillFilter==='common'?s.cat==='common':s.cat!=='common'));
  const users=id=>D.workers.filter(w=>w.skills.includes(id)).map(w=>w.id);
  return `${mainHead('Skills 库','',
    `${seg}<button class="btn btn-primary" data-act="newSkill"><i class="ph-bold ph-plus"></i>新建 Skill</button>`)}
  <div class="sec-head enter"><div class="sec-h">推荐技能组合</div></div>
  <div class="combos">${D.combos.map((c,i)=>`<button class="panel combo enter" style="animation-delay:${60+i*50}ms" data-act="useCombo" data-arg="${i}">
      <div class="combo-name"><i class="ph-fill ph-stack"></i>${esc(c.name)}<span class="link combo-go"><i class="ph-bold ph-plus"></i>新建数字员工</span></div><div class="combo-desc">${esc(c.desc)}</div>
      <div class="chips">${c.skills.map(id=>`<span class="chip" title="${esc(SK(id).name)}"><i class="ph ph-${SK(id).icon}"></i>${esc(SK(id).name)}</span>`).join('')}</div></button>`).join('')}</div>
  <div class="sec-head enter"><div class="sec-h">全部 Skills</div></div>
  <div class="toolbar enter">
    <div class="filters">
      ${[['all','全部',all.length],['common','通用',all.filter(s=>s.cat==='common').length],['domain',(ui.scn==='semi'?'SEMI':'AIDC')+' 专业',all.filter(s=>s.cat!=='common').length]].map(([k,l,n])=>`<button class="fchip ${ui.skillFilter===k?'on':''}" data-act="skillFilter" data-arg="${k}">${l}<span class="n">${n}</span></button>`).join('')}
    </div>
  </div>
  <div class="sgrid">${list.map((s,i)=>{const u=users(s.id);return `<button class="scard enter ${ui.highlight===s.id?'hl':''}" style="animation-delay:${Math.min(i,16)*25}ms" data-act="openSkill" data-arg="${s.id}">
      <div class="sc-top"><span class="sicon t-${s.cat==='common'?'cyan':'purple'}"><i class="ph-fill ph-${s.icon}"></i></span><div><div class="sc-name">${esc(s.name)}</div><div class="sc-cat">${CAT_L[s.cat]}</div></div>${s.cat==='common'?'<span class="sc-reuse"><i class="ph-bold ph-arrows-left-right"></i>跨场景</span>':''}</div>
      <div class="sc-desc">${esc(s.desc)}</div>
      <div class="sc-foot">${u.length?`${avStack(u.slice(0,3))}<span class="tc-who"><span class="tc-wn" title="${esc(W(u[0]).name)}">${esc(nm4(W(u[0]).name))}</span>${u.length>1?`<span class="tc-more">+${u.length-1} 位搭载</span>`:''}</span>`:'<span class="dim">暂未搭载</span>'}</div>
    </button>`}).join('')}</div>`;
}
function renderKgLib(seg){
  const D=cur();
  const built=Object.keys(KGS);
  const mountedBy=d=>D.workers.filter(w=>w.kgs.includes(d)).map(w=>w.id);
  return `${mainHead('设备知识图谱','',
    `${seg}<button class="btn btn-primary" data-act="newKg"><i class="ph-bold ph-plus"></i>新建设备知识图谱</button>`)}
  <div class="kb-grid enter">${DEV_ORDER.filter(d=>KGS[d]).map(d=>{const k=KGS[d],m=mountedBy(d),online=D.devCount[d];return `<button class="kb-card ${ui.highlight===d?'hl':''}" data-act="openKg" data-arg="${d}">
      ${online?`<span class="kb-badge t-green">本场景 ${online} 台</span>`:''}
      <span class="kb-media">${devImg(d)}</span><span class="kb-name">${esc(kgName(d))}</span>
      <span class="kb-stat">${k.e} 实体 · ${k.r} 关系 · ${k.c} 张知识卡片</span>
      <span class="kb-foot">${m.length?`${avStack(m)} ${m.length} 位数字员工挂载`:'暂未挂载'}</span></button>`}).join('')}
    <button class="kb-card kb-card--add" data-act="newKg"><span class="kb-media"><i class="ph-bold ph-plus"></i></span><span class="kb-name">为设备新建知识图谱<br>每类设备仅可创建一个</span></button></div>`;
}

/* =====================================================================
   Main views · 任务与日程
   ===================================================================== */
function renderTasks(){
  const D=cur();
  const types=['all','once','scheduled','recurring','event'];
  const cnt=k=>k==='all'?D.tasks.length:D.tasks.filter(t=>t.type===k).length;
  const filt=D.tasks.filter(t=>ui.taskFilter==='all'||t.type===ui.taskFilter);
  const tb=`  <div class="toolbar enter"><div class="filters">${types.map(k=>`<button class="fchip ${ui.taskFilter===k?'on':''}" data-act="taskFilter" data-arg="${k}">${k==='all'?'全部':`<i class="ph ph-${TT[k].i}"></i>${TT[k].l}`}<span class="n">${cnt(k)}</span></button>`).join('')}</div>
  </div>
`;
  return `${mainHead('任务与日程','',
    `<div class="seg"><button class="${ui.taskView==='kanban'?'on':''}" data-act="taskView" data-arg="kanban"><i class="ph ph-kanban"></i>任务看板</button><button class="${ui.taskView==='calendar'?'on':''}" data-act="taskView" data-arg="calendar"><i class="ph ph-calendar-blank"></i>任务日历</button></div><button class="btn btn-primary" data-act="newTask"><i class="ph-bold ph-plus"></i>新建任务</button>`)}
  ${ui.taskView==='kanban'?tb+kanban(filt,D):calendar(filt,D,tb)}`;
}
function kanban(list,D){
  const cols=['pending','running','confirm','done','error'];
  return `<div class="kanban enter">${cols.map(c=>{const items=list.filter(t=>t.status===c);return `<div class="kcol"><div class="khead"><span class="dot" style="background:${TS[c].c}"></span>${TS[c].l}<span class="cnt">${items.length}</span></div>
    ${items.length?items.map(t=>taskCard(t,D)).join(''):'<div class="kempty">暂无任务</div>'}</div>`}).join('')}</div>`;
}
function taskCard(t,D){
  const done=t.steps.filter(s=>s.st==='done').length,pct=Math.round(done/t.steps.length*100);
  const note=t.status==='error'?t.errorMsg:t.status==='confirm'?(t.steps.find(s=>s.st==='confirm')||{}).out:'';
  return `<button class="tcard ${ui.highlight===t.id?'hl':''}" data-act="openTask" data-arg="${t.id}">
    <div class="tc-top"><span class="ttype ${t.type==='event'?'event':''}"><i class="ph-bold ph-${TT[t.type].i}"></i>${TT[t.type].l}</span>${t.type==='event'?'':`<span class="tc-time">${esc(scheduleText(t))}</span>`}</div>
    <div class="tc-title">${t.urgent?'<span class="pill t-red" style="height:20px;margin-right:6px;vertical-align:1px">紧急</span>':''}${esc(t.title)}</div>
    ${note?`<div class="tc-note">${esc(note)}</div>`:''}
    ${['running','confirm','error'].includes(t.status)?`<div class="tc-prog"><div class="bar t-${t.status}"><i style="width:${pct}%"></i></div></div>`:''}
    <div class="tc-foot">${(ws=>avStack(ws.slice(0,3),D)+(ws.length?`<span class="tc-who"><span class="tc-wn">${esc(W(ws[0],D).name)}</span>${ws.length>1?`<span class="tc-more">+${ws.length-1}</span>`:''}</span>`:''))(workersOf(t))}</div>
  </button>`;
}
/* Task calendar: Google-Calendar-style time grid (07:00–19:00). Tasks have no duration,
   so each block spans a nominal 30 min; overlapping blocks share the column side by side. */
const CAL={h0:7,h1:19,hp:72,slot:30}; // hp: px per hour (taller grid)
const calMin=s=>{const [h,m]=String(s).split(':').map(Number);return h*60+(m||0)};
const calTop=m=>Math.max(0,Math.min((CAL.h1-CAL.h0)*CAL.hp-CAL.slot/60*CAL.hp,(m-CAL.h0*60)/60*CAL.hp));
// Overlapping tasks stack vertically: a block that would overlap the previous one is pushed just below it.
// Its true slot is shown as a .cg-span fill when the block is hovered, focused or opened.
const calSlotH=()=>CAL.slot/60*CAL.hp-3;
function calLayout(items){
  const ev=items.map(t=>({t,start:calMin(t.schedule.time)})).sort((a,b)=>a.start-b.start);
  let bottom=-Infinity;
  ev.forEach(e=>{e.trueTop=calTop(e.start);e.top=Math.max(e.trueTop,bottom+3);bottom=e.top+calSlotH()});
  return ev;
}
function calSpan(btn,cls,on){const col=btn.closest('.cg-col');col?.querySelector(`.cg-span[data-span="${btn.dataset.arg}"]`)?.classList.toggle(cls,on)}
['mouseover','focusin'].forEach(ev=>document.addEventListener(ev,e=>{const b=e.target.closest?.('.cg-col .ci');if(b)calSpan(b,'hover',true)}));
['mouseout','focusout'].forEach(ev=>document.addEventListener(ev,e=>{const b=e.target.closest?.('.cg-col .ci');if(b&&!b.contains(e.relatedTarget))calSpan(b,'hover',false)}));
document.addEventListener('click',e=>{const b=e.target.closest?.('.cg-col .ci');if(!b)return;document.querySelectorAll('.cg-span.sel').forEach(x=>x.classList.remove('sel'));ui.calSel=b.closest('.cg-col').dataset.day;calSpan(b,'sel',true)},true);
function calendar(list,D,tb=''){
  const start=new Date(2026,11,7+ui.weekOffset*7);
  const days=[...Array(7)].map((_,i)=>new Date(start.getFullYear(),start.getMonth(),start.getDate()+i));
  return `<div class="enter"><div class="cal-head">
      <span class="cal-nav"><button class="icon-btn" data-act="week" data-arg="-1"><i class="ph-bold ph-caret-left"></i></button><button class="btn btn-ghost btn-sm" data-act="week" data-arg="0">本周</button><button class="icon-btn" data-act="week" data-arg="1"><i class="ph-bold ph-caret-right"></i></button></span>
      <b>${days[0].getFullYear()}年${days[0].getMonth()+1}月${days[0].getDate()}日 – ${days[6].getMonth()+1}月${days[6].getDate()}日</b>
</div>
    ${tb.replace(/<\/div>\s*$/,`<span class="muted" style="font-size:.74rem;display:flex;gap:12px">${['done','running','confirm','pending'].map(k=>k==='done'?`<span><i class="ph-bold ph-check" style="vertical-align:-1px"></i> ${TS[k].l}</span>`:`<span><span class="tl-dot s-${k}" style="display:inline-block;vertical-align:-1px"></span> ${TS[k].l}</span>`).join('')}</span></div>`)}<div class="cal-grid" style="--hp:${CAL.hp}px;--cols:56px ${days.map(d=>ymd(d)===TODAY?'minmax(0,1.6fr)':'minmax(0,1fr)').join(' ')}">
      <div class="cg-head"><div class="cg-gutter"></div>${days.map(d=>{const today=ymd(d)===TODAY;return `<div class="cg-day ${today?'today':''}"><span>${WD[d.getDay()]}</span><b>${d.getDate()}</b></div>`}).join('')}</div>
      <div class="cg-body" style="height:${(CAL.h1-CAL.h0)*CAL.hp}px">
        <div class="cg-times">${[...Array(CAL.h1-CAL.h0)].map((_,k)=>k?`<span style="top:${k*CAL.hp}px">${String(CAL.h0+k).padStart(2,'0')}:00</span>`:'').join('')}</div>
        ${days.map(d=>{const day=ymd(d),items=list.filter(t=>occursOn(t,d)&&t.schedule&&t.schedule.time);
          const now=day===TODAY?calMin(nowHM()):-1;
          const lay=calLayout(items),sel=ui.calSel===day?ui.drawer?.id:null;
          return `<div class="cg-col ${day===TODAY?'today':''}" data-day="${day}">${lay.map(e=>`<div class="cg-span ${sel===e.t.id?'sel':''}" data-span="${e.t.id}" style="top:${e.trueTop}px;height:${calSlotH()}px"></div>`).join('')}${lay.map(e=>{const st=instStatus(e.t,d);
            return `<button class="ci s-${st}" style="top:${e.top}px;height:${calSlotH()}px" data-act="openTask" data-arg="${e.t.id}" title="${esc(e.t.schedule.time+' '+e.t.title)}"><span class="ci-time">${e.t.schedule.time}</span><span class="ci-title">${esc(e.t.title)}</span>${st==='done'?'<i class="ph-bold ph-check ci-check"></i>':''}</button>`}).join('')}${now>=CAL.h0*60&&now<=CAL.h1*60?`<div class="cg-now" style="top:${calTop(now)}px"></div>`:''}</div>`}).join('')}
      </div>
    </div>
    </div>`;
}

/* =====================================================================
   Drawer
   ===================================================================== */
// With the AI 助手 open, the drawer docks left of it (css/chat-aidc.css) and replaces any expanded chat card there
function openDrawer(type,id){window.EEOChat?.closeDock?.();ui.drawer={type,id};ui.reject=null;document.body.classList.add('has-drawer');renderDrawer()}
function closeDrawer(){
  ui.calSel=null;document.querySelectorAll('.cg-span.sel').forEach(x=>x.classList.remove('sel'));
  const r=$('#drawer-root');ui.drawer=null;document.body.classList.remove('has-drawer');
  if(!r.querySelector('.drawer')) return;
  r.classList.add('closing');setTimeout(()=>{r.innerHTML='';r.classList.remove('closing')},230);
}
function renderDrawer(){
  const r=$('#drawer-root'),{type,id}=ui.drawer;
  const html=type==='worker'?workerDrawer(id):type==='task'?taskDrawer(id):type==='skill'?skillDrawer(id):kgDrawer(id);
  if(html===null){closeDrawer();return}
  const key=type+':'+id,d=r.querySelector('.drawer');
  if(d&&d.dataset.key===key){
    if(d.contains(document.activeElement)&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    const keep={};d.querySelectorAll('[data-keep]').forEach(el=>keep[el.dataset.keep]=el.value);
    const sc=d.querySelector('.dr-body').scrollTop;d.innerHTML=html;d.querySelector('.dr-body').scrollTop=sc;
    d.querySelectorAll('[data-keep]').forEach(el=>{if(keep[el.dataset.keep])el.value=keep[el.dataset.keep]});
  }else{r.classList.remove('closing');r.innerHTML=`<div class="scrim" data-act="closeDrawer"></div><aside class="drawer" data-key="${key}">${html}</aside>`}
}
const dsec=(title,body)=>`<section><div class="dsec-h">${title}<span class="grow"></span></div>${body}</section>`;
const closeBtn=act=>`<button class="icon-btn" data-act="${act}" aria-label="关闭"><i class="ph ph-x"></i></button>`;

function workerDrawer(id){
  const D=cur(),w=D.workers.find(x=>x.id===id);if(!w)return null;
  const s=workerState(w,D),m=WS[s.k];
  const tasks=D.tasks.filter(t=>t.steps.some(x=>x.w===id));
  const resMap=Object.fromEntries(D.res.map(r=>[r.id,r]));
  return `<div class="dr-head">${av(w,'xl')}<div class="dr-id"><div class="dr-kicker">数字员工 · ${D.label}</div><div class="dr-title">${esc(w.name)}</div><div class="dr-sub">${esc(w.role)}</div></div>${closeBtn('closeDrawer')}</div>
  <div class="dr-body">
    <div class="status-row">${pill(m.l,m.tone,m.p)}<span class="muted">${esc(s.act)}</span><span class="muted" style="flex:none;font-size:.74rem">启用</span><button class="switch ${w.enabled?'on':''}" data-act="toggleWorker" data-arg="${id}" aria-label="启用"></button></div>
    <div class="stats3" style="grid-template-columns:repeat(4,1fr)"><div><b>${tasks.filter(t=>occursOn(t,new Date(2026,11,9))).length}</b><span>今日任务</span></div><div><b>${w.done}</b><span>累计完成</span></div><div><b>${w.rate}</b><span>成功率</span></div><div><b style="color:${load(w,D)>70?'var(--orange)':'var(--text-title)'}">${load(w,D)}%</b><span>当前负载</span></div></div>
    ${dsec('角色职责',`<ul class="dlist">${w.duties.map(d=>`<li>${esc(d)}</li>`).join('')}</ul>`)}
    ${dsec(`Skills · ${w.skills.length}`,`<div class="chips">${w.skills.map(skillChip).join('')}</div>`)}
    ${dsec(`设备知识图谱 · ${w.kgs.length}`,w.kgs.length?`<div class="kg-mini">${w.kgs.map(d=>`<button data-act="openKg" data-arg="${d}"><span class="im">${devImg(d)}</span><span>${esc(kgName(d))}</span><em>${KGS[d]?`${KGS[d].e} 实体 · ${KGS[d].r} 关系`:'构建中'}</em></button>`).join('')}</div>`:'<div class="dim" style="font-size:.8rem">未挂载。编辑配置可为其挂载设备知识图谱。</div>')}
    ${dsec('权限',`<div class="perm-row"><i class="ph ph-map-pin" style="color:var(--cyan)"></i><span>数据范围：</span><span class="chips">${w.scope.map(a=>`<span class="chip">${esc(a)}</span>`).join('')}</span></div>${PERMS.map(p=>`<div class="perm-row ${w.perms[p.k]?'':'off'}"><i class="ph-fill ph-${w.perms[p.k]?'check-circle':'minus-circle'}" style="color:var(--${w.perms[p.k]?p.tone:'dim'})"></i><span>${p.l}</span><span class="dim" style="font-size:.72rem;margin-left:auto">${w.perms[p.k]?'允许':'未授权'}</span></div>`).join('')}`)}
    ${dsec(`业务资源 · ${w.res.length}`,w.res.map(r=>resMap[r]).filter(Boolean).map(r=>`<div class="res"><i class="ph ph-${RES_T[r.t].i}"></i><div class="row-main"><div class="rn">${esc(r.n)}</div><div class="rt">${RES_T[r.t].l} · ${esc(r.note)}</div></div></div>`).join(''))}
    ${dsec('工作规则',`<dl class="kv"><dt>重要操作</dt><dd>${w.rules.confirm?'需人工确认':'自动执行'}</dd><dt>异常处理</dt><dd>${w.rules.escalate?'上报数字值班工程师':'自行重试后提醒'}</dd><dt>工作时段</dt><dd>${esc(w.rules.hours)}</dd><dt>成果推送</dt><dd>${esc(w.rules.notify.join('、')||'—')}</dd></dl>`)}
    ${dsec(`参与任务 · ${tasks.length}`,tasks.map(t=>`<button class="row" data-act="openTask" data-arg="${t.id}"><span class="otile t-${TS[t.status].tone}"><i class="ph-bold ph-${TT[t.type].i}"></i></span><div class="row-main"><div class="row-title">${esc(t.title)}</div><div class="row-sub">${esc(scheduleText(t))}</div></div>${pill(TS[t.status].l,TS[t.status].tone)}</button>`).join('')||'<div class="dim" style="font-size:.8rem">暂无任务</div>')}
  </div>
  <div class="dr-foot"><button class="btn btn-ghost btn-sm" data-act="copyWorker" data-arg="${id}"><i class="ph ph-copy"></i>复制</button><button class="btn btn-danger btn-sm" data-act="delWorker" data-arg="${id}"><i class="ph ph-trash"></i>删除</button><span class="grow"></span>${w.chat?`<button class="btn btn-ghost" data-act="openChat"><i class="ph-fill ph-sparkle" style="color:var(--green)"></i>打开对话</button>`:''}<button class="btn btn-ghost" data-act="editWorker" data-arg="${id}"><i class="ph ph-sliders"></i>编辑配置</button><button class="btn btn-primary" data-act="assignWorker" data-arg="${id}"><i class="ph-bold ph-paper-plane-right"></i>分配任务</button></div>`;
}
function taskDrawer(id){
  const D=cur(),t=D.tasks.find(x=>x.id===id);if(!t)return null;
  const done=t.steps.filter(s=>s.st==='done').length,pct=Math.round(done/t.steps.length*100);
  const cs=t.steps.find(s=>s.st==='confirm'),es=t.steps.find(s=>s.st==='error');
  const outs=D.outputs.filter(o=>o.task===t.id);
  let call='';
  const gate=cs?(cs.gate||GATE_DEFAULT):[];t.gateChk=t.gateChk||[];
  const gateOk=gate.every(g=>t.gateChk.includes(g));
  if(t.status==='confirm'&&cs) call=`<div class="callout orange"><div class="co-title"><i class="ph-fill ph-hand-palm"></i>真人节点 · 等待你确认：${esc(cs.title)}</div><p>${esc(cs.out)}</p>
    <ul class="gate">${gate.map(g=>`<li><button data-act="gateChk" data-arg="${t.id}|${esc(g)}" class="${t.gateChk.includes(g)?'on':''}"><i class="ph-${t.gateChk.includes(g)?'fill':'bold'} ph-${t.gateChk.includes(g)?'check-square':'square'}"></i>${esc(g)}</button></li>`).join('')}</ul>
    <p class="dim" style="font-size:.72rem">数字员工不直接操作设备；审批、推送与现场处置由真人确认后流程才会继续。</p>
    ${ui.reject===t.id?`<textarea class="ta" data-keep="rej" id="rej" placeholder="填写修改意见，例如：经济影响报告补充恢复成本明细"></textarea><div class="co-acts"><button class="btn btn-warn btn-sm" data-act="rejectTask" data-arg="${t.id}">发送修改意见并重做上一步</button><button class="btn btn-ghost btn-sm" data-act="cancelReject">取消</button></div>`
    :`<div class="co-acts"><button class="btn btn-primary btn-sm" data-act="confirmTask" data-arg="${t.id}" ${gateOk?'':'disabled'}><i class="ph-bold ph-check"></i>${gateOk?'确认执行':`请先完成核对（${t.gateChk.filter(g=>gate.includes(g)).length}/${gate.length}）`}</button><button class="btn btn-ghost btn-sm" data-act="showReject" data-arg="${t.id}">退回修改</button>${outs.length?`<button class="btn btn-ghost btn-sm" data-act="openOutput" data-arg="${outs[0].id}">预览成果</button>`:''}</div>`}</div>`;
  if(t.status==='error'&&es) call=`<div class="callout red"><div class="co-title"><i class="ph-fill ph-warning-circle"></i>执行异常：${esc(es.title)}</div><p>${esc(t.errorMsg)}</p><textarea class="ta" data-keep="supp" id="supp" placeholder="补充信息（可选），例如现场读数或离线数据位置"></textarea><div class="co-acts"><button class="btn btn-primary btn-sm" data-act="retryTask" data-arg="${t.id}"><i class="ph-bold ph-arrow-clockwise"></i>补充并重试</button></div></div>`;
  const stLabel={done:'已完成',running:'执行中',pending:'等待中',confirm:'待确认',error:'异常'};
  const stIcon={done:'check',running:'circle-notch',pending:'',confirm:'hand-palm',error:'x'};
  const ev=t.type==='event';
  const foot={pending:`<button class="btn btn-primary" data-act="runTask" data-arg="${id}"><i class="ph-bold ph-${ev?'siren':'play'}"></i>${ev?'模拟触发事件':'立即执行'}</button>`,running:`<button class="btn btn-ghost" data-act="pauseTask" data-arg="${id}"><i class="ph-bold ph-pause"></i>暂停</button>`,confirm:`<button class="btn btn-primary" data-act="confirmTask" data-arg="${id}" ${gateOk?'':'disabled'}><i class="ph-bold ph-check"></i>确认执行</button>`,done:`<button class="btn btn-ghost" data-act="runTask" data-arg="${id}"><i class="ph-bold ph-${ev?'siren':'arrow-clockwise'}"></i>${ev?'再次模拟触发':'再次执行'}</button>`,error:`<button class="btn btn-primary" data-act="retryTask" data-arg="${id}"><i class="ph-bold ph-arrow-clockwise"></i>重试</button>`}[t.status];
  return `<div class="dr-head"><span class="otile t-${TS[t.status].tone}" style="width:52px;height:52px;border-radius:15px;font-size:24px"><i class="ph-bold ph-${TT[t.type].i}"></i></span><div class="dr-id"><div class="dr-kicker">${TT[t.type].l}任务</div><div class="dr-title">${esc(t.title)}</div><div class="dr-sub">${esc(scheduleText(t))}</div></div>${closeBtn('closeDrawer')}</div>
  <div class="dr-body">
    <div class="status-row">${pill(TS[t.status].l,TS[t.status].tone,t.status==='running')}<div class="bar t-${t.status}"><i style="width:${pct}%"></i></div><span class="muted" style="flex:none">${done} / ${t.steps.length} 步</span></div>
    <div class="goal"><span class="dim" style="font-size:.72rem;font-weight:800">任务目标</span><br>${esc(t.goal)}</div>
    <div class="status-row"><span class="dim" style="font-weight:800;font-size:.74rem">参与角色</span>${avStack(workersOf(t),D)}${t.steps.some(s=>s.confirm)?av(HUMAN(D),'sm'):''}<span class="muted">${workersOf(t).length} 位数字员工${t.steps.some(s=>s.confirm)?' · 1 位真人':''}</span>${t.urgent?'<span class="pill t-red">紧急</span>':''}</div>
    ${call}
    ${dsec('协作过程 · 按预定义 SOP',`<ol class="steps">${t.steps.map(s=>{const w=actor(s,D);return `<li class="step s-${s.st}"><div class="st-rail"><span class="st-dot">${stIcon[s.st]?`<i class="ph-bold ph-${stIcon[s.st]}"></i>`:''}</span></div><div class="st-main">
      <div class="st-head">${w.human?`<span style="display:flex;align-items:center;gap:7px">${av(w,'sm')}<b>${esc(w.name)}</b></span>`:`<button data-act="openWorker" data-arg="${w.id}" style="display:flex;align-items:center;gap:7px">${av(w,'sm')}<b>${esc(w.name)}</b></button>`}<span class="muted">· ${esc(s.title)}</span><span class="st-state" style="color:${TS[s.st==='done'?'done':s.st].c}">${stLabel[s.st]}</span></div>
      <div class="st-skills">${w.human?`<span class="chip"><i class="ph ph-user-check" style="color:var(--gold)"></i>人工确认后由 ${esc(W(s.w,D).name)} 执行</span>`:''}${s.skills.map(skillChip).join('')}</div>
      <div class="st-out">${s.st==='done'||s.st==='confirm'?esc(s.out):s.st==='running'?'<span class="typing"><i></i><i></i><i></i></span> 处理中…':s.st==='error'?'<span style="color:var(--red)">未完成，等待补充信息</span>':'等待上一步完成'}</div>
      ${s.st==='done'?`<div class="evid"><i class="ph ph-link-simple"></i>证据链已留存 · 数据来源、时间戳与 Skill 调用记录</div>`:''}</div></li>`}).join('')}</ol>`)}
    ${dsec('交付要求',`<dl class="kv"><dt>交付物</dt><dd><span class="chips">${t.deliver.map(x=>`<span class="chip">${esc(x)}</span>`).join('')}</span></dd><dt>推送对象</dt><dd><span class="chips">${t.recipients.map(x=>`<span class="chip"><i class="ph ph-user"></i>${esc(x)}</span>`).join('')||'—'}</span></dd><dt>人工确认</dt><dd>${t.needConfirm?'关键操作前需确认':'无需确认'}</dd></dl>`)}
    ${dsec(`工作成果 · ${outs.length}`,outs.map(o=>outputRow(o,D)).join('')||'<div class="dim" style="font-size:.8rem">任务完成后，报告与报表将出现在这里。</div>')}
  </div>
  <div class="dr-foot"><button class="btn btn-danger btn-sm" data-act="delTask" data-arg="${id}"><i class="ph ph-trash"></i>删除</button><span class="grow"></span>${t.status==='confirm'?`<button class="btn btn-ghost" data-act="showReject" data-arg="${id}">退回修改</button>`:''}${foot}</div>`;
}
function skillDrawer(id){
  const D=cur(),s=SK(id);if(!s||!SKILLS.includes(s))return null;
  s.cfg=s.cfg||{range:'近 7 天',fmt:'卡片',confirm:false};
  const users=D.workers.filter(w=>w.skills.includes(id)),others=D.workers.filter(w=>!w.skills.includes(id));
  return `<div class="dr-head"><span class="sicon t-${s.cat==='common'?'cyan':'purple'}" style="width:56px;height:56px;border-radius:16px;font-size:28px"><i class="ph-fill ph-${s.icon}"></i></span><div class="dr-id"><div class="dr-kicker">${CAT_L[s.cat]}</div><div class="dr-title">${esc(s.name)}</div><div class="dr-sub">${esc(s.desc)}</div></div>${closeBtn('closeDrawer')}</div>
  <div class="dr-body">
    ${dsec('适用场景',`<div class="chips">${s.cat==='common'?'<span class="pill t-cyan">AIDC 数据中心</span><span class="pill t-green">SEMI 电子厂房</span><span class="reuse" style="margin-left:6px"><i class="ph-bold ph-arrows-left-right"></i>跨场景复用</span>':`<span class="pill t-purple">${DATA[s.cat].label}</span>`}</div>`)}
    ${dsec('参数配置',`<div class="rule"><div class="rl">默认数据范围<small>未指定时间时使用</small></div><select class="inp" data-cfg="range" data-arg="${id}">${['近 24 小时','近 7 天','近 30 天'].map(o=>`<option ${s.cfg.range===o?'selected':''}>${o}</option>`).join('')}</select></div>
      <div class="rule"><div class="rl">输出形式</div><div class="seg">${['卡片','表格','报告'].map(o=>`<button class="${s.cfg.fmt===o?'on':''}" data-act="skillFmt" data-arg="${id}|${o}">${o}</button>`).join('')}</div></div>
      <div class="rule"><div class="rl">执行前需人工确认<small>适用于对外推送、工单等操作</small></div><button class="switch ${s.cfg.confirm?'on':''}" data-act="skillConfirm" data-arg="${id}"></button></div>`)}
    ${dsec(`搭载的数字员工 · ${users.length}`,users.map(w=>`<button class="row" data-act="openWorker" data-arg="${w.id}">${av(w)}<div class="row-main"><div class="row-title">${esc(w.name)}</div><div class="row-sub">${esc(w.role)}</div></div><i class="ph ph-caret-right dim"></i></button>`).join('')||'<div class="dim" style="font-size:.8rem">暂未搭载</div>')}
    ${dsec('推荐给数字员工',others.length?`<div style="display:flex;gap:8px"><select class="inp" id="addTo" style="flex:1">${others.map(w=>`<option value="${w.id}">${esc(w.name)}</option>`).join('')}</select><button class="btn btn-primary" data-act="addSkillTo" data-arg="${id}"><i class="ph-bold ph-plus"></i>添加</button></div>`:'<div class="dim" style="font-size:.8rem">团队所有数字员工均已搭载该能力。</div>')}
  </div>
  <div class="dr-foot"><span class="grow muted" style="font-size:.76rem">为新角色组合这项能力</span><button class="btn btn-ghost" data-act="skillNewWorker" data-arg="${id}"><i class="ph-bold ph-user-plus"></i>用此 Skill 新建数字员工</button></div>`;
}
function kgDrawer(d){
  const D=cur(),k=KGS[d];if(!DEV[d])return null;
  const S=KG_STRUCT[d]||genStruct(d);
  const users=D.workers.filter(w=>w.kgs.includes(d)),others=D.workers.filter(w=>!w.kgs.includes(d));
  if(!k) return `<div class="dr-head"><div class="dr-id"><div class="dr-kicker">设备知识图谱</div><div class="dr-title">${esc(kgName(d))}</div></div>${closeBtn('closeDrawer')}</div><div class="dr-body"><div class="empty"><i class="ph ph-graph" style="color:var(--text-dim)"></i>该设备尚未创建知识图谱。</div><button class="btn btn-primary" data-act="buildKg" data-arg="${d}">立即创建</button></div>`;
  return `<div class="dr-head"><span class="kg-thumb" style="width:64px;height:64px;border-radius:16px;margin:0">${devImg(d)}</span><div class="dr-id"><div class="dr-kicker">设备知识图谱</div><div class="dr-title">${esc(kgName(d))}</div><div class="dr-sub">${k.e} 实体 · ${k.r} 关系 · ${k.c} 张知识卡片 · 更新于 ${k.up}</div></div>${closeBtn('closeDrawer')}</div>
  <div class="dr-body">
    <div class="chart-card" style="margin:0"><div class="ct">图谱结构 · 设备 → 系统 / 部件 → 故障因子</div>${kgSVG(d,false)}</div>
    ${dsec('知识卡片示例',`<dl class="kcard"><dt>设备</dt><dd>${esc(S.card.dev)}</dd><dt>故障现象</dt><dd>${esc(S.card.sym)}</dd><dt>排查逻辑</dt><dd>${esc(S.card.logic)}</dd><dt>安全约束</dt><dd>${esc(S.card.safe)}</dd></dl>`)}
    ${dsec('知识来源',`<div class="chips">${['产品手册','故障诊断手册','售后服务工单','项目安装部署资料'].map(x=>`<span class="chip"><i class="ph ph-file-text"></i>${x}</span>`).join('')}</div><p class="muted" style="font-size:.76rem;margin-top:8px">经文档解析 → 本体构建 → 专家 CoT 审核 → 效果验证后发布。</p>`)}
    ${dsec(`挂载的数字员工 · ${users.length}`,users.map(w=>`<div class="row">${av(w)}<div class="row-main"><div class="row-title">${esc(w.name)}</div><div class="row-sub">${esc(w.role)}</div></div><button class="btn btn-ghost btn-sm" data-act="unmountKg" data-arg="${w.id}|${d}">卸载</button></div>`).join('')||'<div class="dim" style="font-size:.8rem">暂未挂载</div>')}
    ${others.length?dsec('挂载到数字员工',`<div style="display:flex;gap:8px"><select class="inp" id="mountTo" style="flex:1">${others.map(w=>`<option value="${w.id}">${esc(w.name)}</option>`).join('')}</select><button class="btn btn-primary" data-act="mountKg" data-arg="${d}"><i class="ph-bold ph-link"></i>挂载</button></div>`):''}
  </div>`;
}
function genStruct(d){const n=DEV[d].n;return {b:['主回路','绝缘系统','散热系统','控制与通讯'],l:[['过热','接触不良','过载'],['绝缘老化','局部放电','受潮'],['风机故障','积尘','环境温度高'],['通讯中断','定值异常','误动作']],card:{dev:`${n} · 典型部件`,sym:'运行温度持续高于同类设备 15%',logic:'核对负载 → 检查散热条件 → 比对历史工单',safe:'带电作业须办理工作票并双人确认'}}}
function kgSVG(d,grow){
  const S=KG_STRUCT[d]||genStruct(d),cx=200,cy=135;let lines='',nodes='',k=0;
  S.b.forEach((b,i)=>{
    const a=-Math.PI/2+i*2*Math.PI/S.b.length,bx=cx+Math.cos(a)*78,by=cy+Math.sin(a)*62;
    lines+=`<line class="kl" style="--d:${k++}" x1="${cx}" y1="${cy}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}"/>`;
    S.l[i].forEach((l,j)=>{const a2=a+(j-1)*.4,lx=cx+Math.cos(a2)*150,ly=cy+Math.sin(a2)*112;
      lines+=`<line class="kl" style="--d:${k}" x1="${bx.toFixed(1)}" y1="${by.toFixed(1)}" x2="${lx.toFixed(1)}" y2="${ly.toFixed(1)}"/>`;
      nodes+=`<g class="kn" style="--d:${k++}"><circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="5" style="fill:var(--orange)"/><title>${esc(l)}</title><text x="${lx.toFixed(1)}" y="${(ly+15).toFixed(1)}" font-size="8.5" text-anchor="middle" style="fill:var(--text-secondary);font-weight:700">${esc(l)}</text></g>`});
    nodes+=`<g class="kn" style="--d:${i}"><circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="8" style="fill:var(--cyan)"/><text x="${bx.toFixed(1)}" y="${(by-12).toFixed(1)}" font-size="10" text-anchor="middle">${esc(b)}</text></g>`;
  });
  nodes+=`<g class="kn" style="--d:0"><circle cx="${cx}" cy="${cy}" r="18" style="fill:var(--green);opacity:.25"/><circle cx="${cx}" cy="${cy}" r="12" style="fill:var(--green)"/><text x="${cx}" y="${cy+30}" font-size="11" text-anchor="middle">${esc(DEV[d].n.replace(/ .*/,''))}</text></g>`;
  return `<svg class="kg-graph ${grow?'grow':''}" viewBox="0 0 400 270">${lines}${nodes}</svg>`;
}

/* =====================================================================
   Modals: report, KG build, dialogs, new skill
   ===================================================================== */
function mwrap(inner,cls='',closeAct='closeModal'){return `<div class="mwrap"><div class="scrim" data-act="${closeAct}"></div><div class="modal ${cls}">${inner}</div></div>`}
function closeModal(){$('#modal-root').innerHTML='';B=null;ui.kpiOv=null}
function closeDialog(){$('#dialog-root').innerHTML=''}
function chartSVG(c){
  const W0=640,H=190,p=30,n=c.values.length,max=Math.max(...c.values)*1.12,min=c.type==='line'?Math.min(...c.values)*.94:0;
  const x=i=>p+(W0-p*2)*(c.type==='bar'?(i+.5)/n:i/(n-1)),y=v=>H-24-(H-44)*(v-min)/(max-min||1);
  let g='';for(let i=0;i<=3;i++){const yy=20+(H-44)*i/3;g+=`<line x1="${p}" x2="${W0-p}" y1="${yy}" y2="${yy}" style="stroke:var(--line)"/>`}
  const lab=c.labels.map((l,i)=>`<text x="${x(i)}" y="${H-6}" font-size="11" text-anchor="middle" style="fill:var(--text-dim);font-weight:700">${esc(l)}</text>`).join('');
  let body='';
  if(c.type==='bar'){const bw=(W0-p*2)/n*.5;body=c.values.map((v,i)=>`<rect x="${x(i)-bw/2}" y="${y(v)}" width="${bw}" height="${H-24-y(v)}" rx="5" style="fill:var(--cyan);opacity:${.55+.45*v/Math.max(...c.values)}"/><text x="${x(i)}" y="${y(v)-6}" font-size="11" text-anchor="middle" style="fill:var(--text-title);font-weight:800">${v}</text>`).join('')}
  else{const pts=c.values.map((v,i)=>`${x(i)},${y(v)}`).join(' ');body=`<polygon points="${x(0)},${H-24} ${pts} ${x(n-1)},${H-24}" style="fill:var(--cyan-soft)"/><polyline points="${pts}" style="fill:none;stroke:var(--cyan);stroke-width:2.5;stroke-linejoin:round"/>${c.values.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="3.5" style="fill:var(--cyan)"/>`).join('')}`}
  return `<svg viewBox="0 0 ${W0} ${H}" style="width:100%;height:auto;display:block">${g}${body}${lab}</svg>`;
}
function openOutput(id){
  const D=cur(),o=D.outputs.find(x=>x.id===id);if(!o)return;
  const t=D.tasks.find(x=>x.id===o.task),w=W(o.w,D);
  const k={报告:['file-text','cyan'],报表:['table','green'],摘要:['sun-horizon','gold']}[o.kind]||['file','cyan'];
  const canConfirm=!o.pushed&&t&&t.status==='confirm';
  $('#dialog-root').innerHTML=mwrap(`<div class="m-head"><span class="otile t-${k[1]}" style="width:52px;height:52px;border-radius:15px;font-size:24px"><i class="ph-fill ph-${k[0]}"></i></span><div class="dr-id"><div class="dr-kicker">${o.kind}${t?' · '+esc(t.title):''}</div><div class="dr-title">${esc(o.name)}</div><div class="dr-sub" style="display:flex;align-items:center;gap:6px">${av(w,'sm')}${esc(w.name)} 生成 · ${md(o.date)} ${o.time}</div></div>${closeBtn('closeDialog')}</div>
  <div class="m-body">
    <div class="push-line ${o.pushed?'t-green':'t-orange'}"><i class="ph-fill ph-${o.pushed?'paper-plane-tilt':'clock'}"></i>${o.pushed?`已推送至 ${esc(o.recipients.join('、'))}`:`草稿 · 等待人工确认后推送至 ${esc(o.recipients.join('、'))}`}</div>
    <p style="margin-top:14px;font-size:.9rem;color:var(--text-title)">${esc(o.summary)}</p>
    <div class="metrics">${o.metrics.map(([a,b])=>`<div class="metric"><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join('')}</div>
    ${o.chart?`<div class="chart-card"><div class="ct">${esc(o.chart.title)}</div>${chartSVG(o.chart)}</div>`:''}
    <div class="dsec-h">分析依据与结论<span class="grow"></span></div>
    <ol class="findings">${o.findings.map(f=>`<li>${esc(f)}</li>`).join('')}</ol>
    ${o.sources?`<div class="dsec-h" style="margin-top:16px">数据来源<span class="grow"></span></div><div class="chips">${o.sources.map(s=>`<span class="chip"><i class="ph ph-link"></i>${esc(s)}</span>`).join('')}</div>`:''}
  </div>
  <div class="m-foot"><button class="btn btn-ghost" data-act="exportOut"><i class="ph ph-download-simple"></i>导出 PDF</button><span class="grow"></span>${canConfirm?`<button class="btn btn-primary" data-act="confirmTask" data-arg="${t.id}"><i class="ph-bold ph-check"></i>确认并推送</button>`:o.pushed?`<button class="btn btn-ghost" data-act="repush" data-arg="${o.id}"><i class="ph ph-paper-plane-tilt"></i>再次推送</button>`:''}</div>`,'','closeDialog');
}
function confirmDialog(title,text,okLabel,onOk,danger=true){
  $('#dialog-root').innerHTML=mwrap(`<div class="m-head"><div class="dr-id"><div class="dr-title">${title}</div></div></div><div class="m-body"><p>${text}</p></div><div class="m-foot"><span class="grow"></span><button class="btn btn-ghost" data-act="closeDialog">取消</button><button class="btn ${danger?'btn-danger':'btn-primary'}" id="dlg-ok">${okLabel}</button></div>`,'small','closeDialog');
  $('#dlg-ok').onclick=()=>{closeDialog();onOk()};
}
/* KG creation — one graph per device type */
function openKgPicker(){
  const D=cur();
  $('#dialog-root').innerHTML=mwrap(`<div class="m-head"><div class="dr-id"><div class="dr-kicker">新建设备知识图谱</div><div class="dr-title">选择设备</div><div class="dr-sub">每类设备仅可创建一个知识图谱。已创建的设备不可重复选择。</div></div>${closeBtn('closeDialog')}</div>
  <div class="m-body"><div class="kb-grid">${DEV_ORDER.map(d=>KGS[d]?`<div class="kb-card" style="opacity:.45;cursor:not-allowed;min-height:190px"><span class="kb-media" style="height:90px">${devImg(d)}</span><span class="kb-name">${esc(DEV[d].n)}</span><span class="kb-stat">已有图谱</span></div>`:`<button class="kb-card" style="min-height:190px" data-act="buildKg" data-arg="${d}"><span class="kb-media" style="height:90px">${devImg(d)}</span><span class="kb-name">${esc(DEV[d].n)}</span><span class="kb-stat">${D.devCount[d]?`本场景 ${D.devCount[d]} 台在线`:'本场景未接入'}</span></button>`).join('')}</div></div>`,'','closeDialog');
}
let kgBuild=null;
function openKgBuild(d,onDone){
  kgBuild={d,onDone,stage:-1,src:{'产品手册':1,'故障诊断手册':1,'售后服务工单':1,'项目安装部署资料':1}};
  renderKgBuild();
}
function renderKgBuild(){
  const {d,stage,src}=kgBuild;
  const st=['知识摄入','专家协同','效果验证'],sd=['解析文档与图表 → 本体构建','生成 CoT 问答对 · 专家审核','对比通用大模型诊断表现'];
  const cls=i=>stage<0?'wait':i<stage?'ok':i===stage?'run':'wait';
  $('#dialog-root').innerHTML=mwrap(`<div class="m-head"><span class="kg-thumb" style="width:56px;height:56px;border-radius:15px;margin:0">${devImg(d)}</span><div class="dr-id"><div class="dr-kicker">新建设备知识图谱</div><div class="dr-title">${esc(kgName(d))}</div><div class="dr-sub">构建完成后可挂载给任意数字员工，并在 AIDC / SEMI 场景复用。</div></div>${closeBtn('closeDialog')}</div>
  <div class="m-body">
    <div class="dsec-h">知识素材<span class="grow"></span></div>
    <div class="chips">${Object.keys(src).map(s=>`<button class="chip ${src[s]?'on':''}" ${stage>=0?'disabled':''} data-act="kgSrc" data-arg="${s}"><i class="ph ph-${src[s]?'check-square':'square'}"></i>${s}</button>`).join('')}</div>
    <div class="build-steps">${st.map((s,i)=>`<div class="bs ${cls(i)}"><b><i class="ph-bold ph-${cls(i)==='ok'?'check-circle':cls(i)==='run'?'circle-notch':'circle'}"></i>${s}</b><span>${sd[i]}</span></div>`).join('')}</div>
    <div class="chart-card" style="margin-top:14px">${stage<0?`<div class="empty"><i class="ph ph-graph" style="color:var(--text-dim)"></i>选择素材后开始构建，图谱将按 设备 → 部件 → 故障因子 逐步生成。</div>`:kgSVG(d,true)}</div>
  </div>
  <div class="m-foot"><span class="grow muted" style="font-size:.78rem">${stage>=3?'<i class="ph-fill ph-check-circle" style="color:var(--green)"></i> 构建完成':''}</span>${stage<0?`<button class="btn btn-primary" data-act="kgStart"><i class="ph-bold ph-play"></i>开始构建</button>`:stage>=3?`<button class="btn btn-primary" data-act="kgDone"><i class="ph-bold ph-check"></i>完成${kgBuild.onDone?'并挂载':''}</button>`:`<button class="btn btn-ghost" disabled>构建中…</button>`}</div>`,'small','closeDialog');
}
function kgAdvance(){
  if(!kgBuild) return;
  kgBuild.stage++;
  if(kgBuild.stage<3){renderKgBuild();setTimeout(kgAdvance,1300);return}
  const d=kgBuild.d,n=Object.values(kgBuild.src).filter(Boolean).length;
  KGS[d]={e:40+n*14,r:110+n*36,c:12+n*4,up:'12-09'};
  renderKgBuild();
}
function openNewSkill(){
  const D=cur();
  const icons=['puzzle-piece','function','chart-pie-slice','robot','plug','shield-check','lightning','wrench'];
  window._ns={icon:icons[0],cat:'common'};
  $('#dialog-root').innerHTML=mwrap(`<div class="m-head"><div class="dr-id"><div class="dr-kicker">能力扩展</div><div class="dr-title">新建 Skill</div><div class="dr-sub">封装已有专业能力或业务工具，供数字员工搭载与复用。</div></div>${closeBtn('closeDialog')}</div>
  <div class="m-body" style="display:grid;gap:12px">
    <label class="fld"><span>名称</span><input id="ns-name" placeholder="例如：冷站能效诊断"></label>
    <label class="fld"><span>能力描述</span><textarea id="ns-desc" placeholder="这个 Skill 做什么、输入什么、输出什么"></textarea></label>
    <div class="fld"><span>类别</span><div class="seg" id="ns-cat"><button class="on" data-act="nsCat" data-arg="common">通用（跨场景复用）</button><button data-act="nsCat" data-arg="${ui.scn}">${ui.scn==='semi'?'SEMI':'AIDC'} 专业</button></div></div>
    <div class="fld"><span>图标</span><div class="chips" id="ns-icons">${icons.map((i,k)=>`<button class="chip ${k?'':'on'}" data-act="nsIcon" data-arg="${i}"><i class="ph ph-${i}" style="font-size:16px"></i></button>`).join('')}</div></div>
    <label class="fld"><span>接入方式</span><select id="ns-way"><option>复用已有专业能力（接口调用）</option><option>模拟接口</option><option>业务工具 Action ID</option></select></label>
  </div>
  <div class="m-foot"><span class="grow"></span><button class="btn btn-ghost" data-act="closeDialog">取消</button><button class="btn btn-primary" data-act="nsCreate"><i class="ph-bold ph-plus"></i>创建 Skill</button></div>`,'small','closeDialog');
}

/* =====================================================================
   Builder (对话式创建 + 可视化配置) — shared by 数字员工 & 任务
   ===================================================================== */
let B=null;
const aiMsg=(h,extra={})=>({r:'ai',h,...extra});
function emptyWorker(){return {name:'',role:'',icon:'robot',color:'cyan',duties:[],skills:[],kgs:[],res:[],perms:{read:1,report:1,page:0,order:0,control:0},scope:[...cur().areas.slice(0,2)],rules:{confirm:true,escalate:true,hours:'7×24 全天候',notify:[]}}}
function openWorkerBuilder(opts={}){
  const D=cur();
  if(opts.edit){
    const w=D.workers.find(x=>x.id===opts.edit);
    B={kind:'worker',mode:'edit',id:w.id,draft:clone({name:w.name,role:w.role,icon:w.icon,color:w.color,duties:w.duties,skills:w.skills,kgs:w.kgs,res:w.res,perms:w.perms,scope:w.scope,rules:w.rules}),tested:false,generated:true,recs:[],showAllSkills:false,showAllDev:false,
      msgs:[aiMsg(`已载入「${esc(w.name)}」的当前配置。你可以直接修改右侧的角色、Skills、知识图谱与权限，或者告诉我想怎么调整，例如“加上趋势分析”。修改后需重新测试运行再发布。`)]};
  }else{
    B={kind:'worker',mode:'create',draft:emptyWorker(),tested:false,generated:false,recs:[],showAllSkills:false,showAllDev:false,
      msgs:[aiMsg('你好，我是 Agent Studio 助手。用一句话描述这位数字员工要负责的工作，我会自动生成<b>角色职责、Skills、设备知识图谱、权限与工作规则</b>。',{chips:D.wSuggest})]};
    if(opts.skills){B.draft.skills=[...opts.skills];B.msgs.push(aiMsg(`已预选 Skill「${esc(SK(opts.skills[0]).name)}」。描述这位新数字员工的工作，我来组合其余能力。`))}
    if(opts.combo!=null){const c=D.combos[opts.combo];B.draft.skills=[...c.skills];B.draft.kgs=[...c.kgs];B.msgs.push(aiMsg(`已按「${esc(c.name)}」组合预选 ${c.skills.length} 项 Skills${c.kgs.length?`、${c.kgs.length} 个设备知识图谱`:''}。再描述一下这位数字员工的工作，我来补全其余配置。`))}
  }
  renderBuilder();
}
function openTaskBuilder(opts={}){
  const D=cur();
  B={kind:'task',mode:'create',draft:{title:'',goal:'',type:'once',date:'2026-12-10',time:'09:00',freq:'daily',weekday:1,event:D.events[0],steps:[],deliver:['分析报告'],recipients:[],needConfirm:true},generated:false,
    msgs:[aiMsg('描述你想交给数字员工的任务，包括目标、时间和交付物。我会<b>匹配合适的数字员工并按预定义 SOP 编排协作流程</b>。',{chips:D.tSuggest})]};
  if(opts.worker){const w=W(opts.worker,D);B.worker=w.id;B.draft.steps=[{w:w.id,title:'执行任务',skills:w.skills.slice(0,2)}];B.msgs.push(aiMsg(`将为 <b>${esc(w.name)}</b> 分配任务。请描述任务内容。`))}
  renderBuilder();
}
function renderBuilder(){
  const isW=B.kind==='worker';
  $('#modal-root').innerHTML=mwrap(`
  <div class="b-chat">
    <div class="b-chat-head"><span class="bot-av"><i class="ph-fill ph-sparkle"></i></span><div><b>Agent Studio 助手</b><span>引导式${isW?'创建数字员工':'创建任务'} · 配置自动生成</span></div></div>
    <div class="b-msgs" id="bmsgs"></div>
    <div class="b-composer"><textarea id="binput" rows="2" placeholder="${isW?'描述职责，例如：监测主变负载并每周出报告':'描述任务，例如：每周一 9 点生成 SPC 周报'}"></textarea><button class="send" data-act="bSend" aria-label="发送"><i class="ph-bold ph-arrow-up"></i></button></div>
  </div>
  <div class="b-main">
    <div class="b-head"><div><div class="kicker">${isW?(B.mode==='edit'?'编辑数字员工':'新建数字员工'):'新建任务'}</div><div class="b-title">${isW?'数字员工配置':'任务配置'}<span class="muted" style="font-size:.78rem;font-weight:700;margin-left:10px">${isW?'角色 · 技能 · 知识库 · 权限 可视化配置':'目标 · 执行方式 · 协作编排 · 交付要求'}</span></div></div>${closeBtn('closeModal')}</div>
    ${isW?'<div class="b-nav" id="bnav"></div>':''}
    <div class="b-form" id="bform"></div>
    <div class="b-foot" id="bfoot"></div>
  </div>`,'builder','closeModal');
  renderMsgs();renderForm();renderFoot();
  setTimeout(()=>$('#binput')&&$('#binput').focus(),60);
}
function renderMsgs(){
  const el=$('#bmsgs');if(!el)return;
  el.innerHTML=B.msgs.map((m,i)=>{
    if(m.thinking) return `<div class="msg ai"><span class="typing"><i></i><i></i><i></i></span></div>`;
    if(m.test) return `<div class="msg ai"><b>测试运行</b><ul class="check-list">${m.test.items.map(it=>`<li class="ck-${it.st}"><i class="ph-bold ph-${{wait:'circle',run:'circle-notch',ok:'check-circle',fail:'x-circle'}[it.st]}"></i><span>${it.l}</span></li>`).join('')}</ul>${m.test.result?`<div class="test-res"><i class="ph-fill ph-flask" style="color:var(--green)"></i> ${esc(m.test.result)}</div>`:''}${m.test.fail?`<div class="test-res" style="background:var(--red-soft);border-color:var(--red)">${esc(m.test.fail)}</div>`:''}</div>`;
    return `<div class="msg ${m.r}">${m.h}${m.chips?`<div class="chips">${m.chips.map(c=>`<button class="chip" data-act="bChip" data-arg="${esc(c)}"><i class="ph ph-lightbulb" style="color:var(--gold)"></i>${esc(c)}</button>`).join('')}</div>`:''}${m.acts?`<div class="msg-acts">${m.acts.map(a=>`<button class="btn btn-sm ${a.p?'btn-primary':'btn-ghost'}" data-act="${a.act}">${a.l}</button>`).join('')}</div>`:''}</div>`;
  }).join('');
  el.scrollTop=el.scrollHeight;
}
function renderFoot(){
  const el=$('#bfoot');if(!el)return;
  if(B.kind==='worker'){
    const st=B.testing?'<i class="ph-bold ph-circle-notch" style="animation:spin 1s linear infinite"></i> 测试运行中…':B.tested?'<i class="ph-fill ph-check-circle"></i> 测试通过，可以发布':'<i class="ph ph-info"></i> 发布前需完成测试运行（配置校验 + 模拟任务）';
    el.innerHTML=`<span class="state ${B.tested?'ok':''}">${st}</span><button class="btn btn-ghost" data-act="closeModal">取消</button><button class="btn ${B.tested?'btn-ghost':'btn-primary'}" data-act="bTest" ${B.testing?'disabled':''}><i class="ph-bold ph-flask"></i>测试运行</button><button class="btn btn-primary" data-act="bPublish" ${B.tested?'':'disabled'}><i class="ph-bold ph-rocket-launch"></i>${B.mode==='edit'?'保存并发布':'发布数字员工'}</button>`;
  }else{
    const d=B.draft;
    el.innerHTML=`<span class="state"><i class="ph ph-info"></i> 创建后可在任务看板与日历中跟踪进度</span><button class="btn btn-ghost" data-act="closeModal">取消</button><button class="btn btn-primary" data-act="bCreateTask" ${d.title.trim()&&d.steps.length?'':'disabled'}><i class="ph-bold ph-check"></i>${d.type==='once'?'创建并立即执行':'创建任务'}</button>`;
  }
  const nav=$('#bnav');
  if(nav&&B.kind==='worker'){const d=B.draft;const items=[['sec-role','角色与职责',d.name.trim()&&d.duties.length],['sec-skill','Skills',d.skills.length],['sec-kg','设备知识图谱',d.kgs.length],['sec-perm','权限与规则',true]];
    nav.innerHTML=items.map(([id,l,ok],i)=>`<button class="${ok?'ok':''}" data-act="bJump" data-arg="${id}"><span class="n">${ok?'<i class="ph-bold ph-check"></i>':i+1}</span>${l}</button>`).join('')}
}
function renderForm(flash){
  const el=$('#bform');if(!el)return;const sc=el.scrollTop;
  el.innerHTML=B.kind==='worker'?workerForm():taskForm();
  el.scrollTop=sc;
  if(flash) el.querySelectorAll('.fsec').forEach((s,i)=>{s.style.animationDelay=i*90+'ms';s.classList.add('flash')});
}
function workerForm(){
  const D=cur(),d=B.draft,all=scnSkills();
  const recs=B.recs.filter(id=>!d.skills.includes(id));
  const devs=Object.keys(D.devCount);
  const shownDev=B.showAllDev?devs:devs.filter(x=>d.kgs.includes(x)||KGS[x]).slice(0,Math.max(6,d.kgs.length));
  const resBy=t=>D.res.filter(r=>r.t===t);
  return `
  <section class="fsec" id="sec-role"><div class="fsec-h"><span class="num">1</span><b>角色与职责</b><span class="hint">清晰的角色身份、头像与职责</span></div>
    <div class="id-row">
      <div class="pickers">${av(d,'xl')}<div class="color-row">${COLORS.map(c=>`<button class="color-dot ${d.color===c?'on':''}" style="background:var(--${c})" data-act="bColor" data-arg="${c}" aria-label="${c}"></button>`).join('')}</div><div class="icon-row">${ICONS.map(i=>`<button class="${d.icon===i?'on':''}" data-act="bIcon" data-arg="${i}"><i class="ph-fill ph-${i}"></i></button>`).join('')}</div></div>
      <div class="id-fields">
        <label class="fld"><span>名称</span><input data-bind="name" value="${esc(d.name)}" placeholder="例如：变压器负载监测员"></label>
        <label class="fld"><span>一句话定位</span><input data-bind="role" value="${esc(d.role)}" placeholder="这位数字员工主要负责什么"></label>
        <div class="fld"><span>职责</span><div>${d.duties.map((x,i)=>`<div class="duty"><i class="ph-fill ph-check-circle"></i><span>${esc(x)}</span><button data-act="bDelDuty" data-arg="${i}" aria-label="删除"><i class="ph ph-x"></i></button></div>`).join('')||'<div class="dim" style="font-weight:600">尚未添加职责</div>'}
          <div class="add-line"><input class="inp" id="dutyIn" placeholder="添加一条职责，回车确认"><button class="btn btn-ghost btn-sm" data-act="bAddDuty"><i class="ph-bold ph-plus"></i>添加</button></div></div></div>
      </div>
    </div>
  </section>
  <section class="fsec" id="sec-skill"><div class="fsec-h"><span class="num">2</span><b>Skills</b><span class="hint">一个数字员工可搭载多个 Skills</span></div>
    <div class="chips">${d.skills.map(id=>{const s=SK(id);return `<span class="chip on"><i class="ph ph-${s.icon}"></i>${esc(s.name)}<button class="x" data-act="bDelSkill" data-arg="${id}" aria-label="移除"><i class="ph-bold ph-x"></i></button></span>`}).join('')||'<span class="dim" style="font-size:.8rem">尚未选择 Skills</span>'}</div>
    ${recs.length?`<div class="sub-label"><i class="ph-fill ph-sparkle"></i>智能推荐</div><div class="chips">${recs.map(id=>`<button class="chip add" data-act="bAddSkill" data-arg="${id}"><i class="ph-bold ph-plus"></i>${esc(SK(id).name)}</button>`).join('')}</div>`:''}
    <div class="sub-label" style="color:var(--text-secondary)"><button class="link" data-act="bAllSkills">${B.showAllSkills?'收起 Skills 库':`浏览全部 Skills（${all.length}）`}<i class="ph-bold ph-caret-${B.showAllSkills?'up':'down'}"></i></button></div>
    ${B.showAllSkills?`<div class="chips">${all.map(s=>`<button class="chip ${d.skills.includes(s.id)?'on':''}" data-act="bToggleSkill" data-arg="${s.id}" title="${esc(s.desc)}"><i class="ph ph-${s.icon}"></i>${esc(s.name)}${s.cat==='common'?'':'<span class="dim" style="font-size:.64rem">专业</span>'}</button>`).join('')}</div>`:''}
  </section>
  <section class="fsec" id="sec-kg"><div class="fsec-h"><span class="num">3</span><b>知识库 · 设备知识图谱</b><span class="hint">按设备挂载，每类设备一个图谱</span></div>
    <div class="kb-grid">${shownDev.map(x=>{const k=KGS[x],on=d.kgs.includes(x);
      if(!k) return `<button class="kb-card no-kg" data-act="bBuildKg" data-arg="${x}"><span class="kb-badge t-neutral">${D.devCount[x]} 台在线</span><span class="kb-media">${devImg(x)}</span><span class="kb-name">${esc(DEV[x].n)}</span><span class="kb-stat"><i class="ph-bold ph-plus"></i> 暂无图谱 · 点击创建</span></button>`;
      return `<button class="kb-card ${on?'is-selected':''}" data-act="bToggleKg" data-arg="${x}" aria-pressed="${on}"><span class="kb-check"><i class="ph-bold ph-check"></i></span><span class="kb-badge t-green">${D.devCount[x]} 台在线</span><span class="kb-media">${devImg(x)}</span><span class="kb-name">${esc(kgName(x))}</span><span class="kb-stat">${k.e} 实体 · ${k.r} 关系</span></button>`}).join('')}</div>
    <div class="sub-label" style="color:var(--text-secondary)">已挂载 ${d.kgs.length} 个 · 本场景接入 ${devs.length} 类设备<button class="link" style="margin-left:auto" data-act="bAllDev">${B.showAllDev?'收起':'显示全部设备'}<i class="ph-bold ph-caret-${B.showAllDev?'up':'down'}"></i></button></div>
    <div class="sub-label" style="color:var(--text-secondary)">其他业务资源</div>
    ${Object.keys(RES_T).map(t=>resBy(t).length?`<div style="display:flex;gap:10px;align-items:flex-start;margin-bottom:8px"><span class="dim" style="font-size:.72rem;font-weight:800;width:64px;flex:none;padding-top:5px">${RES_T[t].l}</span><div class="chips">${resBy(t).map(r=>`<button class="chip ${d.res.includes(r.id)?'on':''}" data-act="bToggleRes" data-arg="${r.id}" title="${esc(r.note)}"><i class="ph ph-${RES_T[t].i}"></i>${esc(r.n)}</button>`).join('')}</div></div>`:'').join('')}
  </section>
  <section class="fsec" id="sec-perm"><div class="fsec-h"><span class="num">4</span><b>权限与规则</b><span class="hint">高风险操作强制人工确认</span></div>
    <div class="sub-label" style="color:var(--text-secondary);margin-top:0"><i class="ph ph-map-pin" style="color:var(--cyan)"></i>数据访问范围</div>
    <div class="chips">${D.areas.map(a=>`<button class="chip ${d.scope.includes(a)?'on':''}" data-act="bScope" data-arg="${a}">${esc(a)}</button>`).join('')}</div>
    <div class="sub-label" style="color:var(--text-secondary)"><i class="ph ph-key" style="color:var(--cyan)"></i>操作权限</div>
    <div class="perm-grid">${PERMS.map(p=>`<div class="perm ${d.perms[p.k]?'on':''}"><span class="pi t-${p.tone}"><i class="ph-fill ph-${p.i}"></i></span><div><div class="pt">${p.l}${p.tone==='red'?'<span class="pill t-red" style="height:18px;font-size:.62rem">高风险</span>':p.tone==='orange'?'<span class="pill t-orange" style="height:18px;font-size:.62rem">需确认</span>':''}</div><div class="pd">${p.d}</div></div><button class="switch ${d.perms[p.k]?'on':''} ${p.locked?'locked':''}" data-act="bPerm" data-arg="${p.k}" aria-label="${p.l}"></button></div>`).join('')}</div>
    <div class="sub-label" style="color:var(--text-secondary)"><i class="ph ph-gear" style="color:var(--cyan)"></i>工作规则</div>
    <div class="rule"><div class="rl">重要操作需人工确认<small>${d.perms.order||d.perms.control?'已授权下发工单 / 设备控制，强制开启':'对外推送、工单等关键操作前等待确认'}</small></div><button class="switch ${d.rules.confirm?'on':''} ${d.perms.order||d.perms.control?'locked':''}" data-act="bRule" data-arg="confirm"></button></div>
    <div class="rule"><div class="rl">异常时上报数字值班工程师<small>数据不足或执行失败时请求协助</small></div><button class="switch ${d.rules.escalate?'on':''}" data-act="bRule" data-arg="escalate"></button></div>
    <div class="rule"><div class="rl">工作时段</div><select class="inp" data-bindrule="hours">${['7×24 全天候','工作日 08:00–18:00','按任务触发'].map(o=>`<option ${d.rules.hours===o?'selected':''}>${o}</option>`).join('')}</select></div>
    <div class="rule"><div class="rl">成果推送对象</div><div class="chips" style="justify-content:flex-end">${D.recips.map(r=>`<button class="chip ${d.rules.notify.includes(r)?'on':''}" data-act="bNotify" data-arg="${r}">${esc(r)}</button>`).join('')}</div></div>
  </section>`;
}
function taskForm(){
  const D=cur(),d=B.draft;
  const enabled=D.workers.filter(w=>w.enabled);
  const typeFields={
    once:`<div class="muted" style="font-size:.8rem">创建后立即执行，进度实时同步到看板。</div>`,
    scheduled:`<div style="display:flex;gap:10px"><label class="fld" style="flex:1"><span>执行日期</span><input type="date" data-bind="date" value="${d.date}"></label><label class="fld" style="flex:1"><span>执行时间</span><input type="time" data-bind="time" value="${d.time}"></label></div>`,
    recurring:`<div style="display:flex;gap:10px"><label class="fld" style="flex:1"><span>频率</span><select data-bind="freq">${[['daily','每日'],['weekly','每周'],['monthly','每月 1 日']].map(([k,l])=>`<option value="${k}" ${d.freq===k?'selected':''}>${l}</option>`).join('')}</select></label>${d.freq==='weekly'?`<label class="fld" style="flex:1"><span>星期</span><select data-bind="weekday">${[1,2,3,4,5,6,0].map(i=>`<option value="${i}" ${+d.weekday===i?'selected':''}>${WD[i]}</option>`).join('')}</select></label>`:''}<label class="fld" style="flex:1"><span>时间</span><input type="time" data-bind="time" value="${d.time}"></label></div>`,
    event:`<label class="fld"><span>触发条件</span><select data-bind="event">${D.events.map(e=>`<option ${d.event===e?'selected':''}>${esc(e)}</option>`).join('')}</select></label>`
  };
  return `
  <section class="fsec"><div class="fsec-h"><span class="num">1</span><b>任务目标</b></div>
    <div style="display:grid;gap:10px"><label class="fld"><span>任务名称</span><input data-bind="title" value="${esc(d.title)}" placeholder="例如：洁净室 SPC 周报"></label>
    <label class="fld"><span>目标描述</span><textarea data-bind="goal" placeholder="希望达成什么结果">${esc(d.goal)}</textarea></label></div></section>
  <section class="fsec"><div class="fsec-h"><span class="num">2</span><b>执行方式</b><span class="hint">即时 · 定时 · 周期 · 事件触发</span></div>
    <div class="seg" style="margin-bottom:12px">${Object.keys(TT).map(k=>`<button class="${d.type===k?'on':''}" data-act="bType" data-arg="${k}"><i class="ph ph-${TT[k].i}"></i>${TT[k].l}</button>`).join('')}</div>
    ${typeFields[d.type]}</section>
  <section class="fsec"><div class="fsec-h"><span class="num">3</span><b>协作编排</b><span class="hint">按预定义 SOP 匹配执行角色，可调整</span></div>
    ${d.steps.map((s,i)=>{const w=W(s.w,D);return `<div class="step-edit"><span class="idx">${i+1}</span>${av(w,'sm')}<select data-step="${i}">${enabled.map(x=>`<option value="${x.id}" ${x.id===s.w?'selected':''}>${esc(x.name)}</option>`).join('')}</select><div class="sx"><b>${esc(s.title)}</b><div class="chips">${s.skills.map(skillChip).join('')}</div></div><button class="icon-btn" style="width:30px;height:30px;font-size:14px" data-act="bDelStep" data-arg="${i}" aria-label="删除步骤"><i class="ph ph-trash"></i></button></div>`}).join('')||'<div class="dim" style="font-size:.8rem">描述任务后，将自动匹配数字员工并生成协作步骤。</div>'}
    <div class="add-line"><input class="inp" id="stepIn" placeholder="添加步骤，例如：生成管理摘要"><button class="btn btn-ghost btn-sm" data-act="bAddStep"><i class="ph-bold ph-plus"></i>添加步骤</button></div></section>
  <section class="fsec"><div class="fsec-h"><span class="num">4</span><b>交付要求</b></div>
    <div class="sub-label" style="color:var(--text-secondary);margin-top:0">交付物</div>
    <div class="chips">${['分析报告','报表','管理摘要','提醒消息','工单建议'].map(x=>`<button class="chip ${d.deliver.includes(x)?'on':''}" data-act="bDeliver" data-arg="${x}">${x}</button>`).join('')}</div>
    <div class="sub-label" style="color:var(--text-secondary)">定向推送</div>
    <div class="chips">${D.recips.map(r=>`<button class="chip ${d.recipients.includes(r)?'on':''}" data-act="bRecip" data-arg="${r}"><i class="ph ph-user"></i>${esc(r)}</button>`).join('')}</div>
    <div class="rule" style="margin-top:8px"><div class="rl">推送 / 下发前需人工确认<small>保留人机协同的确认节点</small></div><button class="switch ${d.needConfirm?'on':''}" data-act="bNeedConfirm"></button></div></section>`;
}

/* Builder conversation logic (rule-based simulation) */
function bSend(text){
  text=(text||'').trim();if(!text)return;
  B.msgs.push({r:'me',h:esc(text)});B.msgs.push({thinking:true});renderMsgs();
  setTimeout(()=>{B.msgs=B.msgs.filter(m=>!m.thinking);(B.kind==='worker'?workerReply:taskReply)(text);renderMsgs();renderFoot()},850);
}
function workerReply(text){
  const D=cur(),d=B.draft;
  const tpl=D.wTpls.find(t=>t.kw.some(k=>text.includes(k)));
  if(!B.generated){
    const base=tpl||{name:text.replace(/[，。,.].*$/,'').slice(0,10)+'助理',role:text.slice(0,30),icon:'robot',color:'cyan',duties:[text.slice(0,40)],skills:['s-query','s-trend','s-report'],kgs:[],res:[D.res[1].id],recs:['s-kb','s-push','s-event'],test:'模拟一次任务：完成数据查询与分析，生成报告 1 份。'};
    Object.assign(d,{name:base.name,role:base.role,icon:base.icon,color:base.color,duties:[...base.duties],skills:[...new Set([...d.skills,...base.skills])],kgs:[...new Set([...d.kgs,...base.kgs])],res:[...base.res]});
    if(base.notify!==undefined) d.rules.notify=base.notify;
    const rn=D.recips.filter(r=>text.includes(r.replace('经理','')));d.rules.notify=rn.length?rn:[D.recips[0]];
    B.recs=base.recs;B.testText=base.test;B.generated=true;B.tested=false;
    renderForm(true);
    B.msgs.push(aiMsg(tpl?`已生成「<b>${esc(d.name)}</b>」草稿：${d.duties.length} 项职责、${d.skills.length} 项 Skills、挂载 ${d.kgs.length} 个设备知识图谱，权限默认为只读分析与报告推送。右侧可直接修改，确认后点击<b>测试运行</b>。`
      :`未匹配到预置的专业模板，已生成通用草稿。你可以在右侧补充 Skills 与设备知识图谱；如需新的专业能力，可联系 SE 扩展。`,{acts:[{l:'测试运行',act:'bTest',p:1},{l:'查看推荐 Skills',act:'bJumpSkill'}]}));
    return;
  }
  const hit=scnSkills().filter(s=>text.includes(s.name)&&!d.skills.includes(s.id));
  const kgHit=Object.keys(DEV).filter(x=>text.includes(DEV[x].n.replace(/ .*/,''))&&KGS[x]&&!d.kgs.includes(x));
  if(hit.length||kgHit.length){d.skills.push(...hit.map(s=>s.id));d.kgs.push(...kgHit);B.tested=false;renderForm();
    B.msgs.push(aiMsg(`已添加 ${[...hit.map(s=>'Skill「'+s.name+'」'),...kgHit.map(x=>'「'+kgName(x)+'」')].join('、')}。配置已变更，请重新测试运行。`,{acts:[{l:'测试运行',act:'bTest',p:1}]}));return}
  if(/工单/.test(text)){d.perms.order=1;d.rules.confirm=true;B.tested=false;renderForm();B.msgs.push(aiMsg('已授权「下发工单」，并强制开启重要操作人工确认。'));return}
  B.msgs.push(aiMsg('收到。你可以直接在右侧调整配置；我会在测试运行时校验 Skills、知识图谱与权限是否匹配。'));
}
function parseSched(text){
  const r={};const m=text.match(/(\d{1,2})\s*[:：点]\s*(\d{1,2}|半)?/);
  if(m){let h=+m[1];if(/下午|晚上/.test(text)&&h<12)h+=12;r.time=`${String(h).padStart(2,'0')}:${m[2]==='半'?'30':String(m[2]?+m[2]:0).padStart(2,'0')}`}
  let w;
  if(/每天|每日/.test(text)){r.type='recurring';r.freq='daily'}
  else if((w=text.match(/每周([一二三四五六日天])/))){r.type='recurring';r.freq='weekly';r.weekday='日一二三四五六'.indexOf(w[1]==='天'?'日':w[1])}
  else if(/每月/.test(text)){r.type='recurring';r.freq='monthly'}
  else if(/明天/.test(text)){r.type='scheduled';r.date='2026-12-10'}
  else if(/立即|马上|现在/.test(text)){r.type='once'}
  return r;
}
function taskReply(text){
  const D=cur(),d=B.draft,ps=parseSched(text);
  const rn=D.recips.filter(r=>text.includes(r)||text.includes(r.replace('经理','')));
  if(!B.generated){
    const tpl=D.tTpls.find(t=>t.kw.some(k=>text.includes(k)));
    let base;
    if(tpl) base=clone(tpl);
    else{const duty=D.workers[0],ana=B.worker?W(B.worker,D):D.workers[1]||duty;
      base={title:text.replace(/[，。,.].*$/,'').slice(0,18),goal:text,type:'once',steps:[{w:duty.id,title:'理解任务并查询数据',skills:['s-query']},{w:ana.id,title:'分析并生成成果',skills:[ana.skills.find(s=>s==='s-report')||ana.skills[0]]}],deliver:['分析报告'],recipients:[]}}
    if(B.worker&&tpl&&!base.steps.some(s=>s.w===B.worker)) base.steps[0].w=B.worker;
    Object.assign(d,{title:base.title,goal:base.goal,type:base.type,steps:base.steps,deliver:base.deliver,recipients:base.recipients});
    if(base.event) d.event=base.event;if(base.freq) d.freq=base.freq;if(base.time) d.time=base.time;if(base.date) d.date=base.date;
    Object.assign(d,ps);if(rn.length) d.recipients=rn;
    B.generated=true;renderForm(true);
    const ws=[...new Set(d.steps.map(s=>W(s.w,D).name))];
    B.msgs.push(aiMsg(`${tpl?'已匹配预定义 SOP，':'未匹配到预定义 SOP，已按通用流程编排（复杂专业任务建议联系 SE 配置 SOP）。'}「<b>${esc(d.title)}</b>」共 ${d.steps.length} 个步骤，由 ${ws.map(esc).join('、')} 协作完成。<br>执行方式：<b>${TT[d.type].l}</b>${d.type==='event'?' · '+esc(d.event):d.type==='recurring'?` · ${d.freq==='daily'?'每日':d.freq==='weekly'?'每'+WD[d.weekday]:'每月 1 日'} ${d.time}`:d.type==='scheduled'?` · ${md(d.date)} ${d.time}`:''}。`,{acts:[{l:d.type==='once'?'创建并立即执行':'创建任务',act:'bCreateTask',p:1}]}));
    return;
  }
  if(Object.keys(ps).length||rn.length){Object.assign(d,ps);if(rn.length)d.recipients=[...new Set([...d.recipients,...rn])];renderForm();B.msgs.push(aiMsg('已更新执行方式与推送对象，见右侧。'));return}
  B.msgs.push(aiMsg('收到。可在右侧调整执行人员、时间与交付要求，确认后创建任务。'));
}
function bTest(){
  const d=B.draft,issues=[];
  if(!d.name.trim()) issues.push('请填写名称');
  if(!d.skills.length) issues.push('至少选择 1 项 Skill');
  const m={test:{items:[{l:'配置完整性校验',st:'wait'},{l:`设备知识图谱连通（${d.kgs.length} 个）`,st:'wait'},{l:`Skills 与权限匹配（${d.skills.length} 项）`,st:'wait'},{l:'模拟任务运行',st:'wait'}]}};
  B.msgs.push(m);B.testing=true;B.tested=false;renderMsgs();renderFoot();
  let i=0;
  const tick=()=>{
    if(!B||!B.msgs.includes(m)) return;
    if(i>0) m.test.items[i-1].st=(i===1&&issues.length)?'fail':'ok';
    if(i===1&&issues.length){m.test.items.slice(1).forEach(x=>x.st='wait');m.test.fail='校验未通过：'+issues.join('；');B.testing=false;renderMsgs();renderFoot();return}
    if(i<m.test.items.length){m.test.items[i].st='run';i++;renderMsgs();setTimeout(tick,520);return}
    m.test.result=B.testText||'模拟任务完成：数据查询、分析与成果生成均正常。';
    if(!d.kgs.length) m.test.result+=' 提示：未挂载设备知识图谱，诊断类问题将无法引用设备知识。';
    B.testing=false;B.tested=true;renderMsgs();renderFoot();
  };
  setTimeout(tick,300);
}
function bPublish(){
  const D=cur(),d=B.draft;
  if(B.mode==='edit'){Object.assign(D.workers.find(w=>w.id===B.id),clone(d));toast(`已保存「${esc(d.name)}」配置并重新发布`);highlight(B.id)}
  else{const id=uid('w');D.workers.push({id,...clone(d),done:0,rate:'—',enabled:true});log(D,id,`测试通过并发布上岗，搭载 ${d.skills.length} 项 Skills、${d.kgs.length} 个设备知识图谱`,'green');toast(`「${esc(d.name)}」已发布上岗`);highlight(id);ui.tab='studio';ui.main='workers';ui.wq=''}
  closeModal();render();
}
function bCreateTask(){
  const D=cur(),d=B.draft;if(!d.title.trim()||!d.steps.length)return;
  let steps=d.steps.map(s=>({...s,st:'pending',out:s.out||`已完成「${s.title}」，阶段结果已同步。`}));
  if(d.needConfirm&&!steps.some(s=>s.confirm)){const last=steps[steps.length-1];steps.push({w:last.w,title:'成果确认与推送',skills:['s-push'],st:'pending',confirm:true,out:`${d.deliver.join('、')} → ${d.recipients.join('、')||'任务创建人'}`})}
  if(!d.needConfirm) steps.forEach(s=>delete s.confirm);
  const t={id:uid('t'),title:d.title,goal:d.goal||d.title,type:d.type,schedule:{},trigger:d.type==='event'?d.event:'',status:'pending',created:TODAY,steps,deliver:[...d.deliver],recipients:[...d.recipients],needConfirm:d.needConfirm,outputs:[]};
  if(d.type==='once'){t.schedule={date:TODAY,time:nowHM()};t.status='running';steps[0].st='running'}
  else if(d.type==='scheduled') t.schedule={date:d.date,time:d.time};
  else if(d.type==='recurring') t.schedule={freq:d.freq,weekday:+d.weekday,time:d.time};
  else t.schedule={time:'—'};
  D.tasks.unshift(t);
  log(D,'user',`${D.user}创建${TT[t.type].l}任务「${t.title}」`,'gold');
  toast(d.type==='once'?`任务「${esc(t.title)}」已创建并开始执行`:`任务「${esc(t.title)}」已创建`);
  highlight(t.id);ui.tab='studio';ui.main='tasks';ui.taskFilter='all';closeModal();render();
}

/* =====================================================================
   Task engine (模拟时钟 / 状态联动)
   ===================================================================== */
function genOutput(D,t){
  const r=t.result||{name:t.title,kind:t.deliver.some(x=>x.includes('报表'))?'报表':'报告',summary:`由 ${workersOf(t).map(id=>W(id,D).name).join('、')} 协作完成，共 ${t.steps.length} 个步骤。`,
    metrics:[['执行步骤',t.steps.length+' 步'],['协作数字员工',workersOf(t).length+' 位'],['调用 Skills',new Set(t.steps.flatMap(s=>s.skills)).size+' 项'],['耗时','约 '+t.steps.length*STEP_SEC+' 秒']],
    chart:{type:'bar',title:'各步骤处理数据量（条）',labels:t.steps.map((_,i)=>'步骤 '+(i+1)),values:t.steps.map((_,i)=>120+((i*53)%90))},
    findings:t.steps.map(s=>`${s.title}：${s.out}`)};
  const o={id:uid('o'),task:t.id,w:t.steps[t.steps.length-1].w,date:TODAY,time:nowHM(),pushed:true,recipients:t.recipients.length?t.recipients:[D.user],...clone(r)};
  D.outputs.push(o);t.outputs.push(o.id);return o;
}
function finishTask(D,t,silent){
  t.status='done';
  const drafts=D.outputs.filter(o=>o.task===t.id&&!o.pushed);
  drafts.forEach(o=>o.pushed=true);
  if(!drafts.length) genOutput(D,t);
  t.steps.forEach(s=>{const w=D.workers.find(x=>x.id===s.w);if(w)w.done++});
  log(D,t.steps[t.steps.length-1].w,`「${t.title}」已完成${t.recipients.length?'，成果已推送至 '+t.recipients.join('、'):''}`,'green');
  if(!silent&&D===cur()) toast(`「${esc(t.title)}」已完成${t.recipients.length?'，成果已推送至 '+esc(t.recipients.join('、')):''}`);
}
function advance(D,t,i){
  const s=t.steps[i];s.st='done';
  log(D,s.w,`完成「${s.title}」：${s.out}`,'green');
  const n=t.steps[i+1];
  if(!n){finishTask(D,t);return}
  if(n.confirm&&t.needConfirm!==false){n.st='confirm';t.status='confirm';log(D,'user',`${t.title} 进入人工确认节点：${n.title}`,'orange');if(D===cur())toast(`「${esc(t.title)}」需要你确认：${esc(n.title)}`,'orange','hand-palm')}
  else{n.st='running';log(D,n.w,`开始「${n.title}」· ${t.title}`,'cyan')}
}
setInterval(()=>{
  let changed=false;
  for(const k in DATA){const D=DATA[k];for(const t of D.tasks){
    if(t.status!=='running')continue;const i=t.steps.findIndex(s=>s.st==='running');
    if(i<0){t.steps[0].st='running';continue}
    t._t=(t._t||0)+1;if(t._t<STEP_SEC)continue;t._t=0;advance(D,t,i);changed=true;
  }}
  if(changed) render(true);
},1000);

function runTask(id){
  const D=cur(),t=D.tasks.find(x=>x.id===id);
  t.steps.forEach((s,i)=>s.st=i?'pending':'running');t.status='running';t._t=0;
  if(t.type==='once'||t.type==='event') t.schedule={...t.schedule,date:TODAY,time:nowHM()};
  log(D,t.steps[0].w,t.type==='event'?`事件触发（${t.trigger||'模拟'}），开始「${t.steps[0].title}」`:`开始「${t.steps[0].title}」· ${t.title}`,t.type==='event'?'orange':'cyan');
  toast(`「${esc(t.title)}」开始执行`,'cyan','play-circle');render(true);
}
function confirmTask(id){
  const D=cur(),t=D.tasks.find(x=>x.id===id);if(!t||t.status!=='confirm')return;
  const s=t.steps.find(x=>x.st==='confirm');
  const gate=s.gate||GATE_DEFAULT;
  if(!gate.every(g=>(t.gateChk||[]).includes(g))){toast('请先完成全部核对项','orange','list-checks');closeDialog();openDrawer('task',id);return}
  s.st='done';t.gateChk=[];
  log(D,'user',`${D.user}确认「${s.title}」· ${t.title}`,'gold');
  const rest=t.steps.slice(t.steps.indexOf(s)+1);
  if(rest.length){rest[0].st='running';t.status='running';toast('已确认，数字员工继续执行')}
  else finishTask(D,t);
  closeDialog();render(true);
}
function rejectTask(id){
  const D=cur(),t=D.tasks.find(x=>x.id===id),cs=t.steps.find(x=>x.st==='confirm');
  const i=t.steps.indexOf(cs),prev=t.steps[i-1];const note=($('#rej')||{}).value||'';
  cs.st='pending';if(prev){prev.st='running';if(note)prev.out=prev.out.replace(/（已按意见修订）$/,'')+'（已按意见修订）'}else cs.st='running';
  t.status='running';t._t=0;ui.reject=null;t.gateChk=[];
  log(D,'user',`${D.user}退回修改${note?'：'+note:''}`,'gold');
  toast(`修改意见已发送给 ${esc(W((prev||cs).w,D).name)}，正在重做`,'cyan','arrow-u-up-left');render(true);
}
function retryTask(id){
  const D=cur(),t=D.tasks.find(x=>x.id===id),es=t.steps.find(x=>x.st==='error');
  const sup=($('#supp')||{}).value||'';
  if(es){es.st='running';if(es.recover)es.out=es.recover;else es.out=`已${sup?'结合补充信息':'重新获取数据并'}完成「${es.title}」。`}
  t.status='running';t._t=0;t.errorMsg='';
  log(D,'user',`${D.user}${sup?'补充信息并':''}重试「${t.title}」`,'gold');
  toast(sup?'已补充信息，任务恢复执行':'任务已重试','cyan','arrow-clockwise');render(true);
}

/* =====================================================================
   Events
   ===================================================================== */
const A={
  tab:a=>{if(a==='studio'&&ui.tab==='studio')ui.main='tasks';ui.tab=a;closeDrawer();render();window.scrollTo({top:0})},
  scn:a=>{closePicks();if(ui.scn===a)return;ui.scn=a;ui.focusTask=null;closeDrawer();render();toast(`已切换到 ${DATA[a].label}`,'cyan','swap');scnChanged()},
  theme:()=>toggleTheme(),
  pick:a=>{const was=ui.pick===a;closePicks();if(was)return;ui.pick=a;document.querySelector(`.as .pick[data-pick="${a}"]`)?.classList.add('open')},
  persona:a=>setPersona(a),
  main:a=>{ui.tab='studio';ui.main=a;render();window.scrollTo({top:0})},
  gotoCalendar:()=>{ui.tab='studio';ui.main='tasks';ui.taskView='calendar';render();window.scrollTo({top:0})},
  focusTask:a=>{ui.focusTask=a;render(true)},
  kpiOv:a=>{ui.kpiOv=a;renderKpiOv()},
  ovGo:a=>{const [k,id]=a.split(':');closeModal();if(k==='task'||k==='worker')openDrawer(k,id);else if(k==='main')A.main(id)},
  openWorker:a=>openDrawer('worker',a),openTask:a=>openDrawer('task',a),openSkill:a=>openDrawer('skill',a),openKg:a=>openDrawer('kg',a),
  openOutput:a=>openOutput(a),closeDrawer,closeModal,closeDialog,
  newWorker:()=>{closeDrawer();openWorkerBuilder()},editWorker:a=>{closeDrawer();openWorkerBuilder({edit:a})},
  assignWorker:a=>{closeDrawer();openTaskBuilder({worker:a})},newTask:()=>{closeDrawer();openTaskBuilder()},
  useCombo:a=>openWorkerBuilder({combo:+a}),
  openChat:()=>{closeDrawer();window.EEOChat&&EEOChat.open()},
  skillNewWorker:a=>{closeDrawer();openWorkerBuilder({skills:[a]})},
  gateChk:a=>{const [id,g]=a.split('|'),t=cur().tasks.find(x=>x.id===id);t.gateChk=t.gateChk||[];const i=t.gateChk.indexOf(g);i<0?t.gateChk.push(g):t.gateChk.splice(i,1);renderDrawer()},
  resetDemo:()=>confirmDialog('重置演示？','所有演示数据将恢复到初始状态（新建的数字员工、任务与知识图谱将被清除）。','重置',()=>location.reload(),false),
  copyWorker:a=>{const D=cur(),w=D.workers.find(x=>x.id===a),n={...clone(w),id:uid('w'),name:w.name+' 副本',done:0,rate:'—'};D.workers.splice(D.workers.indexOf(w)+1,0,n);toast(`已复制为「${esc(n.name)}」`);highlight(n.id);render();openDrawer('worker',n.id)},
  delWorker:a=>{const D=cur(),w=D.workers.find(x=>x.id===a),n=D.tasks.filter(t=>t.status!=='done'&&t.steps.some(s=>s.w===a)).length;
    confirmDialog(`删除「${esc(w.name)}」？`,`删除后不可恢复。${n?`其参与的 ${n} 项未完成任务将保留，但需要重新指派执行人员。`:''}`,'删除',()=>{D.workers=D.workers.filter(x=>x.id!==a);closeDrawer();toast(`已删除「${esc(w.name)}」`,'red','trash');render()})},
  toggleWorker:a=>{const w=cur().workers.find(x=>x.id===a);w.enabled=!w.enabled;toast(`「${esc(w.name)}」已${w.enabled?'启用':'停用'}`,w.enabled?'green':'orange',w.enabled?'check-circle':'pause-circle');render(true)},
  runTask:a=>runTask(a),pauseTask:a=>{const t=cur().tasks.find(x=>x.id===a);t.status='pending';t.steps.forEach(s=>{if(s.st==='running')s.st='pending'});toast('任务已暂停','orange','pause-circle');render(true)},
  confirmTask:a=>confirmTask(a),showReject:a=>{ui.reject=a;if(ui.drawer?.id!==a)openDrawer('task',a);else renderDrawer()},cancelReject:()=>{ui.reject=null;renderDrawer()},
  rejectTask:a=>rejectTask(a),retryTask:a=>retryTask(a),
  delTask:a=>{const D=cur(),t=D.tasks.find(x=>x.id===a);confirmDialog(`删除任务「${esc(t.title)}」？`,'任务及其执行记录将被删除，已生成的成果仍保留在成果列表中。','删除',()=>{D.tasks=D.tasks.filter(x=>x.id!==a);closeDrawer();toast('任务已删除','red','trash');render()})},
  taskView:a=>{ui.taskView=a;render()},taskFilter:a=>{ui.taskFilter=a;render(true)},week:a=>{ui.weekOffset=+a?ui.weekOffset+(+a):0;render(true)},
  skillFilter:a=>{ui.skillFilter=a;render(true)},
  skillFmt:a=>{const [id,v]=a.split('|');SK(id).cfg.fmt=v;renderDrawer()},skillConfirm:a=>{const s=SK(a);s.cfg.confirm=!s.cfg.confirm;renderDrawer()},
  addSkillTo:a=>{const w=W($('#addTo').value);w.skills.push(a);toast(`已为「${esc(w.name)}」添加 Skill「${esc(SK(a).name)}」`);render(true)},
  mountKg:a=>{const w=W($('#mountTo').value);w.kgs.push(a);toast(`已将「${esc(kgName(a))}」挂载到「${esc(w.name)}」`);render(true)},
  unmountKg:a=>{const [wid,d]=a.split('|'),w=W(wid);w.kgs=w.kgs.filter(x=>x!==d);toast(`已从「${esc(w.name)}」卸载「${esc(kgName(d))}」`,'orange','link-break');render(true)},
  newSkill:()=>openNewSkill(),
  nsCat:a=>{_ns.cat=a;document.querySelectorAll('#ns-cat button').forEach(b=>b.classList.toggle('on',b.dataset.arg===a))},
  nsIcon:a=>{_ns.icon=a;document.querySelectorAll('#ns-icons button').forEach(b=>b.classList.toggle('on',b.dataset.arg===a))},
  nsCreate:()=>{const n=$('#ns-name').value.trim();if(!n){$('#ns-name').focus();return}const s={id:uid('u'),name:n,cat:_ns.cat,icon:_ns.icon,desc:$('#ns-desc').value.trim()||'自定义 Skill'};SKILLS.push(s);closeDialog();ui.tab='studio';ui.main='skills';ui.skillFilter='all';highlight(s.id);toast(`Skill「${esc(n)}」已创建，可在数字员工配置中搭载`);render()},
  newKg:()=>openKgPicker(),
  buildKg:a=>openKgBuild(a,null),
  kgSrc:a=>{kgBuild.src[a]=!kgBuild.src[a];renderKgBuild()},
  kgStart:()=>{if(!Object.values(kgBuild.src).some(Boolean)){toast('请至少选择一类知识素材','orange','warning');return}kgAdvance()},
  kgDone:()=>{const {d,onDone}=kgBuild;kgBuild=null;closeDialog();toast(`「${esc(kgName(d))}」构建完成`);if(onDone)onDone(d);else{ui.tab='studio';ui.main='kg';highlight(d);render()}},
  exportOut:()=>toast('已导出 PDF','cyan','download-simple'),
  repush:a=>{const o=cur().outputs.find(x=>x.id===a);toast(`已再次推送至 ${esc(o.recipients.join('、'))}`,'green','paper-plane-tilt')},
  /* builder */
  bSend:()=>{const el=$('#binput');bSend(el.value);el.value=''},
  bChip:a=>bSend(a),bTest:()=>bTest(),bPublish:()=>bPublish(),bCreateTask:()=>bCreateTask(),
  bJump:a=>{const el=document.getElementById(a);el&&$('#bform').scrollTo({top:el.offsetTop-10})},
  bJumpSkill:()=>{const el=document.getElementById('sec-skill');el&&$('#bform').scrollTo({top:el.offsetTop-10})},
  bColor:a=>{B.draft.color=a;wChanged()},bIcon:a=>{B.draft.icon=a;wChanged()},
  bDelDuty:a=>{B.draft.duties.splice(+a,1);wChanged()},
  bAddDuty:()=>{const el=$('#dutyIn'),v=el.value.trim();if(!v)return;B.draft.duties.push(v);wChanged()},
  bDelSkill:a=>{B.draft.skills=B.draft.skills.filter(x=>x!==a);wChanged()},
  bAddSkill:a=>{B.draft.skills.push(a);wChanged()},
  bToggleSkill:a=>{const s=B.draft.skills;s.includes(a)?s.splice(s.indexOf(a),1):s.push(a);wChanged()},
  bAllSkills:()=>{B.showAllSkills=!B.showAllSkills;renderForm()},bAllDev:()=>{B.showAllDev=!B.showAllDev;renderForm()},
  bToggleKg:a=>{const k=B.draft.kgs;k.includes(a)?k.splice(k.indexOf(a),1):k.push(a);wChanged()},
  bBuildKg:a=>openKgBuild(a,d=>{if(B&&!B.draft.kgs.includes(d)){B.draft.kgs.push(d);B.msgs.push(aiMsg(`「${esc(kgName(d))}」已构建并挂载。`));renderMsgs();wChanged()}}),
  bToggleRes:a=>{const r=B.draft.res;r.includes(a)?r.splice(r.indexOf(a),1):r.push(a);wChanged()},
  bScope:a=>{const s=B.draft.scope;s.includes(a)?s.splice(s.indexOf(a),1):s.push(a);wChanged()},
  bPerm:a=>{const p=PERMS.find(x=>x.k===a);if(p.locked){toast('数据查询与分析为基础权限，不可关闭','orange','lock');return}const d=B.draft;d.perms[a]=d.perms[a]?0:1;if(d.perms.order||d.perms.control)d.rules.confirm=true;if(a==='control'&&d.perms.control)toast('设备控制为高风险权限：每次执行前均需审批','orange','shield-warning');wChanged()},
  bRule:a=>{const d=B.draft;if(a==='confirm'&&(d.perms.order||d.perms.control)){toast('已授权工单 / 设备控制，人工确认不可关闭','orange','lock');return}d.rules[a]=!d.rules[a];wChanged()},
  bNotify:a=>{const n=B.draft.rules.notify;n.includes(a)?n.splice(n.indexOf(a),1):n.push(a);wChanged()},
  bType:a=>{B.draft.type=a;renderForm();renderFoot()},
  bDelStep:a=>{B.draft.steps.splice(+a,1);renderForm();renderFoot()},
  bAddStep:()=>{const el=$('#stepIn'),v=el.value.trim();if(!v)return;const D=cur(),last=B.draft.steps[B.draft.steps.length-1],w=last?W(last.w,D):D.workers[0];B.draft.steps.push({w:w.id,title:v,skills:[w.skills[0]]});renderForm();renderFoot()},
  bDeliver:a=>{const x=B.draft.deliver;x.includes(a)?x.splice(x.indexOf(a),1):x.push(a);renderForm()},
  bRecip:a=>{const x=B.draft.recipients;x.includes(a)?x.splice(x.indexOf(a),1):x.push(a);renderForm()},
  bNeedConfirm:()=>{B.draft.needConfirm=!B.draft.needConfirm;renderForm()}
};
function wChanged(){if(B.tested){B.tested=false}renderForm();renderFoot()}

document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el||el.disabled)return;
  const f=A[el.dataset.act];if(f){e.preventDefault();f(el.dataset.arg)}
});
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.dataset.input==='wq'){ui.wq=t.value;$('#wgrid').innerHTML=workerGrid();fitTagRows($('#wgrid'));return}
  if(t.dataset.bind&&B){B.draft[t.dataset.bind]=t.value;if(B.kind==='worker'){B.tested=false}renderFoot()}
});
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.dataset.bindrule&&B){B.draft.rules[t.dataset.bindrule]=t.value;B.tested=false;renderFoot()}
  if(t.dataset.bind&&B&&['freq','weekday'].includes(t.dataset.bind)){B.draft[t.dataset.bind]=t.value;renderForm()}
  if(t.dataset.step&&B){const D=cur(),s=B.draft.steps[+t.dataset.step],w=W(t.value,D);s.w=w.id;const keep=s.skills.filter(x=>w.skills.includes(x));s.skills=keep.length?keep:[w.skills[0]];renderForm()}
  if(t.dataset.cfg){SK(t.dataset.arg).cfg[t.dataset.cfg]=t.value}
});
document.addEventListener('keydown',e=>{
  const tag=e.target.tagName;
  if(e.key==='Enter'&&!e.shiftKey&&e.target.id==='binput'){e.preventDefault();A.bSend();return}
  if(e.key==='Enter'&&e.target.id==='dutyIn'){e.preventDefault();A.bAddDuty();return}
  if(e.key==='Enter'&&e.target.id==='stepIn'){e.preventDefault();A.bAddStep();return}
  if(e.key==='Escape'){if(e.target.closest&&e.target.closest('#eeo'))return;if(!window.AgentStudio.hasOverlay())return;e.stopImmediatePropagation();if($('#dialog-root').innerHTML){closeDialog();kgBuild=null}else if($('#modal-root').innerHTML)closeModal();else closeDrawer();return}
  if((e.key==='m'||e.key==='M')&&!/INPUT|TEXTAREA|SELECT/.test(tag)&&!e.metaKey&&!e.ctrlKey) toggleTheme();
});
function toggleTheme(){
  const t=document.documentElement.dataset.theme==='dark'?'light':'dark';
  document.documentElement.dataset.theme=t;localStorage.setItem('agentStudioTheme',t);
}
/* =====================================================================
   Bridge with the AI 助手 (js/chat.js) — one system, shared state
   ===================================================================== */
// The AI 助手 follows the 场景 dropdown (SEMI / AIDC)
// Scene + role survive reloads (the chat itself starts fresh each time)
const saveCtx=()=>{try{localStorage.setItem('agentStudioCtx',JSON.stringify({scn:ui.scn,persona:ui.persona}))}catch(e){}};
const scnChanged=()=>{saveCtx();window.dispatchEvent(new CustomEvent('as:scn',{detail:{scn:ui.scn}}))};
/* Demo roles (角色 dropdown on the 工作台) — SEMI has two journeys (SEMI 场景详细设计 V0.5):
   厂务经理 (经理助理 · 晨报 / 报表 / 隐患) and 电课经理 (配置电课值班工程师 · 电压暂降排查).
   Switching tells the AI 助手 to swap its SEMI scenario (as:persona). */
const PERSONAS={semi:[['mgr','厂务经理','经理助理 · 晨报、能评报表、隐患复查'],['elec','电课经理','电课值班工程师 · 配置与电压暂降排查']]};
/* Persona headshots, cropped from the SEMI storyline slide (ref kickoff deck, page 9). AIDC has none: person icon. */
const PERSONA_AV={mgr:'assets/personas/semi-mgr.jpg',elec:'assets/personas/semi-elec.jpg'};
const roleAv=(k,name,cls)=>PERSONA_AV[k]?`<span class="${cls} av-photo"><img src="${PERSONA_AV[k]}" alt="${esc(name)}"></span>`:`<span class="${cls} t-role"><i class="ph-fill ph-user"></i></span>`;
/* 工作台 bottom row: 场景 and 角色 dropdowns (menus open upward). */
const SCN_SHORT={semi:'电子厂房',aidc:'数据中心'};
const SCN_IC={semi:['cpu','green'],aidc:['hard-drives','cyan']};
const scnIc=(k,cls='mm-av')=>`<span class="${cls} t-${SCN_IC[k][1]}"><i class="ph-fill ph-${SCN_IC[k][0]}"></i></span>`;
const pickItem=(act,arg,on,av,title,sub)=>`<button class="mm-item ${on?'on':''}" role="menuitemradio" aria-checked="${on}" data-act="${act}" data-arg="${arg}">${av}<span><b>${title}</b><small>${sub}</small></span>${on?'<i class="ph-bold ph-check"></i>':''}</button>`;
const scnMenu=()=>`<div class="mm-h">切换业务场景</div>`+['semi','aidc'].map(k=>pickItem('scn',k,ui.scn===k,scnIc(k),SCN_SHORT[k],DATA[k].label)).join('');
function roleMenu(D){
  const roles=PERSONAS[ui.scn];
  return `<div class="mm-h">切换角色</div>`+(roles?roles.map(([k,l,d])=>pickItem('persona',k,ui.persona===k,roleAv(k,l,'mm-av'),l,d)).join('')
    :`<div class="mm-item on"><span class="mm-av">${D.user[0]}</span><span><b>${D.user}</b><small>${SCN_SHORT[ui.scn]}场景的角色</small></span><i class="ph-bold ph-check"></i></div>`);
}
// 场景 / 角色 pills in the header (menus open downward, right-aligned)
function headPickers(D){
  const pick=(key,label,value,menu,icon='',single=false)=>`<div class="pick ${ui.pick===key?'open':''} ${single?'single':''}" data-pick="${key}"><button class="pick-btn" data-act="pick" data-arg="${key}" aria-haspopup="menu"><span class="pick-k">${label}：</span>${icon}<b>${value}</b><i class="ph-bold ph-caret-down"></i></button><div class="pick-menu" role="menu">${menu}</div></div>`;
  return pick('scn','场景',SCN_SHORT[ui.scn],scnMenu(),scnIc(ui.scn,'pick-ic'))+pick('role','角色',D.user,roleMenu(D),'',singleRole());
}
/* Greeting row: the role and the scene are dashed-underlined dropdown triggers
   (same menus as the 场景 / 角色 row; these open downward under the label). */
// A scene with only one role (AIDC) shows no dropdown arrow on the role
const singleRole=()=>!(PERSONAS[ui.scn]?.length>1);
function greetPick(key,icon,text,menu,title,single=false){
  return `<span class="pick gpick ${ui.pick===key?'open':''} ${single?'single':''}" data-pick="${key}"><button class="gpick-btn" data-act="pick" data-arg="${key}" aria-haspopup="menu" title="${title}">${icon}<span class="gpick-t">${text}</span><i class="ph-fill ph-caret-down gpick-caret" aria-hidden="true"></i></button><div class="pick-menu" role="menu">${menu}</div></span>`;
}
// Open state lives in ui.pick so the periodic re-render (running tasks) keeps a menu open
function closePicks(){ui.pick=null;document.querySelectorAll('.as .pick.open').forEach(p=>p.classList.remove('open'))}
function setPersona(k){
  closePicks();
  if(ui.persona===k)return;
  ui.persona=k;DATA.semi.user=PERSONAS.semi.find(p=>p[0]===k)[1];
  saveCtx();
  render(true);
  toast(`已切换角色：${esc(DATA.semi.user)}`,'cyan','user-switch');
  window.dispatchEvent(new CustomEvent('as:persona',{detail:{persona:k}}));
}
document.addEventListener('click',e=>{if(!e.target.closest('.pick'))closePicks()});
window.AgentStudio={
  toast,toggleTheme,
  scn:()=>ui.scn,
  persona:()=>ui.persona,
  closePicks:()=>closePicks(),
  // Avatar look-up for chat tags: exact name, or the short form (场景构建师 → 数据中心场景构建师)
  worker(name){for(const k of Object.keys(DATA)){const w=(DATA[k].workers||[]).find(x=>x.name===name||x.name.endsWith(name));if(w)return{icon:w.icon,color:w.color||'cyan'}}return null},
  openOutput(id){if(ui.scn!=='semi'&&!DATA[ui.scn].outputs.some(o=>o.id===id)){ui.scn='semi';ui.focusTask=null;render();scnChanged()}openOutput(id)},
  closeDrawer:()=>closeDrawer(),
  openWorker(id,scn='semi'){const sw=ui.scn!==scn;if(sw){ui.scn=scn;ui.focusTask=null}ui.tab='studio';render();openDrawer('worker',id);if(sw)scnChanged()},
  hasOverlay:()=>!!document.querySelector('#drawer-root .drawer, #modal-root .mwrap, #dialog-root .mwrap')
};
window.addEventListener('eeo:event',e=>{
  const ev=e.detail||{};
  // AIDC chat events carry their own log line / output (see js/chat-aidc.js)
  if(ev.scn==='aidc'){
    const A=DATA.aidc;
    if(ev.log) log(A,ev.w||'aw2',ev.log,ev.tone||'cyan');
    if(ev.output) A.outputs.push({id:uid('o'),task:null,w:ev.w||'aw2',date:TODAY,time:ev.time||nowHM(),pushed:true,recipients:['运维主管'],metrics:[],findings:[],...ev.output});
    if(ui.scn==='aidc') render(true);
    return;
  }
  const D=DATA.semi;
  if(ev.type==='morning-brief') log(D,'sw6','推送今日厂务运行晨报：四科室整体正常，今日待办 2 项','green');
  if(ev.type==='brief-ready') log(D,'sw6','已生成 9:30 领导汇报要点','green');
  if(ev.type==='report-sent'){
    const rows=ev.rows||[];
    D.outputs.push({id:uid('o'),name:'11 月分科室用电量报表（能评）',kind:'报表',task:null,w:'sw6',date:TODAY,time:ev.time||nowHM(),pushed:true,recipients:[ev.to||'能源管理组'],
      summary:`2026 年 11 月全厂分科室用电量（能评口径），合计 ${ev.total||'—'} MWh，环比 ${ev.delta||'—'}。经厂务经理确认后由经理助理发送。`,
      metrics:[['合计用电',`${ev.total||'—'} MWh`],['环比',ev.delta||'—'],['统计周期','2026-11'],['接收','能源管理组']],
      chart:{type:'bar',title:'各科室 11 月用电量（MWh）',labels:rows.map(r=>r.dept),values:rows.map(r=>r.nov)},
      findings:['数据来源：EEO 计量（授权范围），完整自然月口径。','发送属于对外操作，已由厂务经理人工确认。'],sources:['厂务运行数据','报表模板库']});
    log(D,'sw6',`能评用电量报表已发送至 ${ev.to||'能源管理组'}`,'green');
  }
  if(ev.type==='hazard-notified') log(D,'sw6','隐患复查完成：已通知 2 位责任人跟进 H-03 / H-04','orange');
  if(ev.type==='plan-confirmed') log(D,'user','厂务经理确认明日计划','gold');
  // 电课经理 · 场景 3 / 4 (js/chat-semi-elec.js)
  if(ev.type==='elec-worker-published'&&!D.workers.some(w=>w.id==='sw7')){
    D.workers.splice(1,0,{id:'sw7',name:'电课值班工程师',role:'7×24 值守 110kV 变电站与 Fab 配电系统，电压暂降自动排查并出具双报告',icon:'lightning',color:'cyan',
      skills:['m-alarm','m-soe','m-wave','m-trace','m-relate','m-econ','s-report','s-push'],kgs:['ion9000','p7','busway'],res:['sr1','sr3','sr6','sr8','sr10'],
      duties:['7×24 监测 28 个 PQ 监测点与电压暂降告警','多点告警聚合并自动发起故障溯源','评估设备、生产与经济影响','生成技术分析报告与经济损失报告，复核后推送'],
      perms:{read:1,report:1,page:1,order:0,control:0},scope:['110kV 变电站','Fab1','Fab2','CUB 动力站'],
      rules:{confirm:true,escalate:true,hours:'7×24 全天候',notify:['电课经理']},done:0,rate:'—',enabled:true});
    // the published worker takes over the voltage-sag task (same worker ID as scene 4)
    D.tasks.filter(t=>t.id==='st1').forEach(t=>t.steps.forEach(s=>{if(s.w==='sw1')s.w='sw7'}));
    log(D,'sw7',`电课经理发布上岗（${ev.wid||'DW-ELEC-01'}）· 7×24 值守，${ev.escalate||30} 分钟未定位来源升级厂务经理`,'green');
    highlight('sw7');
  }
  if(ev.type==='elec-sag-triggered') log(D,'sw7','电压暂降告警触发：3 个 PQ 监测点告警已聚合，创建分析任务 T-SAG-0942','orange');
  if(ev.type==='elec-sag-traced') log(D,'sw7','溯源完成：暂降源为上游 220kV 变电站（外部电网），置信度 92%','green');
  if(ev.type==='elec-sag-impact') log(D,'sw7','影响评估完成：Fab2 光刻区停机 46 分钟，经济损失约 ¥38.6 万','green');
  if(ev.type==='elec-sag-reported') log(D,'sw7','技术分析报告与经济损失报告已生成，等待电课经理复核','orange');
  if(ev.type==='elec-sag-pushed'){
    const t=D.tasks.find(x=>x.id==='st1');
    log(D,'user','电课经理复核并推送电压暂降分析报告','gold');
    if(t&&t.status==='confirm'){const s=t.steps.find(x=>x.st==='confirm');if(s)s.st='done';t.gateChk=[];finishTask(D,t,true)}
  }
  if(ui.scn==='semi') render(true);
});

(function init(){
  const t=localStorage.getItem('agentStudioTheme')||'dark';
  document.documentElement.dataset.theme=t;
  // Restore the last scene + role before the first render (the AI 助手 reads them when it boots)
  try{
    const sv=JSON.parse(localStorage.getItem('agentStudioCtx')||'{}');
    if(DATA[sv.scn])ui.scn=sv.scn;
    const p=PERSONAS.semi.find(x=>x[0]===sv.persona);
    if(p){ui.persona=p[0];DATA.semi.user=p[1]}
  }catch(e){}
  render();
})();
