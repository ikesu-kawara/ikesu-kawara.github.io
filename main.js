(() => {
  const params = new URLSearchParams(location.search);
  const pageId = document.querySelector('meta[name="kawara-id"]')?.content ||
    location.pathname.match(/\/article-([a-f0-9-]{36})(?:\.html)?$/)?.[1];
  const article = !!pageId || location.pathname.endsWith('/article.html');
  const publicLinks = !!pageId || location.hostname==='ikesu-kawara.github.io';
  const context = new URLSearchParams();
  for(const key of ['archive']) {
    if(params.has(key)) context.set(key,params.get(key));
  }
  function listLink(section='blog'){
    const q=new URLSearchParams(context);
    if(section!=='blog')q.delete('archive');
    return 'index.html'+(q.size?'?'+q:'')+'#'+section;
  }
  function publicPath(id){
    const slug=window.KAWARA_POSTS?.find(post=>post.id===id)?.slug;
    return slug?encodeURIComponent(slug):'article-'+encodeURIComponent(id)+'.html';
  }
  function articleLink(id,archive=false){
    const q=new URLSearchParams(context);
    if(archive)q.set('archive','5');
    if(publicLinks)return publicPath(id)+(q.size?'?'+q:'');
    q.set('id',id);
    return 'article.html?'+q;
  }
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const fallback=()=>{if(!motion.matches&&article)document.querySelector('.story')?.classList.add('story-enter')};
  if('onpagereveal' in window){
    addEventListener('pagereveal',e=>{
      if(!e.viewTransition)fallback();
      else e.viewTransition.ready.catch(fallback);
    });
    addEventListener('pageswap',e=>e.viewTransition?.ready.catch(()=>{}));
  }else fallback();
  const nameFor=id=>'cover-'+String(id).replace(/[^a-zA-Z0-9_-]/g,'-');
  function identifyImage(img,id){
    if(!img||motion.matches)return;
    img.style.viewTransitionName=nameFor(id);
  }
  function bind(link,post,archive=false){
    link.href=articleLink(post.id,archive);
    link.removeAttribute('aria-haspopup');
    const img=link.querySelector('img');
    if(history.state?.readId===post.id&&!!history.state?.fromArchive===archive)identifyImage(img,post.id);
    link.addEventListener('click',event=>{
      if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button!==0)return;
      const track=document.querySelector('.bf-track');
      const scroll=document.querySelector('.ar-scroll');
      history.replaceState({...history.state,readId:post.id,fromArchive:archive,shelfLeft:track?.scrollLeft||0,archiveTop:scroll?.scrollTop||0},'');
      try{sessionStorage.setItem('kawara-read-from',JSON.stringify({to:link.href,depth:history.length,from:location.href}))}catch{}
      document.querySelectorAll('.bf-entry img,.ar-card img').forEach(el=>el.style.viewTransitionName='');
      identifyImage(img,post.id);
    });
  }
  window.reading={bind,articleLink};
  if(!article)return;
  document.querySelectorAll('.mast a').forEach(a=>a.href=listLink(a.hash.slice(1)));
  document.querySelectorAll('.story-return').forEach(a=>{
    a.href=listLink();
    a.addEventListener('click',e=>{
      if(e.metaKey||e.shiftKey||e.altKey||e.ctrlKey||e.button!==0)return;
      const previous=window.navigation?.entries?.()[window.navigation.currentEntry.index-1];
      let saved;
      try{saved=JSON.parse(sessionStorage.getItem('kawara-read-from'))}catch{}
      const from=previous?.url||(saved?.to===location.href&&saved.depth+1===history.length?saved.from:document.referrer);
      const indexURL=new URL('index.html',location.href);
      if(from&&new URL(from).origin===indexURL.origin&&new URL(from).pathname===indexURL.pathname&&history.length>1){
        e.preventDefault();history.back();
      }
    });
  });
  const node=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el};
  function render(){
    const list=Array.isArray(window.KAWARA_POSTS)&&window.KAWARA_POSTS.length?window.KAWARA_POSTS:[];
    const posts=[...list].sort((a,b)=>(b.date+(b.time||'')).localeCompare(a.date+(a.time||'')));
    const index=posts.findIndex(p=>p.id===(pageId||params.get('id')));
    const post=posts[index],root=document.querySelector('.story article');
    root.removeAttribute('aria-busy');
    if(!post){
      root.replaceChildren(node('h1','記事が見つかりませんでした。'));
      return;
    }
    if(publicLinks&&location.protocol!=='file:'){
      const path=publicPath(post.id);
      params.delete('id');
      const target=new URL(path+(params.size?'?'+params:'')+location.hash,location.href);
      if(location.href!==target.href)history.replaceState(history.state,'',target);
      const back=document.querySelector('.story-return');
      const actions=node('div');actions.className='story-actions';
      const share=node('a');share.className='story-share';
      const intent=new URL('https://x.com/intent/tweet');
      intent.searchParams.set('text',post.title);
      intent.searchParams.set('url','https://ikesu-kawara.github.io/'+path);
      share.href=intent.href;share.target='_blank';share.rel='noopener noreferrer';
      share.setAttribute('aria-label','Xでシェア（新しいタブで開く）');
      share.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M18.9 2h3.4l-7.5 8.6L23.6 22h-6.9l-5.4-7.1L5.1 22H1.7l8-9.2L1.3 2h7l4.9 6.5L18.9 2Zm-1.2 18h1.9L7.2 3.9h-2L17.7 20Z"/></svg>でシェア';
      back.before(actions);actions.append(back,share);
    }
    document.title=post.title+' ｜ いけすの瓦';
    const date=node('div','');date.className='story-dates';
    for(const item of window.KawaraWriting.dates(post)){
      const stamp=node('time',item.text);stamp.dateTime=item.iso;date.append(stamp);
    }
    const title=node('h1',post.title);
    root.replaceChildren(date,title);
    if(post.image){
      const img=new Image();img.className='story-cover';img.alt='';img.fetchPriority='high';img.src=post.image;
      identifyImage(img,post.id);root.append(img);
    }
    const body=node('div','');body.className='story-body';
    window.KawaraWriting.render(body,post);
    if(body.childElementCount)root.append(body);
    const nav=document.querySelector('.story-neighbors');
    for(const [i,label] of [[index+1,'← 前の記事'],[index-1,'次の記事 →']]){
      if(!posts[i])continue;
      const a=node('a','');a.href=articleLink(posts[i].id);a.rel=i>index?'prev':'next';
      a.append(node('small',label),node('strong',posts[i].title));nav.append(a);
    }
    if(!nav.childElementCount)nav.hidden=true;
  }
  render();
})();

