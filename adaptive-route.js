(() => {
  const chapter = document.querySelector('#reuse');
  const screen = chapter.querySelector('.solution-screen');
  const robot = chapter.querySelector('#courier');
  const packet = chapter.querySelector('#program-packet');
  const roadLine = chapter.querySelector('#live-road');
  const people = [...chapter.querySelectorAll('.human')];
  const list = chapter.querySelector('#actor-entries');
  const total = chapter.querySelector('#actor-total');
  const subtitle = chapter.querySelector('.solution-screen header p:last-child');
  const defaultSubtitle = subtitle.textContent;
  const heading = chapter.querySelector('#reuse-title');
  const note = chapter.querySelector('#flow-note');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const limit = n => Math.max(0, Math.min(1, n));
  const ramp = (p, a, b) => limit((p - a) / (b - a));
  const mix = (a, b, f) => a + (b - a) * f;
  const stages = [
    {actor:'A', label:'需求确认', result:'确认样本', hours:1},
    {actor:'机器人', label:'接口调研', result:'学习 Profile', hours:2},
    {actor:'机器人', label:'采集开发', result:'编排 Shell', hours:1},
    {actor:'机器人', label:'字段适配', result:'编制 Mapping', hours:.5},
    {actor:'机器人', label:'联调验证', result:'验证样本和回执', hours:.5},
    {actor:'B', label:'结果验收', result:'核对交付', hours:.5}
  ];
  const robotIcon = '<svg aria-hidden="true" viewBox="0 0 32 30"><path d="M16 8V3" stroke="currentColor" stroke-width="2"/><circle cx="16" cy="3" r="2"/><rect x="3" y="8" width="26" height="19" rx="5" fill="#bcd688" stroke="currentColor" stroke-width="2"/><rect x="8" y="13" width="16" height="8" rx="3"/><path d="M11 17h3m4 0h3" stroke="white" stroke-width="2"/></svg>';
  const rows = stages.map(stage => {
    const row = document.createElement('li');
    const badge = document.createElement('span');
    badge.className = 'actor-icon';
    badge.setAttribute('aria-label', stage.actor);
    badge.setAttribute('role','img');
    if (stage.actor === '机器人') badge.innerHTML = robotIcon;
    else badge.textContent = stage.actor;
    const text = document.createElement('span');
    const hours = document.createElement('b');
    row.append(badge, text, hours);
    list.append(row);
    return {row,text,hours};
  });
  const layer = chapter.querySelector('#robot-stops');
  const marks = [...stopLayer.children].map((original, i) => {
    const mark = original.cloneNode(true);
    mark.setAttribute('class','stop');
    const title = mark.querySelector('text');
    const result = title.cloneNode(true);
    result.setAttribute('class','step-output');
    result.setAttribute('y','56');
    mark.append(result);
    layer.append(mark);
    return {mark,title,result};
  });
  // Each segment retains its original geometry and identity throughout the scroll.
  const segments = stops.slice(1).map((end,i) => Array.from({length:25}, (_,j) =>
    road.getPointAtLength(mix(stops[i],end,j/24))));
  // Each trip owns its morph, ready, travel and receipt intervals.
  const trips = [
    {weight:24, title:'第一次接入', change:'确认数据范围和验收样本。'},
    {weight:17, title:'相同领域数据', subtitle:'根据 Profile 定义的能力，换其他采集条件只需调整 Shell 即可。', change:'沿用已有 Profile 和 Mapping。'},
    {weight:13, title:'验收完成，通过 Shell 交付。', change:'采集和映射验证通过，启用日常传输路线。'},
    {weight:16, title:'换一家客户，相同的OA系统', subtitle:'沿用已验证的 Profile 和 Mapping，用新客户自己的权限和样本复核。', change:'用客户二自己的权限和样本复核，接到客户二的出口。'}
  ];
  const holdFraction = .16;
  const robotDwellFactor = 2;
  const itineraries = [[0,1,2,3,4,5], [0,2,4,5], [0,2,5], [0,1,2,3,4,5]];
  const skipsStop = (tripIndex, station) => tripIndex === 3 && (station === 1 || station === 3);
  // Allocate extra scroll distance only to stationary frames, in the original time units.
  const phases = [];
  trips.forEach((trip, index) => {
    const factor = index === 2 ? 1 : robotDwellFactor;
    const morphEnd = index === 0 ? 0 : .20;
    const walkSpan = .86 - morphEnd - .07;
    const route = itineraries[index];
    const legs = route.length - 1;
    const add = (state, duration, start = 0, end = start) => {
      if (duration > 0) phases.push({index, trip, state, duration:trip.weight * duration, start, end});
    };
    add('morph', morphEnd);
    add('ready', .07 * factor);
    for (let i = 0; i < legs; i++) {
      const hold = skipsStop(index, route[i]) ? 0 : holdFraction;
      add('walk', walkSpan / legs * hold * factor, i / legs);
      add('walk', walkSpan / legs * (1 - hold), (i + hold) / legs, (i + 1) / legs);
    }
    add('receipt', .14 * factor, 1);
  });
  const totalWeight = phases.reduce((sum, phase) => sum + phase.duration, 0);
  const originalWeight = trips.reduce((sum, trip) => sum + trip.weight, 0);
  chapter.style.setProperty('--route-scroll-factor', totalWeight / originalWeight);
  function frameAt(progress) {
    let cursor = progress * totalWeight;
    for (const phase of phases) {
      if (cursor < phase.duration || phase === phases.at(-1)) {
        const local = limit(cursor / phase.duration);
        return { index:phase.index, trip:phase.trip, state:phase.state,
          travel:mix(phase.start,phase.end,local), morph:phase.state === 'morph' ? local : 1 };
      }
      cursor -= phase.duration;
    }
  }
  let pending = false;
  function render() {
    pending = false;
    const p = limit(-chapter.getBoundingClientRect().top / Math.max(1, chapter.offsetHeight-screen.offsetHeight));
    const {index, trip, morph, travel, state} = frameAt(p);
    const settled = motion.matches ? Number(morph >= .5) : morph;
    const reuse = index > 0;
    const customer = index === 3;
    const programRun = index === 2;
    const straight = customer ? 1 - settled : index === 0 ? 0 : index === 1 ? settled : 1;
    const dropProfile = straight;
    const dropMapping = straight;
    const short = index < 2 ? 0 : index === 2 ? settled : customer ? 1-settled : 1;
    const weights = [1,1-dropProfile,1,(1-dropMapping)*(1-short),1-short,1];
    const sum = weights.reduce((a,b)=>a+b,0);
    const endX = 645 - 44*dropProfile - 40*dropMapping - 27*short;
    let offset = 0;
    const x = weights.map((weight,i) => {
      if (i > 0) offset += weight;
      return 90 + (endX-90)*offset/(sum-1);
    });
    const points = segments.map((samples,i) => samples.map((sample,j) => ({
      x:mix(sample.x,mix(x[i],x[i+1],j/24),straight), y:mix(sample.y,145,straight)
    })));
    const flat = points.flat();
    roadLine.setAttribute('d',flat.map((point,i)=>`${i?'L':'M'}${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join(' '));
    const nodes = [points[0][0], ...points.map(path=>path[path.length-1])];
    const visible = weights.map((w,i)=>w>.01?i:-1).filter(i=>i>=0);
    const t = travel * (visible.length - 1);
    const from = visible[Math.floor(t)], to = visible[Math.ceil(t)];
    // Pause at each stop before crossing the next segment.
    const passesThrough = i => skipsStop(index, i);
    const leg = passesThrough(from) ? t % 1 : ramp(t % 1,holdFraction,1);
    const at = from;
    const captions = [
      reuse && !customer?'源系统':'需求确认','接口调研',short>.6?'Shell':'采集开发','字段适配','联调验证',reuse && !customer?'目标系统':'结果验收'
    ];
    const results = [customer?'客户二':reuse?'客户一':'A 确认','Profile','Shell','Mapping','样本与回执',customer?'客户二':reuse?'接收结果':'B 验收'];
    marks.forEach(({mark,title,result},i)=>{
      mark.style.opacity = weights[i] * (passesThrough(i) ? .4 : 1);
      mark.classList.toggle('pass-through',passesThrough(i));
      mark.style.visibility = weights[i] < .01 ? 'hidden':'visible';
      mark.setAttribute('transform',`translate(${nodes[i].x} ${nodes[i].y})`);
      mark.classList.toggle('handled',reuse || i<=at);
      mark.classList.toggle('active',i===at && !passesThrough(i));
      title.textContent=captions[i];
      result.textContent=short>.6 && i===2 ? '传输任务' : results[i];
    });
    const reducedStop = passesThrough(from) ? from - 1 : from;
    const position = customer && !motion.matches && from !== to && state === 'walk'
      ? road.getPointAtLength(mix(stops[from], stops[to], leg))
      : motion.matches ? nodes[reducedStop] : !reuse && from!==to
      ? points[from][Math.round(leg*24)]
      : {x:mix(nodes[from].x,nodes[to].x,leg),y:mix(nodes[from].y,nodes[to].y,leg)};

    people.forEach((person,i)=>{
      const pos = nodes[i===0?0:5];
      // Keep both people outside the track, including its curved return leg.
      const sideOffset = i === 0 ? -104 : mix(-104,100,straight);
      person.setAttribute('transform', `translate(${pos.x + sideOffset} ${pos.y - 3})`);
      person.style.visibility = programRun ? 'hidden' : 'visible';
    });
    robot.style.visibility = programRun ? 'hidden' : 'visible';
    packet.style.visibility = programRun && state !== 'morph' ? 'visible' : 'hidden';
    const carrier = programRun ? packet : robot;
    carrier.setAttribute('transform', `translate(${position.x} ${position.y})`);
    heading.textContent = `百川的工作流程 - ${trip.title}`;
    subtitle.textContent = trip.subtitle ?? defaultSubtitle;
    const ledger = list.parentElement;
    ledger.classList.toggle('program-mode', programRun);
    ledger.querySelector('h3').textContent = programRun ? '传输状态' : '本次实施工时';
    const estimate = reuse ? [.5,0,.75,customer || dropMapping===1 ? 0 : .5,customer ? .75 : .5,.5] : stages.map(s=>s.hours);
    let human=0, machine=0;
    rows.forEach(({row,text,hours},i)=>{
      row.hidden=!reuse && i>at;
      row.classList.toggle('latest',i===at && !passesThrough(i));
      const skipped = reuse && estimate[i]===0;
      row.classList.toggle('saved',skipped);
      text.textContent = skipped ? (i===1?'沿用 Profile':'沿用 Mapping') : stages[i].result;
      hours.textContent=`${estimate[i]} h`;
      if (!row.hidden) {
        if(stages[i].actor==='机器人') machine+=estimate[i]; else human+=estimate[i];
      }
    });
    total.textContent=`人工 ${human} h　机器人 ${machine} h`;
    const notes=['A 确认要同步的记录和验收样本。','机器人学习查询方法，保存 Profile。','机器人引用已学到的知识，编排 Shell。','按接收方字段和单位生成 Mapping。','用样本验证转换结果与目标回执。','B 核对首批结果，确认可以交付。'];
    const description = {morph:trip.change, ready:programRun ? 'Shell 已就绪，等待传输。' : '路线已定，机器人在起点就绪。',
      walk:programRun ? 'Shell 正在传输数据。' : reuse ? (passesThrough(at) ? `沿用 ${results[at]}，继续前往下一站。` : `本趟正在运行 · ${captions[at]}`) : notes[at], receipt:'目标端已确认接收，本趟完成。'};
    note.textContent = description[state];
    if (programRun) total.textContent = {morph:'连接中',ready:'Shell 已就绪',walk:'正在传输',receipt:'目标端已接收'}[state];
    chapter.dataset.trip = String(index + 1);
    chapter.dataset.playback = state;
  }
  function schedule(){if(!pending){pending=true;requestAnimationFrame(render);}}
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule);
  motion.addEventListener('change',schedule);
  render();
})();
