// Illustrative active effort in hours. Waiting for access, release windows, and ongoing support are outside this scenario.
const stations = [
  { name: '需求确认', icon: 'brief', title: '一个字段，要找三方确认',
    work: '核对样本，确认交付字段',
    problem: '业务方选出一条样本，实施整理字段表，开发核对两端含义。三方确认记录怎样匹配。',
    hours: { '实施': 8, '业务方': 4, '开发': 4 } },
  { name: '接口调研与方案设计', icon: 'ports', title: '文档到了，还得等人开权限',
    work: '开通测试权限、试调接口',
    problem: '厂商查明细接口、开测试权限，开发试调，实施核对回包。账号审批占用的日历时间另计。',
    hours: { '厂商顾问': 8, '开发': 4, '实施': 4 } },
  { name: '采集开发', icon: 'code', title: '一条采集链，要写也要测',
    work: '开发并测试分页和明细采集',
    problem: '开发用三天写分页、取明细和关联记录。测试再用一天核对跨页遗漏、重复记录和明细合计。',
    hours: { '开发': 24, '测试': 8 } },
  { name: '字段映射与目标适配', icon: 'plug', title: '接收格式不同，还要写适配',
    work: '匹配字段并转换类型',
    problem: '目标顾问确认字段类型、编码表和鉴权方式，开发把转换写进报文，再用样本试送。',
    hours: { '开发': 12, '目标顾问': 4 } },
  { name: '联调验收', icon: 'verify', title: '一次拒收，四个角色重新到场',
    work: '核对回执、修正映射并复验',
    problem: '目标端拒收未识别的状态码。业务方核对取值，实施协调两端，开发修正映射，测试再跑一轮。',
    hours: { '开发': 8, '测试': 8, '业务方': 4, '实施': 4 } },
  { name: '上线与首批对账', icon: 'rack', title: '代码交付了，还要守第一次运行',
    work: '内网部署并核对首批回执',
    problem: '运维在内网部署并配置定时作业。首批发送出现超时，开发查日志，实施按记录编号核对回执。',
    hours: { '运维': 8, '开发': 4, '实施': 4 } }
];
const hoursPerDay = 8;
const stageHours = stations.map(({hours}) => Object.values(hours).reduce((total, hours) => total + hours, 0));
const ledger = document.querySelector('#work-list');
const ledgerRows = stations.map((station, index) => {
  const row = document.createElement('li');
  const label = document.createElement('span');
  label.textContent = `${station.name} · ${station.work}`;
  const days = document.createElement('b');
  days.textContent = `${stageHours[index] / hoursPerDay} 人日`;
  row.append(label, days);
  ledger.append(row);
  return row;
});
const summary = document.querySelector('#work-sum');
const totalHours = stageHours.reduce((sum, hours) => sum + hours, 0);
summary.textContent = `合计 ${totalHours / hoursPerDay} 人日（${totalHours} 小时）`;
const road = document.querySelector('#road');
const length = road.getTotalLength();
// Stations sit at fixed points on the two straight sections; the turn is part of the trip.
const stops = [0, 237.5, 475, length - 475, length - 237.5, length];
const stopLayer = document.querySelector('#stops');
const progress = document.querySelector('#travelled');
progress.setAttribute('d', road.getAttribute('d'));
progress.style.strokeDasharray = `${length} ${length}`;
const dots = document.querySelector('.dots');
for (const [index, {name, icon}] of stations.entries()) {
  const {x,y} = road.getPointAtLength(stops[index]);
  stopLayer.insertAdjacentHTML('beforeend', `<g class="stop" transform="translate(${x} ${y})"><use href="#${icon}" class="sign" transform="translate(45 -64)"/><circle class="dot" r="7"/><text x="0" y="31" text-anchor="middle">${name}</text></g>`);
  dots.append(document.createElement('b'));
}
const walker = document.querySelector('#walker');
const body = document.querySelector('#person');
const legs = document.querySelector('#legs');
const replay = document.querySelector('#replay');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let previous = -1;
let queued = false;
function paint() {
  queued = false;
  const scrollRange = document.querySelector('#journey').offsetHeight - document.querySelector('.viewport').offsetHeight;
  const fraction = Math.max(0, Math.min(1, scrollY / Math.max(1, scrollRange)));
  // Each stop gets the same reading time, independent of the length of the road segment.
  const timeline = fraction * (stations.length - 1 + .22);
  const index = Math.min(stations.length - 1, Math.floor(timeline));
  const walk = reducedMotion.matches ? 0 : Math.min(1, Math.max(0, (timeline - index - .22) / .78));
  const next = Math.min(index + 1, stops.length - 1);
  const distance = stops[index] + (stops[next] - stops[index]) * walk;
  const point = road.getPointAtLength(distance);
  const ahead = road.getPointAtLength(Math.min(length, distance + 1));
  const facing = ahead.x < point.x || distance >= length ? -1 : 1;
  const stride = walk > 0 && walk < 1 ? Math.sin(distance / 7) : 0;
  walker.setAttribute('transform', `translate(${point.x} ${point.y})`);
  body.setAttribute('transform', `scale(${facing} 1) translate(0 ${-Math.abs(stride) * 1.8})`);
  legs.setAttribute('d', `M-7 -18l${-4 - 5*stride} 16h-5 M3 -18l${5 + 5*stride} 16h6`);
  progress.style.strokeDashoffset = String(length - distance);
  if (index === previous) return;
  previous = index;
  ledgerRows.forEach((row, n) => {
    row.hidden = n > index;
    if (n === index) row.setAttribute('aria-current', 'step');
    else row.removeAttribute('aria-current');
  });
  summary.hidden = index !== stations.length - 1;
  const station = stations[index];
  document.querySelector('#name').textContent = station.title;
  document.querySelector('#caption').textContent = station.problem;
  document.querySelector('#roles').textContent = Object.entries(station.hours)
    .map(([role, hours]) => `${role} ${hours}h`).join('　');
  [...stopLayer.children].forEach((node, n) => node.setAttribute('class', `stop${n < index ? ' visited' : ''}${n === index ? ' active' : ''}`));
  [...dots.children].forEach((dot, n) => dot.classList.toggle('on', n <= index));
  document.querySelector('#hint').textContent = index === 5 ? '↓　再向下看，下一家客户也要接入' : index === 0 ? '↓　向下滚动，跟小林出发' : '↓　继续向下滚动';
  replay.hidden = index !== 5;
}
function schedule() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(paint);
}
addEventListener('scroll', schedule, {passive:true});
addEventListener('resize', schedule);
reducedMotion.addEventListener('change', schedule);
replay.addEventListener('click', () => { window.scrollTo(0,0); document.querySelector('h1').focus({preventScroll:true}); });
paint();

const sourcesDialog = document.querySelector('#sources');
document.querySelector('#show-sources').addEventListener('click', () => sourcesDialog.showModal());