;
(()=>{
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const running=new Map();
 function stop(el){cancelAnimationFrame(running.get(el));running.delete(el)}
 const stopAll=()=>{for(const el of running.keys())stop(el)};
 for(const event of ['wheel','touchstart','pointerdown','keydown'])addEventListener(event,stopAll,{passive:true,capture:true});
 const ease=t=>t*t*t*(10+t*(6*t-15));
 window.easeTo=(el,y,done)=>{
   stop(el);
   const target=Math.max(0,Math.min(y,el.scrollHeight-el.clientHeight));
   const from=el.scrollTop,delta=target-from;
   if(reduce.matches||Math.abs(delta)<3){el.scrollTop=target;done?.();return}
   const ms=Math.min(1100,430+Math.sqrt(Math.abs(delta))*9.5),start=performance.now();
   const frame=now=>{
     if(!el.isConnected){stop(el);return}
     const t=Math.max(0,Math.min(1,(now-start)/ms));
     el.scrollTop=from+delta*ease(t);
     if(t<1)running.set(el,requestAnimationFrame(frame));
     else{running.delete(el);done?.()}
   };
   running.set(el,requestAnimationFrame(frame));
 };
 const up=document.createElement('a');up.href='#home';up.className='page-up';up.setAttribute('aria-label','一番上へ');up.title='一番上へ';up.innerHTML='<b aria-hidden="true">↑</b><span>一番上へ</span>';document.body.append(up);
 const update=()=>{up.hidden=scrollY<innerHeight*.55};update();addEventListener('scroll',update,{passive:true});
 document.addEventListener('click',e=>{
   const a=e.target.closest('a[href^="#"]');
   if(!a||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.defaultPrevented||!['#home','#blog','#work','#contact'].includes(a.hash))return;
   e.preventDefault();
   const section=document.querySelector(a.hash);
   if(location.protocol!=='file:'&&location.hash!==a.hash)history.pushState(null,'',a.hash);
   const end=scrollY+section.getBoundingClientRect().top-document.querySelector('.mast').offsetHeight;
   window.easeTo(document.scrollingElement,end,()=>{section.tabIndex=-1;section.focus({preventScroll:true})});
 });
})();

