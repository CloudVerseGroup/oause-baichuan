(() => {
  const clamp = n => Math.max(0, Math.min(1,n));
  const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const svgNode = tag => document.createElementNS('http://www.w3.org/2000/svg',tag);
  const estuary = document.querySelector('#rivers');
  const riverScreen = estuary.querySelector('.estuary-screen');
  const riverNote = document.querySelector('#river-note');
  const riverNotes = ['客户资料更新，经百川送到服务平台。','库存系统的可用数量，流向运营看板。','审批系统的办结记录，送到档案系统。','三条数据流已交付，各个系统都能使用所需的数据。'];
  const waterways = [...estuary.querySelectorAll('.waterway')].map(group => {
    const path = group.querySelector('path');
    const marker = document.createElementNS('http://www.w3.org/2000/svg','circle');
    marker.setAttribute('r','6');
    group.append(marker);
    const length = path.getTotalLength();
    path.style.strokeDasharray = length;
    return {group, path, marker, length};
  });
  function renderEstuary() {
    const bounds = estuary.getBoundingClientRect();
    const fraction = clamp(-bounds.top / Math.max(1,bounds.height - riverScreen.offsetHeight));
    const phase = fraction * 3.15;
    waterways.forEach(({group,path,marker,length}, index) => {
      const position = clamp(phase - index);
      const shown = lessMotion.matches ? Number(position >= .5) : position;
      group.style.opacity = phase >= index ? 1 : .36;
      path.style.strokeDashoffset = length * (1 - shown);
      const point = path.getPointAtLength(shown * length);
      marker.setAttribute('cx',point.x);
      marker.setAttribute('cy',point.y);
      marker.style.visibility = phase >= index ? 'visible' : 'hidden';
    });
    const note = riverNotes[Math.min(3,Math.floor(phase))];
    if (riverNote.textContent !== note) riverNote.textContent = note;
  }

  addEventListener('scroll', renderEstuary, {passive:true});
  addEventListener('resize',renderEstuary);
  lessMotion.addEventListener('change',renderEstuary);
  renderEstuary();
})();
