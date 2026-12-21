(() => {
  'use strict';

  // Only use photographs of the named mission. Dates in captions refer to the
  // photograph itself, while the large date marks the timeline event.
  const photographs = {
    a8: ['Moon/earthrise', '地出', 'NASA / Bill Anders', '50% 45%'],
    a11: ['Moon/lm', '7 月 21 日，鹰号上升级归来', 'NASA / Michael Collins', '51% 68%'],
    a15: ['Moon/rover', '7 月 31 日，欧文与月球车', 'NASA / David R. Scott', '50% 56%'],
    a17: ['Moon/apollo17', '12 月 13 日，施密特与巨石', 'NASA / Eugene Cernan', '55% 49%'],
    viking: ['Journey/viking', '着陆次日拍摄的首幅彩照', 'NASA / JPL', '45% 41%'],
    pathfinder: ['Journey/pathfinder', '平台上的旅居者号', 'NASA / JPL', '50% 54%'],
    curiosity: ['Journey/curiosity', '2016 年 9 月，默里孤山自拍', 'NASA / JPL-Caltech / MSSS', '47% 57%'],
    perseverance: ['photos/selfie', '4 月 6 日，毅力号与机智号', 'NASA / JPL-Caltech / MSSS', '96% 53%'],
    ingenuity: ['photos/flight', '首飞影像静帧', 'NASA / JPL-Caltech / ASU / MSSS', '34% 50%']
  };
  const path = {
    orbit: 'M19 9a7.5 7.5 0 1 0-3 9.5M5 10c-4 3-5 6-3 7s7-.4 12-3 9-6 8-8c-.5-1-2-1-4-.5M18 18h4m-2-2v4',
    moon: 'M20 15A9 9 0 0 1 9 4a8.5 8.5 0 1 0 11 11Z',
    mars: 'M21 12A9 9 0 1 1 3 12a9 9 0 0 1 18 0M4 9c5 2 8-2 14-3M4 16c8 2 10-5 17-4',
    close: 'M6 6l12 12M6 18 18 6',
    prev: 'M20 12H4m7-7-7 7 7 7',
    next: 'M4 12h16m-7-7 7 7-7 7',
    link: 'M6 18 18 6H8m10 0v10',
    land: 'M12 22c-1-2-8-9-8-13a8 8 0 0 1 16 0c0 4-7 11-8 13ZM15 9a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
    expand: 'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6'
  };
  const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path[name] + '"/></svg>';
  const two = n => String(n).padStart(2, '0');
  const dialog = document.createElement('dialog');
  dialog.id = 'chronicle';
  dialog.setAttribute('aria-labelledby', 'chronicle-heading');
  dialog.innerHTML = `
    <div class="chr-top">
      <h2 id="chronicle-heading">${icon('orbit')}探测年表</h2>
      <div class="chr-switch" role="group" aria-label="选择天体">
        <button data-planet="moon">${icon('moon')}月球</button>
        <button data-planet="mars">${icon('mars')}火星</button>
      </div>
      <button class="chr-close" aria-label="关闭年表" autofocus>${icon('close')}</button>
    </div>
    <div class="chr-status" role="status"><span></span><button hidden>重新加载</button></div>
    <div class="chr-grid" hidden>
      <div class="chr-index">
        <div class="chr-period"></div>
        <div class="chr-list" role="group" aria-label="任务目录"></div>
      </div>
      <div class="chr-detail">
        <article class="chr-story" tabindex="0" aria-labelledby="chr-title">
          <div class="chr-image">
            <div class="chr-art" aria-hidden="true"></div>
            <div class="chr-caption">
              <time></time><h3 id="chr-title" aria-live="polite"></h3>
              <div class="chr-fact"></div>
            </div>
            <button class="chr-expand" aria-label="查看完整照片" hidden>${icon('expand')}</button>
          </div>
          <div class="chr-copy">
            <div class="chr-credit"></div>
            <p></p>
            <div class="chr-record" hidden>
              <div><span>登月地点</span><b></b></div>
              <div><span>月面停留</span><b></b></div>
              <div><span>带回样品</span><b></b></div>
            </div>
            <div class="chr-actions">
              <button class="chr-landing" hidden>${icon('land')}查看着陆点</button>
              <a target="_blank" rel="noopener noreferrer">原始资料${icon('link')}</a>
            </div>
          </div>
        </article>
        <div class="chr-turn">
          <button class="chr-prev">${icon('prev')}上一条</button>
          <div class="chr-progress"><span></span><i></i><span></span></div>
          <button class="chr-next">下一条${icon('next')}</button>
        </div>
      </div>
    </div>
    <div class="chr-zoom" hidden>
      <button aria-label="返回年表">${icon('close')}</button>
      <img alt=""><div></div>
    </div>`;
  const el = selector => dialog.querySelector(selector);
  const list = el('.chr-list');
  const story = el('.chr-story');
  const art = el('.chr-art');
  const grid = el('.chr-grid');
  const status = el('.chr-status');
  const zoom = el('.chr-zoom');
  const retry = el('.chr-status button');
  const remembered = { moon: 'a11', mars: 'perseverance' };
  let planet = 'moon', history = null, rows = [], index = 0, request = null;

  // No mission photograph is substituted for a different spacecraft.
  // This decorative plate uses no geographic or trajectory data.
  function illustrate() {
    delete art.parentElement.dataset.photo;
    const moon = planet === 'moon';
    const colors = moon ? ['#f8e9c6', '#93acb5', '#334753', '#0e1720'] :
      ['#ffd69c', '#d1693b', '#713326', '#231519'];
    let seed = 1637;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const stars = Array.from({length: 96}, () =>
      '<circle cx="' + ~~(random()*550) + '" cy="' + ~~(random()*320) +
      '" r="' + (random() + 0.2).toFixed(1) + '"/>').join('');
    const craters = Array.from({length: 50}, () => {
      const x = ~~(random()*320), y = ~~(random()*320), r = 2 + ~~(random()**4*27);
      return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"/>';
    }).join('');
    art.innerHTML = `<svg viewBox="0 0 550 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="chr-globe" cx=".18" cy=".12" r=".85">
          <stop stop-color="${colors[0]}"/><stop offset=".36" stop-color="${colors[1]}"/>
          <stop offset=".76" stop-color="${colors[2]}"/><stop offset="1" stop-color="${colors[3]}"/>
        </radialGradient>
        <clipPath id="chr-disc"><circle cx="160" cy="160" r="155"/></clipPath>
      </defs>
      <g fill="currentColor" opacity=".55">${stars}</g>
      <g transform="translate(165 42)">
        <circle cx="160" cy="160" r="155" fill="url(#chr-globe)" stroke="currentColor" stroke-opacity=".5"/>
        <g clip-path="url(#chr-disc)" opacity="${moon ? '.19' : '.11'}" fill="#151922" stroke="white" stroke-width="1">
          ${craters}
        </g>
        <g stroke="currentColor" stroke-width=".7" opacity=".35" fill="none">
          <circle cx="160" cy="160" r="181" stroke-dasharray="1 5"/>
          <circle cx="160" cy="160" r="220"/>
        </g>
      </g>
      <g transform="rotate(-23 320 180)" stroke="currentColor">
        <path d="M58 180a262 61 0 0 0 524 0" fill="none"/>
        <circle cx="131" cy="222" r="10" fill="none"/><circle cx="131" cy="222" r="4" fill="currentColor"/>
      </g>
    </svg>`;
  }

  function setPicture(item) {
    const photo = photographs[item.id];
    el('.chr-expand').hidden = true;
    el('.chr-credit').hidden = !photo;
    if (!photo) return illustrate();
    art.parentElement.dataset.photo = item.id;
    const img = new Image();
    img.alt = photo[1];
    img.style.objectPosition = photo[3];
    img.onload = () => { if (img.parentNode === art) el('.chr-expand').hidden = false; };
    img.onerror = () => {
      if (img.parentNode !== art) return;
      el('.chr-credit').hidden = true;
      illustrate();
    };
    art.replaceChildren(img);
    el('.chr-credit').textContent = photo[1] + '  ·  ' + photo[2];
    img.src = 'StreamingAssets/' + photo[0] + '.jpg';
  }

  function choose(next, focus = false) {
    if (!rows[next]) return;
    index = next;
    const item = rows[index];
    remembered[planet] = item.id;
    const current = list.children[index];
    const previous = list.querySelector('[aria-current]');
    if (previous) {
      previous.removeAttribute('aria-current');
      previous.tabIndex = -1;
    }
    current.setAttribute('aria-current', 'step');
    current.tabIndex = 0;
    current.scrollIntoView({block: 'nearest', inline: 'nearest'});
    if (focus) current.focus({preventScroll: true});
    setPicture(item);
    el('time').dateTime = item.date.replaceAll('.', '-');
    el('time').textContent = item.date;
    el('#chr-title').textContent = item.title;
    el('.chr-fact').textContent = item.fact;
    el('.chr-copy p').textContent = item.intro;
    el('.chr-actions a').href = item.source;
    el('.chr-record').hidden = el('.chr-landing').hidden = !item.landing;
    if (item.landing) {
      const {site, hours, kg} = item.landing;
      const fields = [site, hours.toFixed(2) + ' 小时', kg + ' 千克'];
      dialog.querySelectorAll('.chr-record b').forEach((b, i) => b.textContent = fields[i]);
    }
    el('.chr-prev').disabled = index === 0;
    el('.chr-next').disabled = index === rows.length - 1;
    el('.chr-progress span').textContent = two(index + 1);
    el('.chr-progress span:last-child').textContent = two(rows.length);
    el('.chr-progress i').style.setProperty('--done', ((index + 1) / rows.length * 100) + '%');
    story.scrollTop = 0;
  }

  function setPlanet(key, id) {
    planet = key;
    dialog.dataset.planet = key;
    dialog.querySelectorAll('button[data-planet]').forEach(b =>
      b.setAttribute('aria-pressed', String(b.dataset.planet === key)));
    if (!history) return;
    rows = history[key];
    status.hidden = true;
    grid.hidden = false;
    el('.chr-period').textContent = rows[0].year + ' — ' + rows[rows.length - 1].year +
      '   /   ' + rows.length + ' 条记录';
    list.replaceChildren(...rows.map((item, i) => {
      const b = document.createElement('button');
      b.tabIndex = -1;
      b.dataset.mission = item.id;
      const year = document.createElement('span');
      year.textContent = item.year;
      b.append(year, document.createTextNode(item.title));
      if (item.landing) b.insertAdjacentHTML('beforeend', icon('land'));
      b.onclick = () => choose(i);
      return b;
    }));
    choose(Math.max(0, rows.findIndex(r => r.id === (id || remembered[key]))));
  }

  async function openChronicle(isMoon, initialId) {
    request?.abort();
    if (!dialog.isConnected) document.body.append(dialog);
    hidePhoto();
    document.body.classList.add('chronicle-open');
    if (!dialog.open) dialog.showModal();
    const key = isMoon ? 'moon' : 'mars';
    setPlanet(key, initialId);
    if (history) return;
    initialId = initialId || remembered[key];
    grid.hidden = retry.hidden = true;
    status.hidden = false;
    el('.chr-status span').textContent = '正在读取探测记录…';
    const pending = request = new AbortController();
    try {
      const res = await fetch('StreamingAssets/history.json', {signal: pending.signal});
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (pending.signal.aborted || !dialog.open) return;
      for (const k of ['moon', 'mars']) {
        if (!Array.isArray(data[k]) || !data[k].length ||
            data[k].some(r => !r.id || !r.date || !r.title || !/^https:\/\//i.test(r.source)))
          throw new Error('Invalid history data');
      }
      history = data;
      setPlanet(planet, planet === key ? initialId : null);
    } catch (error) {
      if (pending.signal.aborted) return;
      el('.chr-status span').textContent = '年表暂时无法读取，请检查网络连接。';
      retry.hidden = false;
      retry.onclick = () => openChronicle(planet === 'moon', planet === key ? initialId : null);
    }
  }

  function hidePhoto() {
    if (zoom.hidden) return;
    zoom.hidden = true;
    el('.chr-top').inert = grid.inert = false;
    el('.chr-expand').focus({preventScroll: true});
  }
  function closeChronicle() {
    request?.abort();
    hidePhoto();
    document.body.classList.remove('chronicle-open');
    if (dialog.open) dialog.close();
  }
  function back() {
    zoom.hidden ? closeChronicle() : hidePhoto();
  }
  el('.chr-expand').onclick = () => {
    const img = art.querySelector('img');
    if (!img) return;
    el('.chr-zoom img').src = img.src;
    el('.chr-zoom img').alt = img.alt;
    el('.chr-zoom div').textContent = el('.chr-credit').textContent;
    el('.chr-top').inert = grid.inert = true;
    zoom.hidden = false;
    el('.chr-zoom button').focus();
  };
  zoom.onclick = hidePhoto;
  el('.chr-close').onclick = closeChronicle;
  el('.chr-prev').onclick = () => choose(index - 1);
  el('.chr-next').onclick = () => choose(index + 1);
  el('.chr-landing').onclick = () => {
    const id = rows[index].id;
    closeChronicle();
    window.openLanding(id);
  };
  dialog.querySelectorAll('button[data-planet]').forEach(b => b.onclick = () => {
    if (planet !== b.dataset.planet) setPlanet(b.dataset.planet);
  });
  dialog.oncancel = e => { e.preventDefault(); back(); };
  dialog.onclose = () => { if (!dialog.open) closeChronicle(); };
  window.addEventListener('resize', () => {
    if (dialog.open && !grid.hidden) {
      list.children[index]?.scrollIntoView({block: 'nearest', inline: 'nearest'});
    }
  });
  dialog.onclick = e => {
    e.stopPropagation();
    if (e.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) back();
  };
  window.addEventListener('keydown', e => {
    if (!dialog.open) return;
    e.stopImmediatePropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      if (!e.repeat) back();
      return;
    }
    if (e.altKey || e.metaKey || e.ctrlKey || grid.hidden || !zoom.hidden) return;
    const inList = list.contains(e.target);
    const to = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: rows.length - 1 };
    if (inList) { to.ArrowUp = index - 1; to.ArrowDown = index + 1; }
    if (Object.hasOwn(to, e.key)) {
      e.preventDefault();
      choose(to[e.key], inList);
    }
  }, true);
  window.openChronicle = openChronicle;
  window.closeChronicle = closeChronicle;
})();