;
(() => {
  const views = window.archiveViews ||= {};
  let direct = new URLSearchParams(location.search).has('archive') && location.hash === '#blog';
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    node.className = 'ar-' + cls;
    if (text != null) node.textContent = text;
    return node;
  };
  function btn(text, action, cls='button'){
    const b=el('button',cls,text); b.type='button'; b.onclick=action;return b;
  }
  window.mountArchive=(posts,sample,open)=>{
    const host=document.getElementById('history-root');
    const dialog=el('dialog','dialog');dialog.id='archive';
    const heading=el('strong','title','Archive');
    heading.tabIndex=-1; heading.autofocus=true;
    heading.id='archive-title';dialog.setAttribute('aria-labelledby',heading.id);
    const scroll=el('div','scroll'),root=el('div','root'),head=el('div','head');
    const api={root,posts,empty:text=>el('p','empty',text),card(post){
      const b=typeof media==='undefined'?el('a','card'):btn('',()=>{
        const position = scroll.scrollTop;
        window.easeTo?.(scroll, position);
        open(posts.indexOf(post));
        document.querySelector('#feed .bf-dialog[open]')?.addEventListener('close',()=>{
          if (!dialog.open) return;
          b.focus({preventScroll:true});
          scroll.scrollTop=position;
        },{once:true});
      },'card');
      b.setAttribute('aria-haspopup','dialog');
      const img=document.createElement('img');img.src=post.image;img.alt='';img.loading='lazy';img.draggable=false;
      const copy=el('span','copy'),date=el('time','date',post.date.replaceAll('-','.')+(post.time?' '+post.time:''));date.dateTime=post.time?post.date+'T'+post.time+':00+09:00':post.date;
      copy.append(date,el('strong','name',post.title));b.append(img,copy);if(b.tagName==='A')window.reading.bind(b,post,true);return b;
    }};
    function sync(){
      if(location.protocol==='file:')return;
      const url=new URL(location);
      if(dialog.open){url.searchParams.set('archive','5');url.hash='blog'}else url.searchParams.delete('archive');
      history.replaceState(history.state,'',url);
    }
    function show(){
      if (dialog.open) return;
      if (!root.childElementCount) views[5](api);
      dialog.showModal();if(history.state?.fromArchive)scroll.scrollTop=history.state.archiveTop||0;
      sync();
    }
    const launch=btn('過去の記事を探す',show,'launch');
    launch.append(el('span','total',posts.length+' 件'),el('span','arrow','→'));
    launch.setAttribute('aria-haspopup','dialog');
    const close=btn('×',()=>dialog.close(),'close');close.setAttribute('aria-label','一覧を閉じる');
    head.append(heading,el('span','meta','記事一覧'),close);
    scroll.append(root);dialog.append(head,scroll);
    host.replaceChildren(launch,dialog);
    dialog.onclose=()=>{sync();launch.focus({preventScroll:true})};
    if(direct){direct=false;requestAnimationFrame(show)}
  };
})();

