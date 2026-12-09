// The unit cost comes directly from the six role-based estimates in chapter one.
const daysPerProject = stageHours.reduce((sum, hours) => sum + hours, 0) / hoursPerDay;
const scaleSection = document.querySelector('#scale');
const scaleScreen = scaleSection.querySelector('.scale-screen');
const laneLayer = document.querySelector('#routes');
const lanePath = document.querySelector('#mini-road');
const projectCount = document.querySelector('#project-count');
const totalDays = document.querySelector('#total-days');
const pauseButton = document.querySelector('#pause-fleet');
document.querySelector('#unit-days').textContent = daysPerProject;

// Copy the original engineer's drawing, independent of the changing chapter-one pose.
const engineer = document.querySelector('#person').cloneNode(true);
engineer.id = 'fleet-engineer';
engineer.removeAttribute('transform');
engineer.querySelector('[id]').removeAttribute('id');
engineer.setAttribute('stroke','#d5e5d7');
engineer.setAttribute('stroke-width','2.2');
engineer.setAttribute('stroke-linejoin','round');
engineer.setAttribute('stroke-linecap','round');
lanePath.parentNode.append(engineer);

const fleetStages = [1, 2, 4, 8, 16, 32, 64];
const fleet = document.querySelector('#fleet');
const cellWidth = 144;
const cellHeight = 106;
const positions = [[0, 0]];
let columns = 1;
let rows = 1;
// Duplicate the existing block, alternately to the right and below it.
for (let step = 1; step < fleetStages.length; step++) {
  const across = step % 2 === 1;
  const additions = positions.map(([x, y]) => [x + (across ? columns : 0), y + (across ? 0 : rows)]);
  positions.push(...additions);
  if (across) columns *= 2;
  else rows *= 2;
}
const projects = positions.map(([column, row]) => {
  const x = column * cellWidth + 5;
  const y = row * cellHeight + 5;
  laneLayer.insertAdjacentHTML('beforeend', `<g transform="translate(${x} ${y})" display="none"><use href="#mini-road" fill="none" stroke="#b8cabd" stroke-width="3" stroke-linecap="round"/><g><use href="#fleet-engineer" transform="scale(.36)"/></g></g>`);
  const lane = laneLayer.lastElementChild;
  return {lane, actor:lane.lastElementChild};
});

const sampleCount = 240;
const pathLength = lanePath.getTotalLength();
const points = Array.from({length:sampleCount}, (_, i) => lanePath.getPointAtLength(pathLength * i / (sampleCount - 1)));
let shown = 0;
let visible = false;
let paused = reducedMotion.matches;
let elapsed = 0;
let lastTime = null;
let animation = 0;

function placeEngineers() {
  for (let i = 0; i < shown; i++) {
    const phase = (elapsed / 6400 + i * .381966 + .17) % 1;
    const at = Math.floor(phase * (sampleCount - 1));
    const here = points[at];
    const facing = points[at + 1].x < here.x ? -1 : 1;
    projects[i].actor.setAttribute('transform', `translate(${here.x} ${here.y}) scale(${facing} 1)`);
  }
}
function advanceFleet(time) {
  if (lastTime !== null) elapsed += Math.min(80, time - lastTime);
  lastTime = time;
  placeEngineers();
  animation = requestAnimationFrame(advanceFleet);
}
function syncMotion() {
  cancelAnimationFrame(animation);
  lastTime = null;
  pauseButton.textContent = paused ? '继续人物动画' : '暂停人物动画';
  pauseButton.setAttribute('aria-pressed', String(paused));
  if (visible && !paused && !document.hidden) animation = requestAnimationFrame(advanceFleet);
}
function updateFleet() {
  const scrollRange = Math.max(1, scaleSection.offsetHeight - scaleScreen.offsetHeight);
  const fraction = Math.max(0, Math.min(1, -scaleSection.getBoundingClientRect().top / scrollRange));
  const step = Math.min(fleetStages.length - 1, Math.floor(fraction * fleetStages.length));
  const count = fleetStages[step];
  if (count === shown) return;
  for (let i = Math.min(shown,count); i < Math.max(shown,count); i++) {
    projects[i].lane.setAttribute('display', i < count ? 'inline' : 'none');
  }
  const width = 2 ** Math.ceil(step / 2) * cellWidth;
  const height = 2 ** Math.floor(step / 2) * cellHeight;
  const viewport = fleet.viewBox.baseVal;
  const zoom = Math.min(viewport.width / width, viewport.height / height);
  const left = (viewport.width - width * zoom) / 2;
  const top = (viewport.height - height * zoom) / 2;
  laneLayer.style.transform = `translate(${left}px, ${top}px) scale(${zoom})`;
  shown = count;
  projectCount.textContent = count;
  totalDays.textContent = count * daysPerProject;
  document.querySelector('#scale-hint').textContent = count === projects.length ? '↓　继续滚动，看百川怎样学习系统' : '↓　继续滚动，增加项目';
  placeEngineers();
}
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  updateFleet();
  syncMotion();
}).observe(scaleSection);
addEventListener('scroll', updateFleet, {passive:true});
addEventListener('resize', updateFleet);
document.addEventListener('visibilitychange', syncMotion);
reducedMotion.addEventListener('change', () => { paused = reducedMotion.matches; syncMotion(); });
pauseButton.addEventListener('click', () => { paused = !paused; syncMotion(); });
updateFleet();
