(() => {
  const section = document.querySelector('#profile');
  const atlas = section.querySelector('#profile-atlas');
  const screen = section.querySelector('.profile-sticky');
  const note = section.querySelector('#learning-note');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = n => Math.max(0, Math.min(1, n));
  const smooth = n => n * n * (3 - 2 * n);

  const table = (headers, rows) => `<table><thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(([target, ...cells]) => `<tr data-target="${target}">${cells.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const observationEnd = .53;
  const devices = table(['设备编号', '名称', '状态'], [['first','E-017','循环水泵','在用'], ['second','E-024','排风机','在用']]);
  const sources = [
    {
      name:'Browser API',  tool:'BrowserUse', address:'OA 工作台 / 资产管理', time:8,
      html:`<div class="oa-main"><aside><b>OA 工作台</b><span>工作概览</span><span data-target="assets">设备台账</span></aside><div class="oa-list"><b>资产管理</b>${devices}<div class="detail"><small>设备详情</small><strong data-field="name"></strong><span data-field="id"></span></div></div></div>
        <div class="devtools"><div class="dev-tabs">Elements　 Console　 <b>Network</b></div><div class="net-body"><div><small>请求</small><code data-target="request"></code></div><div><small>Response</small><code data-target="response"></code></div></div></div>`,
      beats:[
        [0,'BrowserUse 打开获授权的 OA 工作台。','assets'], [.13,'机器人点开设备台账。','assets'], [.26,'点开 E-017，页面显示“循环水泵”。','first'], [.40,'打开 Network，查看刚才加载详情时发出的请求。','request'], [.54,'选中请求，对照页面名称和响应里的 label。','response'], [.69,'点开 E-024，观察另一条详情请求。','second'], [.79,'点开 E-024 对应的请求。','request'], [.82,'两份响应都用 id 标识设备，用 label 表示名称。','response'], [.94,'将按编号查详情的方法和字段含义存入 Profile。','response']
      ], clicks:[.13,.26,.49,.69,.79], result:'按设备编号查详情，响应里的 label 对应页面名称。'
    },
    {
      name:'OpenAPI', tool:'BrowserUse',address:'开发者中心 / API 参考',time:5,
      html:`<div class="docs"><aside><b>API 参考</b><span>设备列表</span><span>请求参数</span><span>响应字段</span></aside><div class="doc-clip"><div class="doc-pages"><section><small>设备管理</small><h4>查询设备列表</h4><code>GET　/devices</code><p>返回当前账户可见的设备。</p></section><section><h4>请求参数</h4>${table(['参数','含义'],[['since','updated_since','更新时间起点'],['page','page','页码']])}</section><section><h4>响应字段</h4>${table(['字段','含义'],[['key','device_id','设备编号'],['name','name','设备名称']])}<code>{ device_id: "E-017" }</code></section></div></div></div>`,
      beats:[[0,'BrowserUse 在浏览器中阅读设备列表的接口说明。'],[.29,'向下阅读参数表，学习更新时间条件和翻页参数。'],[.64,'继续阅读响应字段，找到文档对 device_id 的定义。'],[.94,'将文档中的参数与字段说明整理进 Profile。']],result:'用 updated_since 指定起点，用 page 翻页。'
    },
    {
      name:'DB 视图', tool:'ComputerUse',address:'数据浏览器 / 只读连接',time:5,
      html:`<div class="db"><aside><b>对象浏览器</b><span>▾ 视图</span><span data-target="view">▤ v_equipment</span></aside><div class="query"><small>查询编辑器</small><code>SELECT asset_id, asset_name<br>FROM v_equipment</code><span data-target="run" class="run-query">▷ 执行查询</span><div class="db-result"><small>结果　2 行</small>${table(['asset_id','asset_name'],[['key','E-017','循环水泵'],['other','E-024','排风机']])}</div></div></div>`,
      beats:[[0,'ComputerUse 操作查询工具，展开授权的视图列表。','view'],[.22,'选择设备视图，查看列定义。','view'],[.47,'运行只读查询，显示两条样本。','run'],[.68,'在结果表里核对设备编号与名称。','key'],[.94,'保存视图名、列含义和查询方法。','key']], clicks:[.22,.47,.68],result:'读取 v_equipment，用 asset_id 识别设备。'
    },
    {
      name:'文件数据', tool:'ComputerUse',address:'文件管理器 / 设备导出',time:5,
      html:`<div class="files"><aside><b>目录</b><span>▾ 设备导出</span><span data-target="day1">▸ 06-12</span><span data-target="day2">▸ 06-13</span></aside><div class="file-area"><div class="file-path">设备导出 / <b data-field="day"></b></div><div class="file-item" data-target="file"><span class="sheet-icon">▦</span>设备.csv</div><div class="csv"><small>文件预览</small>${table(['设备编号','设备名称'],[['record','E-017','<span data-field="value"></span>']])}</div></div></div>`,
      beats:[[0,'ComputerUse 打开文件管理器，定位按日期分开的导出目录。','day1'],[.18,'打开第一天的设备文件。','file'],[.38,'读取表头和 E-017 对应的名称。','record'],[.57,'切换到第二天的目录，查看同名文件。','day2'],[.68,'打开第二天的设备文件。','file'],[.73,'对照两份 CSV，名称变了，编号仍是 E-017。','record'],[.94,'将目录规则、列定义和比对方法保存为 Profile。','record']],clicks:[.1,.18,.57,.68],result:'按日期定位设备.csv，跨文件用设备编号匹配。'
    }
  ];

  const findings = [
    [['来源','OA 设备详情请求'],['标识','id 对应页面设备编号'],['查法','按编号查询，读取 label 作为名称']],
    [['来源','GET /devices 接口说明'],['标识','文档以 device_id 标识设备'],['查法','用 updated_since 筛选、用 page 翻页']],
    [['来源','只读视图 v_equipment'],['标识','asset_id 是设备编号'],['查法','读取 asset_name 核对名称']],
    [['来源','按日期存放的设备.csv'],['标识','以设备编号匹配两天的记录'],['查法','按导出日期选文件，读取名称列']]
  ];
  const cards = sources.map((source,index) => {
    const card = document.createElement('article');
    card.className = 'learning-card';
    card.innerHTML = `<header class="card-head"><h3>${source.name}</h3><b class="tech-label">${source.tool}</b></header><div class="lab"><div class="mock-window"><div class="chrome-bar"><i aria-hidden="true">● ● ●</i><span>${source.address}</span></div><div class="mock-body">${source.html}</div></div><div class="study-agent"><span class="agent-voice"></span><svg class="lab-bot" aria-hidden="true" viewBox="-30 -82 60 88"></svg></div><section class="knowledge-page" aria-label="生成的领域数据知识文档"><small>Profile</small><h4>设备领域数据知识</h4><dl></dl><strong class="document-seal">已生成 ✓</strong></section></div>`;
    const sheet = card.querySelector('.knowledge-page');
    const lines = findings[index].map(([term, fact]) => {
      const line = document.createElement('div');
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dt.textContent = term;
      dd.textContent = fact;
      line.append(dt,dd);
      sheet.querySelector('dl').append(line);
      return line;
    });
    const bot = document.querySelector('#courier').cloneNode(true);
    ['id','transform','style'].forEach(attr => bot.removeAttribute(attr));
    card.querySelector('.lab-bot').append(bot);
    const win = card.querySelector('.mock-window');
    let cursor;
    if (source.clicks) {
      cursor = document.createElement('div');
      cursor.className = 'lab-pointer';
      cursor.setAttribute('aria-hidden','true');
      cursor.innerHTML = '<svg viewBox="0 0 24 30"><path d="M2 2v23l6-5 5 9 5-3-5-9 9-1z" fill="#fff8d9" stroke="#193e32" stroke-width="2"/></svg>';
      win.append(cursor);
    }
    const actions = [
      {assets:.13,first:.26,second:.69,request:() => card.classList.contains('second-sample') ? .82 : .54,response:() => card.classList.contains('second-sample') ? .82 : .54},
      {}, {view:.22,run:.47,key:.68},
      {day1:.10,day2:.57,file:() => card.classList.contains('second-sample') ? .73 : .38,record:() => card.classList.contains('second-sample') ? .73 : .38}
    ][index];
    for (const [key,destination] of Object.entries(actions)) {
      const target = win.querySelector(`[data-target="${key}"]`);
      const activate = () => {
        const work = typeof destination === 'function' ? destination() : destination;
        const prior = sources.slice(0,index).reduce((sum,item)=>sum+item.time,0);
        const clock = prior + (work + .003) * observationEnd * source.time;
        window.scrollTo(0, window.scrollY + section.getBoundingClientRect().top + clock / (total+1.4) * (section.offsetHeight-screen.offsetHeight));
      };
      target.setAttribute('role','button');
      target.tabIndex = 0;
      target.addEventListener('click',activate);
      target.addEventListener('keydown',event => {
        if(event.key === 'Enter' || event.key === ' ') {event.preventDefault();activate();}
      });
    }
    atlas.append(card);
    return {card, win, cursor, lines, sheet, voice:card.querySelector('.agent-voice'), bot:card.querySelector('.lab-bot'), targets:[...win.querySelectorAll('[data-target]')]};
  });

  function setField(card, key, value) {
    const field = card.querySelector(`[data-field="${key}"]`);
    if (field.textContent !== value) field.textContent = value;
  }
  function drawWork({card,win,cursor,targets,bot}, source, index, work) {
    const beatIndex = source.beats.findLastIndex(([at]) => work >= at);
    const beat = source.beats[beatIndex];
    if (index === 0) {
      const second = work >= .69, id = second ? 'E-024' : 'E-017', name = second ? '排风机' : '循环水泵';
      card.classList.toggle('second-sample',second);
      card.classList.toggle('opened',work >= .26);
      card.classList.toggle('network-open',work >= .40);
      card.classList.toggle('has-response',work >= .49);
      setField(card,'id',id); setField(card,'name',name);
      win.querySelector('[data-target="request"]').textContent = `GET  /equipment/${id}`;
      win.querySelector('[data-target="response"]').textContent = `id: ${id}\nlabel: ${name}`;
    } else if (index === 1) {
      const clip = win.querySelector('.doc-clip'), pages = clip.firstElementChild;
      const distance = Math.max(0,pages.offsetHeight - clip.clientHeight);
      const amount = reduced.matches ? Math.min(1,beatIndex/2) : smooth(clamp((work-.08)/.80));
      pages.style.transform = `translateY(${-amount * distance}px)`;
      win.querySelectorAll('aside span').forEach((el,i)=>el.classList.toggle('chosen',i===Math.min(2,beatIndex)));
    } else if (index === 2) {
      card.classList.toggle('view-selected',work >= .22);
      card.classList.toggle('show-results',work >= .47);
    } else {
      const second = work >= .57;
      card.classList.toggle('second-sample',second);
      setField(card,'day',second?'06-13':'06-12'); setField(card,'value',second?'循环水泵':'水泵');
      card.classList.toggle('show-csv',work >= .18 && (!second || work >= .68));
    }
    if (cursor) {
      targets.forEach(el=>el.classList.toggle('chosen',el.dataset.target === beat[2]));
      const bounds = win.getBoundingClientRect();
      const anchor = key => {
        const el = win.querySelector(`[data-target="${key}"]`), box = el.getBoundingClientRect();
        return [(box.x+box.width*.65-bounds.x)/bounds.width*100,(box.y+box.height*.6-bounds.y)/bounds.height*100];
      };
      const nextBeat = source.beats[beatIndex + 1];
      let prev = anchor(beat[2]), dest = prev, t = 1;
      if (nextBeat && work >= nextBeat[0] - .07) {
        dest = anchor(nextBeat[2]);
        t = reduced.matches ? 0 : smooth(clamp((work - nextBeat[0] + .07) / .07));
      }
      cursor.style.left = `${prev[0] + (dest[0]-prev[0])*t}%`;
      cursor.style.top = `${prev[1] + (dest[1]-prev[1])*t}%`;
      cursor.classList.toggle('press',source.clicks.some(at=>work>=at && work<at+.047));
    }
    const pose = reduced.matches ? 0 : Math.sin(work*Math.PI*6);
    bot.style.transform = `translateY(${-5*pose}px) rotate(${pose*6}deg)`;
    return beat[1];
  }
  const total = sources.reduce((sum,source)=>sum+source.time,0);
  let scheduled = false;
  function render() {
    scheduled = false;
    const progress = clamp(-section.getBoundingClientRect().top / Math.max(1,section.offsetHeight-screen.offsetHeight));
    const clock = progress * (total+1.4);
    let start=0, caption='';
    sources.forEach((source,index)=>{
      const item=cards[index], card=item.card, local=(clock-start)/source.time;
      start += source.time;
      card.hidden=local<0;
      if(card.hidden) return;
      const slide=clamp((local-.86)/.12), dock=reduced.matches?Number(slide>=.5):smooth(slide);
      const w=atlas.clientWidth, h=atlas.clientHeight;
      const scale=1+(Math.min(w*.48/card.offsetWidth,h*.47/card.offsetHeight)-1)*dock;
      card.style.transform=`translate(${(index%2?1:-1)*w*.255*dock}px,${(index<2?-1:1)*h*.25*dock}px) scale(${scale})`;
      card.style.setProperty('--badge-zoom', String(1 / scale));
      card.style.zIndex=local<1?'2':'1';
      const work = clamp(local / observationEnd);
      const reveal = clamp((local - observationEnd) / .09);
      const write = clamp((local - .62) / .16);
      const layout = reduced.matches ? Number(reveal >= .5) : smooth(reveal);
      card.style.setProperty('--document',layout);
      item.sheet.style.visibility = layout === 0 ? 'hidden' : 'visible';
      const lineCount = Math.min(item.lines.length,Math.floor(write * (item.lines.length + .5)));
      item.lines.forEach((line, i) => { line.style.visibility = i < lineCount ? 'visible' : 'hidden'; });
      card.classList.toggle('profile-ready', write === 1);
      const voice = work < .4 ? '观察来源' : work < .8 ? '核对样本' : reveal === 0 ? '记住查法' : write < 1 ? '写入 Profile' : '文档已生成';
      if (item.voice.textContent !== voice) item.voice.textContent = voice;
      // The same workspace is drawn both full-size and docked, including on direct jumps.
      const frameKey = `${work}/${w}/${h}/${reduced.matches}`;
      if (item.frameKey !== frameKey) {
        item.caption = drawWork(item,source,index,work);
        item.frameKey = frameKey;
      }
      if (local <= 1) {
        caption = local < observationEnd ? item.caption : write < 1
          ? `机器人正在整理${source.name}的学习结果，将来源、标识和查法写入领域数据知识文档。`
          : `Profile 已生成。${source.result}`;
      }
    });
    if(clock>=total) caption='BrowserUse 从网页和接口文档学习，ComputerUse 操作查询工具和文件。四份 Profile 保存各自的查法。';
    if(note.textContent!==caption) note.textContent=caption;
  }
  function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(render);}}
  addEventListener('scroll',schedule,{passive:true}); addEventListener('resize',schedule);
  reduced.addEventListener('change',schedule);
  render();
})();