;
(() => {
  const views = window.archiveViews ||= {};
  const make = (tag, name, label) => {
    const el = document.createElement(tag);
    el.className = 'ac-' + name;
    if (label != null) el.textContent = label;
    return el;
  };
  function button(name, label, run) {
    const el = make('button', name, label);
    el.type = 'button';
    el.addEventListener('click', run);
    return el;
  }
  function groups(posts, length) {
    const entries = new Map();
    for (const post of posts) {
      const key = post.date.slice(0, length);
      if (!entries.has(key)) entries.set(key, []);
      entries.get(key).push(post);
    }
    return entries;
  }
  function grid(posts, card) {
    const el = make('div', 'grid');
    for (const post of posts) el.append(card(post));
    return el;
  }
  views[5] = ({root, posts, card, empty}) => {
    if (!posts.length) {
      root.append(empty('記事はまだありません。'));
      return;
    }
    const scroll = root.closest('.ar-scroll');
    const nav = make('div', 'years');
    const go = (target, top) => {
      target.focus({preventScroll:true});
      if (window.easeTo) window.easeTo(scroll, top);
      else scroll.scrollTop = top;
    };
    root.append(nav);
    for (const [year, items] of groups(posts, 4)) {
      const heading = make('h3', 'year', year);
      heading.tabIndex = -1;
      const jump = button('jump', year + '年', () => {
        const offset = heading.getBoundingClientRect().top - scroll.getBoundingClientRect().top;
        go(heading, scroll.scrollTop + offset - 20);
      });
      nav.append(jump);
      root.append(heading);
      for (const [key, matches] of groups(items, 7)) {
        const row = make('div', 'row');
        row.append(make('strong', 'label', Number(key.slice(5)) + '月'), grid(matches, card));
        root.append(row);
      }
      root.append(button('back', '年を選ぶ ↑', () => go(jump, 0)));
    }
    const top = button('top', '↑ 一番上へ', () => go(nav.firstElementChild, 0));
    scroll.append(top);
    const update = () => { top.hidden = scroll.scrollTop < nav.offsetHeight + 30; };
    scroll.addEventListener('scroll', update, {passive:true});
    update();
  };
})();

