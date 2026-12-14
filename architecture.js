// Rows and columns describe the same diagram at successive scroll stops.
// An edge points from the caller to the callee, or from an artifact to its consumer.
const artifactSteps = [
  {
    name:'PageAgent 直接执行', reason:'先解决“能不能取到”。PageAgent 操作页面，分析接口，读取、转换并发送数据。',
    effect:'这次留下的是交付结果。下次执行还要让模型观察页面和响应、决定下一步，重复消耗 token。',
    caption:'一次任务，一次完整探索。',
    nodes:[['src','源系统','业务页面与接口',0,1],['agent','PageAgent','观察、决策、执行',1.5,1],['dst','目标系统','接收数据',3,1]], edges:[['src','agent'],['agent','dst']]
  },
  {
    name:'把做法存成 Shell', reason:'同一项任务明天还要跑。PageAgent 先走通链路，再把取数、转换和交付步骤写成可执行的 Shell。',
    effect:'再次执行时，可以带入新的任务参数复用这份计划。早期 Shell 同时承担源端处理和目标端转换。', caption:'首次探索生成 Shell，后续同类任务执行已有计划。',
    nodes:[['src','源系统','业务页面与接口',0,1],['agent','PageAgent','探索并生成',1.5,0],['shell','Shell','任务执行计划',1.5,1],['dst','目标系统','接收数据',3,1]], edges:[['agent','shell'],['src','shell'],['shell','dst']]
  },
  {
    name:'PageAgent 学习并生成 Profile',reason:'变更筛选条件时，Agent 过去要重新分析同一套接口。现在 PageAgent 在源系统中观察页面和请求，核对样本，将字段含义、接口依赖和查询方法写入 Profile。',
    effect:'下一项任务可以沿用这些知识。PageAgent 根据任务要求引用 Profile，生成负责筛选、关联和组装数据的 Shell。',caption:'PageAgent 生成一份 Profile，再用这份知识生成不同任务的 Shell。',
    nodes:[['src','源系统','页面、接口与样本',0,0],['agent','PageAgent','学习、验证并生成',0,1],['profile','Profile','已验证的领域知识',1,1],['shell','Shell A','按日采集',2,0],['shellB','Shell B','按条件补录',2,2],['dst','源数据集','保留领域字段',3,1]], edges:[['src','agent'],['agent','profile'],['profile','shell'],['profile','shellB'],['shell','dst'],['shellB','dst']]
  },
  {
    name:'让每个出口有自己的 Mapping', reason:'审核集成中的多种来源汇入同一接收方。做通用集成后，同一批记录可能送往不同系统，各自要求不同的字段、单位和层级。',
    effect:'Shell 生成源数据集。Mapping 把选定数据集转换成目标请求，Connector 指定接口、鉴权引用和交付方式。接第二个目标时，可以沿用已验证的采集知识。', caption:'每条线代表一项配置好的数据流。多个来源与多个目标按需组合。',
    nodes:[['src','Profile A','源系统 A',0,0],['profileB','Profile B','源系统 B',0,2],['shell','Shell A','源数据集 A',1,0],['shellB','Shell B','源数据集 B',1,2],['mapA','Mapping A','出库转换',2,0],['mapAB','Mapping A→B','按目标 B 转换',2,1],['mapB','Mapping B','按目标 B 转换',2,2],['dst','Connector A','目标接口 A',3,0],['dstB','Connector B','目标接口 B',3,2]], edges:[['src','shell'],['profileB','shellB'],['shell','mapA'],['shell','mapAB'],['mapAB','dstB'],['shellB','mapB'],['mapA','dst'],['mapB','dstB']]
  }
];
// The MCP step extends the running system in place. Reuse the same coordinates and links.
const runtimeCore = {
  wideGraph: true,
  group: {name:'OAUse Web 发布包', members:['web','server','host']},
  nodes: [
    ['web','Web','浏览器中的界面',.25,.35],
    ['server','Web Server','管理 API',1.50,.35],
    ['host','Agent Host','Agent 与任务执行',2.96,.35],
    ['os','OSUse','调度、存储与中转',1.50,1.85],
    ['ext','Extension','Chrome 浏览器执行器',2.96,1.85]
  ],
  edges: [
    ['web','server','http'], ['host','server','http'], ['server','os','http'],
    ['host','os','http',-15], ['host','os','ws',15], ['os','ext','ws']
  ]
};
const runtimeSteps = [
  {name:'Extension',reason:'最初，PageAgent 在扩展中观察页面和分析请求。用户也在扩展里配置和管理任务。',effect:'页面能力、模型决策和管理界面共用浏览器运行环境。',caption:'一个扩展承担管理与执行。',nodes:[['ext','Extension','配置、PageAgent、浏览器',1.5,1]],edges:[]},
  {name:'本地文件服务 · HTTP',reason:'扩展需要读取客户机器上的文件，于是通过本机 HTTP 请求 OSUse。',effect:'例如读取文件时，扩展调用 /v1/files/read，OSUse 完成读取并返回结果。',caption:'HTTP 箭头从发起请求的扩展指向提供服务的 OSUse。',nodes:[['ext','Extension','发起文件请求',.5,1],['os','OSUse','本地文件 API',2.5,1]],edges:[['ext','os','http']]},
  {name:'定时任务增加 WebSocket',reason:'任务到点时，OSUse 需要主动通知扩展执行。扩展先连接 OSUse 的 /v1/runtime/extension，建立 WebSocket 长连接。',effect:'OSUse 在连接上发送 shell.run，扩展回报执行事件和 command.finished。文件读取继续使用 HTTP。',caption:'HTTP 单箭头表示请求的发起方向。WS 双箭头表示连接建立后的双向消息。',nodes:[['ext','Extension','执行任务、回报结果',.5,1],['os','OSUse','文件服务与任务调度',2.5,1]],edges:[['ext','os','http',-14],['ext','os','ws',14]]},
  {name:'增加 OSUseAdmin 运维界面',reason:'运维人员需要在浏览器中查看记录和维护配置。OSUseAdmin 作为前端应用，通过 OSUse 的 HTTP 服务读写数据。',effect:'扩展使用 HTTP 访问本地 API，并保持 WebSocket 运行时连接。',caption:'运维界面调用 HTTP 管理接口。扩展同时使用 HTTP 与 WebSocket。',nodes:[['ext','Extension','配置与执行',0,1],['os','OSUse','本地 API 与消息派发',1.5,1],['admin','OSUseAdmin','运维前端',3,1]],edges:[['ext','os','http',-14],['ext','os','ws',14],['admin','os','http']]},
  {
    name:'合并管理入口，迁移助手会话',
    reason:'在首个独立宿主引入前，Web 已提供助手和管理界面。Server 把会话命令提交给 OSUse，OSUse 派发给已连接的扩展。',
    effect:'这个阶段的扩展仍运行助手宿主页，并把会话增量写回 OSUse。助手、执行器命令与定时任务随后分批迁出。',
    caption:'Server 以 HTTP POST /v1/commands 提交命令。OSUse 保存记录，再经 WebSocket 发送 command.dispatch，扩展通过同一连接回报执行结果。',
    group:{name:'OAUse 管理端',members:['web','server']},
    nodes:[['web','Web','管理与助手界面',.25,.30],['server','Server','本地管理网关',1.55,.30],['os','OSUse','命令记录与派发',1.55,1.95],['ext','Extension','助手宿主页与浏览器',3,1.95]],
    edges:[['web','server','http'],['server','os','http'],['os','ext','ws']]
  },
  {
    name:'Agent Host 承载运行时',
    reason:'Web 页面经 HTTP 访问 Server。Server 向 OSUse 读写配置和提交命令。Agent Host 的配置管理写入也走 Server。',
    effect:'Agent Host 与 Chrome 扩展各自向 OSUse 建立 WebSocket。OSUse 向宿主派发任务。宿主需要操作页面时，经 OSUse 将调用转给扩展，结果沿原路返回。',
    caption:'Host 和 Extension 各自向 OSUse 建立 WebSocket。浏览器调用与结果经这两条连接中转，Host 另用 HTTP 读写运行数据。',
    ...runtimeCore
  },
  {
    ...runtimeCore,
    name:'在现有架构上接入本地 Agent',
    reason:'Web、Server 和 Agent Host 继续承担管理与任务执行。新增的 oause-browser 适配器把 OSUse 已有的浏览器通道开放给本地 Agent。',
    effect:'例如 Codex 通过 stdio 请求页面快照。oause-browser 建立隔离会话，经 WebSocket 把请求交给 OSUse，再由同一个 Chrome 扩展执行并返回结果。',
    caption:'高亮的是本次新增的浏览器 MCP 入口。Web Server 的 /mcp 另提供 Profile、Task 与 Run 管理。',
    nodes:[...runtimeCore.nodes,
      ['client','本地 Agent','Codex / Claude Code',.25,3.22],
      ['adapter','oause-browser','本机 MCP 适配器',1.50,3.22]
    ],
    edges:[...runtimeCore.edges,['client','adapter','stdio'],['adapter','os','ws']]
  }
];
const svgNs = 'http://www.w3.org/2000/svg';
function svg(tag, attributes) {
  const element = document.createElementNS(svgNs, tag);
  for (const [key,value] of Object.entries(attributes)) element.setAttribute(key,value);
  return element;
}
function story(id, steps) {
  const section = document.querySelector(`#${id}`);
  const screen = section.querySelector('.spread');
  const board = section.querySelector('svg');
  const nav = section.querySelector('.controls nav');
  const fields = ['.step-name','.reason','.effect','figcaption'].map(selector=>section.querySelector(selector));
  const markerId = `arrow-${id}`;
  const defs = svg('defs',{}), marker = svg('marker',{id:markerId,viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:7,markerHeight:7,orient:'auto-start-reverse'});
  marker.append(svg('path',{d:'M0 0 L10 5 L0 10Z',class:'tip'})); defs.append(marker);
  const wires = svg('g',{}), boxes = svg('g',{});
  const boundary = svg('g', {class:'group-boundary', display:'none'});
  const enclosure = svg('rect', {rx:9});
  const groupName = svg('text', {});
  boundary.append(enclosure, groupName);
  board.append(defs,boundary,wires,boxes);
  const buttons = steps.map((stage,i)=>{
    const b = document.createElement('button'); b.type='button'; b.textContent=i+1;
    b.setAttribute('aria-label',`第 ${i+1} 步，${stage.name}`);
    b.addEventListener('click',()=>window.scrollTo(0,scrollY+section.getBoundingClientRect().top+(i+.3)/steps.length*(section.offsetHeight-screen.offsetHeight)));
    nav.append(b); return b;
  });
  const records = new Map();
  const compact = matchMedia('(max-width:640px)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  let last = -1;
  function position(node, stage) {
    const [, , ,col,row] = node;
    if (!compact.matches) return [90+col*184,44+row*106];
    if (stage.wideGraph) return [48+col*101,40+row*84];
    return [76+row*134,36+col*76];
  }
  function draw() {
    const progress=Math.min(1,Math.max(0,-section.getBoundingClientRect().top/Math.max(1,section.offsetHeight-screen.offsetHeight)))*steps.length;
    const i=Math.min(steps.length-1,Math.floor(progress));
    const current = steps[i];
    const previous = steps[Math.max(0,i-1)];
    const blend=reduced.matches || i===0 ? 1 : Math.min(1,(progress-i)/.20);
    if(last!==i){
      [current.name,current.reason,current.effect,current.caption].forEach((value,n)=>fields[n].textContent=value);
      buttons.forEach((b,n)=>b.setAttribute('aria-current',n===i?'step':'false'));
      board.setAttribute('aria-label',`${current.name}。${current.caption}`);
      last=i;
    }
    const tall = current.wideGraph;
    board.setAttribute('viewBox', compact.matches ? `0 0 420 ${tall ? 365 : 302}` : `0 0 735 ${tall ? 430 : 300}`);
    const solitary = current.nodes.length === 1;
    const width = compact.matches ? (solitary ? 180 : 113) : (solitary ? 220 : 152);
    const height = compact.matches ? (solitary ? 66 : 44) : (solitary ? 84 : 60);
    const coordinates=new Map();
    for(const step of [previous,current])for(const node of step.nodes){
      const key=node[0]; if(coordinates.has(key))continue;
      const before=previous.nodes.find(n=>n[0]===key), after=current.nodes.find(n=>n[0]===key);
      const [x1,y1]=position(before||after, before ? previous : current), [x2,y2]=position(after||before, after ? current : previous);
      const x=x1+(x2-x1)*blend,y=y1+(y2-y1)*blend;
      coordinates.set(key,[x,y]);
      let item=records.get(key);
      if(!item){
        const g=svg('g',{'class':'component'}),rect=svg('rect',{rx:5}),title=svg('text',{'text-anchor':'middle','class':'node-name',y:-2}),sub=svg('text',{'text-anchor':'middle','class':'node-detail',y:16});
        g.append(rect,title,sub);boxes.append(g);item={g,rect,title,sub};records.set(key,item);
      }
      const data=after||before;
      item.rect.setAttribute('x',-width/2);item.rect.setAttribute('y',-height/2);item.rect.setAttribute('width',width);item.rect.setAttribute('height',height);
      item.title.textContent=data[1];item.sub.textContent=data[2];
      item.g.setAttribute('transform',`translate(${x},${y})`);item.g.style.opacity=before&&after?1:after?blend:1-blend;
      item.g.classList.toggle('addition',i>0&&!before&&!!after);
    }
    for(const [key,item] of records)if(!coordinates.has(key))item.g.style.opacity=0;
    if(current.group){
      const members = current.group.members.map(key => coordinates.get(key));
      const xs = members.map(([x]) => x), ys = members.map(([,y]) => y);
      const left = Math.min(...xs) - width/2 - 10;
      const top = Math.min(...ys) - height/2 - 25;
      enclosure.setAttribute('x', left);
      enclosure.setAttribute('y', top);
      enclosure.setAttribute('width', Math.max(...xs) + width/2 + 10 - left);
      enclosure.setAttribute('height', Math.max(...ys) + height/2 + 10 - top);
      groupName.setAttribute('x', left + 10);
      groupName.setAttribute('y', top + 18);
      groupName.textContent = current.group.name;
      boundary.removeAttribute('display');
      boundary.style.opacity = previous.group?.name === current.group.name ? 1 : blend;
    } else {
      boundary.setAttribute('display','none');
    }
    // Route lines to the node boundaries, keeping arrowheads visible outside the boxes.
    wires.replaceChildren();
    for (const [from,to,kind,offset = 0] of current.edges) {
      const [a,b] = coordinates.get(from), [c,d] = coordinates.get(to);
      const dx = c-a, dy = d-b;
      const distance = Math.hypot(dx,dy);
      const trim = Math.min(width/(2*Math.max(.01,Math.abs(dx))),height/(2*Math.max(.01,Math.abs(dy))));
      if (trim >= .5) continue;
      const nx = -dy/distance, ny = dx/distance;
      const x1 = a+dx*trim+nx*offset, y1 = b+dy*trim+ny*offset;
      const x2 = c-dx*trim+nx*offset, y2 = d-dy*trim+ny*offset;
      const line = svg('line',{x1,y1,x2,y2,'marker-end':`url(#${markerId})`,class:kind || 'normal'});
      if (kind === 'ws') line.setAttribute('marker-start',`url(#${markerId})`);
      const inherited = previous.edges.some(([a,b,protocol]) => a === from && b === to && protocol === kind);
      line.style.opacity = inherited ? 1 : blend;
      wires.append(line);
      const protocol = {http:'HTTP',ws:'WS',stdio:'stdio'}[kind];
      if (protocol) {
        const pad = offset > 0 ? 12 : -12;
        const label = svg('text',{x:(x1+x2)/2+nx*pad,y:(y1+y2)/2+ny*pad,
          'text-anchor':'middle','dominant-baseline':'central',class:'protocol-label'});
        label.textContent = protocol;
        label.style.opacity = line.style.opacity;
        wires.append(label);
      }
    }
  }
  return draw;
}
const renderers=[story('artifacts',artifactSteps),story('runtime',runtimeSteps)];
let scheduled=false;
function refresh(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;renderers.forEach(draw=>draw());});}
addEventListener('scroll',refresh,{passive:true});addEventListener('resize',refresh);
refresh();

// Older process-view links resolve to the current runtime overview.
const requestedView = new URLSearchParams(location.search).get('view');
if (['runtime','process','browser-mcp'].includes(requestedView)) {
  addEventListener('load', () => requestAnimationFrame(() => requestAnimationFrame(() => {
    const index = requestedView === 'browser-mcp' ? runtimeSteps.length - 1 : runtimeSteps.findIndex(stage => stage.wideGraph);
    document.querySelectorAll('#runtime .controls nav button')[index].click();
  })), {once:true});
}