;
(() => {
  'use strict';
  function asset(path){return typeof media==='undefined'?path:media[path]}
  const pad = number => String(number).padStart(2, '0');
  const dateText = post => post.date.replaceAll('-', '.')+(post.time?' '+post.time:'');
  const make = (name, cls, text) => {
    const node = document.createElement(name);
    node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };
  const svgNS = 'http://www.w3.org/2000/svg';
  function icon(type) {
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 32 32');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(svgNS, 'path');
    path.setAttribute('d', type === 'close' ? 'M6 6L26 26M26 6L6 26' : 'M2 16H28 M16 4L28 16L16 28');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '3.6');
    path.setAttribute('fill', 'none');
    svg.append(path);
    return svg;
  }
  function control(type, label) {
    const button = make('button', 'bf-control bf-' + type);
    button.type = 'button';
    button.setAttribute('aria-label', label);
    button.append(icon(type));
    return button;
  }
  function photo(src, alt) {
    const img = make('img', 'bf-img');
    img.alt = alt;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.draggable = false;
    img.src = src;
    return img;
  }
  function cover(post, index, sample) {
    const panel = make('span', 'bf-art bf-art-' + (index % 5));
    panel.setAttribute('aria-hidden', 'true');
    panel.append(photo(post.image, ''));
    return panel;
  }
  function buildEntry(n, post, index, sample) {
    const entry = make(typeof media==='undefined'?'a':'button', 'bf-entry');
    if(entry.tagName==='BUTTON')entry.type='button';
    entry.setAttribute('aria-haspopup', 'dialog');
    entry.setAttribute('aria-label', post.title + '　' + dateText(post));
    const heading = make('strong', 'bf-title', post.title);
    const date = make('time', 'bf-date', dateText(post));
    date.dateTime = post.time?post.date+'T'+post.time+':00+09:00':post.date;
    const pointer = make('span', 'bf-arrow');
    pointer.append(icon('right'));
    const copy = make('span', 'bf-copy');
    copy.append(date, heading);
    const art = cover(post, index, sample);
    if(n === 10){
      const jacket = make('span', 'bf-jacket');
      jacket.append(art, copy, pointer);
      entry.append(jacket);
    }else{
      copy.append(pointer);
      entry.append(art, copy);
    }
    return entry;
  }
  let observer;
  window.renderFeed = requested => {
    const feed = document.getElementById('feed');
    if (!feed) return;
    const n = [1,3,10].includes(+requested) ? +requested : 10;
    const actual = Array.isArray(window.KAWARA_POSTS) ? window.KAWARA_POSTS.slice().sort((a,b)=>(b.date+(b.time||'')).localeCompare(a.date+(a.time||''))) : [];
    if(!actual.length)return;
    const sample = false;
    const posts = actual.map(p=>({...p,body:p.body||'',image:/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(p.image) ? p.image : asset('assets/film-wide.jpg')}));
    if(!posts.length){feed.replaceChildren(make('p','no-articles','下書きを開けませんでした。写真・日付・タイトルを確認してください。'));return}
    observer?.disconnect();
    feed.querySelector('dialog[open]')?.close();
    const root = make('div', 'bf bf-' + n);
    feed.replaceChildren(root);
    const bar = make('div', 'bf-bar');
    const prev = control('prev', '前の記事へ');
    const next = control('next', '次の記事へ');
    const count = make('span', 'bf-count');
    count.setAttribute('aria-live', 'polite');
    bar.append(make('span', 'bf-sample', '記事一覧'));
    bar.append(count, prev, next);
    const track = make('div', 'bf-track');
    track.tabIndex = 0;
    track.setAttribute('role', 'region');
    track.setAttribute('aria-label', 'ブログ記事一覧');
    const open=i=>location.replace(window.reading.articleLink(posts[i].id));
    if(posts.length>1)window.mountArchive(posts,sample,open);
    if (!sample && location.hash.startsWith('#post-')) {
      const found = posts.findIndex(post => '#post-' + encodeURIComponent(post.id) === location.hash);
      if(location.protocol!=='file:')history.replaceState(null, '', location.pathname + location.search + '#blog');
      requestAnimationFrame(() => {
        document.getElementById('blog').scrollIntoView();
        if (found >= 0) open(found);
      });
    }
    posts.forEach((post, index) => {
      const entry = buildEntry(n, post, index, sample);
      window.reading.bind(entry,post);
      track.append(entry);
    });
    root.append(bar, track);
    // Derive distinct column positions from the actual layout, including the two-row option.
    const columns = () => {
      const x = track.firstElementChild.offsetLeft;
      const end = Math.max(0, track.scrollWidth - track.clientWidth);
      return [...new Set([...track.children].map(item => Math.min(item.offsetLeft - x, end)))];
    };
    
    let mode=1, stops=[],size=1;
    function setPresentation(cardType, counter){
      feed.dataset.card=[1,2,3,4,5].includes(+cardType)?+cardType:2;
      mode=[1,2,3,4].includes(+counter)?+counter:3;
      feed.dataset.counter=mode;
      prev.setAttribute('aria-label',mode===3?'前のページ':'新しい記事へ');
      next.setAttribute('aria-label',mode===3?'次のページ':'古い記事へ');
      measure();
    }
    const update = () => {
      const x = track.scrollLeft;
      const max = stops.at(-1) || 0;
      prev.disabled = x <= 1;
      next.disabled = x >= max - 1;
      prev.hidden = next.hidden = count.hidden = max < 2;
      let i = stops.findIndex(at => at >= x - 1);
      if (i === -1) i = stops.length - 1;
      const visible = [...track.children].map((e,j)=>({j,x:e.offsetLeft-track.firstElementChild.offsetLeft-x,w:e.offsetWidth})).filter(e=>e.x+e.w>e.w/2 && e.x+e.w/2<track.clientWidth);
      const first=(visible[0]?.j??i)+1,last=(visible.at(-1)?.j??i)+1;
      const total=posts.length;
      let label='全'+total+'件';
      if(mode===2) label='全'+total+'件中 '+first+(first===last?'':'〜'+last)+'件を表示';
      if(mode===3){
        const pages=Math.max(1,stops.length);
        const page=stops.reduce((best,pos,j)=>Math.abs(pos-x)<Math.abs(stops[best]-x)?j:best,0)+1;
        label=page+' / '+pages;
        if(count.textContent!==label){
          count.setAttribute('role','status');
          count.setAttribute('aria-label',page+'ページ目、全'+pages+'ページ');
          const active=make('strong','bf-page');active.textContent=page;
          count.replaceChildren(active,' / '+pages);
        }
      }else{count.removeAttribute('role');count.removeAttribute('aria-label')}
      if(mode===4) {
        count.style.setProperty('--portion',((last/total)*100)+'%');
        label=last===total?'最後の記事':'あと'+(total-last)+'件';
      }
      count.hidden=mode===3&&max<2;
      if(count.textContent!==label)count.textContent=label;
    };
    const measure = () => {
      stops=columns();
      const step=track.children[1]?.offsetLeft-track.children[0].offsetLeft;
      size=step?Math.max(1,Math.round(track.clientWidth/step)):1;
      if(mode===3) {
          const pages=Math.ceil(track.children.length/size);
          const end=Math.max(0,track.scrollWidth-track.clientWidth);
          stops=Array.from({length:pages},(_,i)=>i===0?0:i===pages-1?end:stops[i*size]);
      }
      update();
    };
    const move = direction => {
      const x = track.scrollLeft;
      const left = direction > 0 ? stops.find(at => at > x + 1) : [...stops].reverse().find(at => at < x - 1);
      if (left != null) track.scrollTo({left, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    };
    prev.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    track.addEventListener('scroll', update, {passive:true});
    track.addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      e.stopPropagation();
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      if (e.target === track) move(dir);
      else {
        const index = [...track.children].indexOf(e.target);
        const rows = getComputedStyle(track).gridTemplateRows.split(' ').length;
        track.children[index + rows * dir]?.focus({preventScroll:true});
        if (document.activeElement !== e.target) document.activeElement.scrollIntoView({inline:'nearest', block:'nearest'});
      }
    });
    
    setPresentation(2,3);
    observer = new ResizeObserver(measure);
    observer.observe(track);
    if(history.state?.shelfLeft)track.scrollTo({left:history.state.shelfLeft,behavior:'instant'});
  };
})();

;
(()=>{
const html=document.documentElement, mast=document.querySelector('.mast'),home=document.querySelector('#home');
let blend,desired,raf=0,previous;
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const smooth=t=>t*t*t*(10+t*(6*t-15));
function tick(now){
 const dt=previous?Math.min(48,now-previous):16;
 previous=now;
 const a=reduced.matches?1:1-Math.exp(-dt/92);
 blend+=(desired-blend)*a;
 if(Math.abs(blend-desired)<.001)blend=desired;
 mast.style.setProperty('--blend',blend.toFixed(4));
 mast.style.setProperty('--ink-blend',smooth(Math.min(1,Math.max(0,(blend-.18)/.55))).toFixed(4));
 if(blend!==desired)raf=requestAnimationFrame(tick);else{raf=0;previous=0}
}
function scroll(){
 const edge=home.getBoundingClientRect().bottom;
 const h=mast.offsetHeight;
 const k=Math.max(0,Math.min(1,(2.5*h-edge)/(2.3*h)));
 desired=smooth(k);
 if(blend==null||reduced.matches)blend=desired;
 if(!raf)tick(performance.now());
 mast.classList.toggle('over-paper',edge<h*.68);
 mast.classList.toggle('moving',scrollY>50);
}
scroll();addEventListener('scroll',scroll,{passive:true});addEventListener('resize',scroll);
})();
;
(()=>{const $=s=>document.querySelector(s);window.renderFeed(10);
const links=[...document.querySelectorAll('.mast nav a')];
function highlight(){
 let active=links.filter(a=>$(a.hash).getBoundingClientRect().top<innerHeight*.35).pop();
 if(innerHeight+scrollY>=document.body.scrollHeight-3)active=links.at(-1);
 for(let a of links){if(a===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')}
}
window.addEventListener('scroll',highlight,{passive:true});window.addEventListener('resize',highlight);highlight();
})();

;
// Public portfolio analytics. No cookies, identifiers, titles, free text or full URLs.
(() => {
  'use strict';
  if (location.origin !== 'https://ikesu-kawara.github.io' || window.top !== window.self) return;
  const target = 'https://script.google.com/macros/s/AKfycbyUCPTTkjtelgO9_CwQ8bPiOxOb65qcEn7ysghyEvklT1m2yoXA9vkzE0tjGXa1LEmjvg/exec';
  const post = document.querySelector('.story-body');
  const page = document.getElementById('home') ? 'home' : post && location.pathname.slice(1);
  const validPage = /^(home|avatar|naigen|portfolio|[a-f0-9]{8,32})$/;
  if (!page || !validPage.test(page)) return;
  const key = 'kw.visit', excluded = 'kw.exclude', preview = 'kw.preview';
  const mode = new URL(location.href).searchParams.get('metrics');
  const browserOff = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' ||
    window.doNotTrack === '1' || /bot\b|crawler|spider|preview|headless|lighthouse|slurp|facebookexternalhit/i.test(navigator.userAgent);
  let storageOK = true, tabOff = mode === 'preview', off = mode === 'off';
  try {
    if (tabOff) sessionStorage.setItem(preview,'1');
    if (off) localStorage.setItem(excluded,'1');
    tabOff = sessionStorage.getItem(preview) === '1';
    off = localStorage.getItem(excluded) === '1';
    if (off || tabOff || browserOff) sessionStorage.removeItem(key);
    if (mode === 'preview' || mode === 'off') {
      const clean = new URL(location.href);
      clean.searchParams.delete('metrics');
      history.replaceState(history.state,'',clean);
    }
  } catch { storageOK = false; }
  function allowed() {
    if (!storageOK || browserOff || tabOff || off) return false;
    try { return localStorage.getItem(excluded) !== '1'; } catch { return false; }
  }
  function source() {
    const utm = (new URL(location.href).searchParams.get('utm_source') || '').toLowerCase();
    if (['x','twitter','t.co'].includes(utm)) return 'x';
    if (['google','bing','yahoo','duckduckgo'].includes(utm)) return 'search';
    if (['instagram','facebook','vrchat','youtube','discord','bsky','bluesky'].includes(utm)) return 'social';
    try {
      const ref = new URL(document.referrer);
      if (ref.origin === location.origin) return 'unknown';
      const h = ref.hostname.toLowerCase();
      if (/(^|\.)(x\.com|twitter\.com|t\.co)$/.test(h)) return 'x';
      if (/(^|\.)(google\.(?:com|co\.jp|[a-z]{2})|bing\.com|yahoo\.(?:co\.jp|com)|duckduckgo\.com|ecosia\.org)$/.test(h)) return 'search';
      if (/(^|\.)(instagram\.com|facebook\.com|threads\.(?:net|com)|vrchat\.com|youtube\.com|youtu\.be|discord\.com|bsky\.app|linkedin\.com|tiktok\.com|line\.me)$/.test(h)) return 'social';
      return 'other';
    } catch { return 'unknown'; }
  }
  function send(k,n,f,visit) {
    const body = JSON.stringify({v:'kw1',p:page,l:visit.l,s:visit.s,w:visit.w,k,n,f});
    try {
      fetch(target,{method:'POST',mode:'no-cors',credentials:'omit',referrerPolicy:'no-referrer',
        keepalive:true,body,headers:{'Content-Type':'text/plain;charset=UTF-8'}}).catch(()=>{});
    } catch {}
  }
  const date = ms => new Date(ms + 32400000).toISOString().slice(0,10);
  function record(k) {
    if (!allowed() || document.prerendering) return;
    try {
      const now = Date.now();
      let v;
      try { v = JSON.parse(sessionStorage.getItem(key)); } catch {}
      const fresh = !v || !validPage.test(v.l) || !Number.isFinite(v.t) || now < v.t ||
        now - v.t >= 1800000 || date(now) !== date(v.t);
      if (fresh) {
        v = {l:page,s:source(),w:innerWidth < 768 ? 'small' : 'large',watch:false,mail:false};
      }
      const flag = k === 'hero' || k === 'work' ? 'watch' : k === 'email' ? 'mail' : '';
      const first = flag && !v[flag] ? 1 : 0;
      if (flag) v[flag] = true;
      v.t = now;
      sessionStorage.setItem(key, JSON.stringify(v));
      if (fresh) send('view',1,0,v);
      if (!fresh || k !== 'view') send(k,0,first,v);
    } catch {}
  }
  function privacy() {
    const footer = document.querySelector('footer.tail');
    if (!footer || !window.HTMLDialogElement) return;
    const el = (tag,text) => {const node=document.createElement(tag);node.textContent=text;return node};
    const open = el('button','アクセス集計について');
    open.className = 'kw-privacy-open';
    const dialog = el('dialog','');
    dialog.className = 'kw-privacy';
    dialog.setAttribute('aria-labelledby','kw-privacy-title');
    const heading = el('h2','アクセス集計について');
    heading.id = 'kw-privacy-title';
    const state = el('p',''), toggle = el('button',''), close = el('button','閉じる');
    state.setAttribute('role','status');
    toggle.className = 'kw-toggle';
    function update() {
      state.textContent = !storageOK ? 'このブラウザでは集計を停止しています。' :
        browserOff ? 'ブラウザの設定などにより集計を停止しています。' :
        off ? 'このブラウザは集計の対象外です。' : tabOff ? 'プレビューのためこのタブは集計の対象外です。' :
        'このブラウザのアクセスは集計の対象です。';
      toggle.hidden = browserOff || !storageOK || (tabOff && !off);
      toggle.textContent = off ? '今後の集計を許可する' : 'このブラウザを集計から外す';
    }
    open.onclick = () => {update();dialog.showModal()};
    close.onclick = () => dialog.close();
    toggle.onclick = () => {
      try {
        if (off) localStorage.removeItem(excluded); else localStorage.setItem(excluded,'1');
        off = !off;
        sessionStorage.removeItem(key);
      } catch { storageOK = false; }
      update();
    };
    dialog.append(heading,
      el('p','サイトを改善するため、ページの種類、訪問元の区分、画面幅の区分、記事末尾の表示やリンクの操作などを Google Apps Script に送り、直近180日分を日別に集計します。'),
      el('p','集計用の個人IDやCookieは使いません。氏名、IPアドレス、参照元のURLは集計に保存しません。通信時にはGoogleにもIPアドレスなどが伝わります。'),
      el('p','同じタブでの訪問をまとめるために一時保存を使います。集計を外す設定は、このブラウザに保存します。'),
      state,toggle,close);
    footer.append(open);
    document.body.append(dialog);
    window.addEventListener('storage',e=>{
      if (e.key === excluded || e.key === null) {
        off = e.newValue === '1';
        try { sessionStorage.removeItem(key); } catch {}
        update();
      }
    });
    if (mode === 'off') open.click();
  }
  let viewed = false, played = false, reached = false, atEnd = false;
  function visible() {
    if (document.visibilityState !== 'visible' || document.prerendering) return;
    if (!viewed) {record('view');viewed = true}
    if (atEnd && !reached) {record('end');reached = true}
  }
  visible();
  document.addEventListener('visibilitychange',visible);
  document.addEventListener('prerenderingchange',visible);
  window.addEventListener('pageshow',e=>{
    if (e.persisted) {viewed = played = reached = false;visible()}
  });
  const links = [
    ['#home a.watch','hero'],['#work a.movie','work'],['#contact a[href^="mailto:"]','email'],
    ['#contact a[href^="https://x.com/"]','profile'],['#contact a[href*="youtube.com/"]','youtube'],
    ['.story-share','share'],['.article-page .mast a[href$="#work"]','toWork'],
    ['.article-page .mast a[href$="#contact"]','toContact']
  ];
  function action(event) {
    if (!event.isTrusted || (event.type === 'auxclick' && event.button !== 1)) return;
    const a = event.target.closest('a');
    const match = a && links.find(([selector])=>a.matches(selector));
    if (match) record(match[1]);
  }
  document.addEventListener('click',action,true);
  document.addEventListener('auxclick',action,true);
  if (post) {
    post.addEventListener('playing',e=>{
      if (!played && e.target.matches('video') && !e.target.autoplay) {played = true;record('play')}
    },true);
    if ('IntersectionObserver' in window) {
      const end = document.createElement('span');
      end.className = 'kw-end';
      end.setAttribute('aria-hidden','true');
      post.after(end);
      new IntersectionObserver(entries=>{atEnd = entries[0].isIntersecting;visible()}).observe(end);
    }
  }
  privacy();
})();
