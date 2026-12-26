(() => {
  'use strict';
  function el(tag, text, cls) {
    const element=document.createElement(tag);
    if(text!=null)element.textContent=text;
    if(cls)element.className=cls;
    return element;
  }
  function url(value) {
    if(!/^https?:\/\/[^\s]+$/i.test(value))return null;
    try {const u=new URL(value);return u.username||u.password?null:u} catch{return null}
  }
  function link(u,label,cls){
    const a=el('a',label,cls);a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';return a;
  }
  function card(u,title){
    const host=u.hostname.replace(/^www\./,'');
    const x=['x.com','twitter.com'].includes(host)&&u.pathname.match(/^\/([A-Za-z0-9_]{1,15})\/status\/(\d+)(?:\/|$)/);
    const a=link(u,null,'kw-card');
    const content=el('span');
    const meta=host==='metatheatervr.org'&&u.pathname==='/';
    if(x){
      const handle='@'+x[1];
      const subject=title||(x[2]==='2133487382716432892'&&x[1].toLowerCase()==='metatheater_vr'?'『ナイゲン』公演日決定':'');
      a.classList.add('kw-x');
      const mark=el('span',null,'kw-x-mark');
      mark.setAttribute('aria-hidden','true');
      const ns='http://www.w3.org/2000/svg';
      const icon=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
      icon.setAttribute('viewBox','0 0 24 24');
      path.setAttribute('d','M2 2h6.4l5.1 6.8L19.4 2h2.2l-7.1 8.1L23 22h-6.4l-5.7-7.8L4.1 22H2l7.9-9.1L2 2Zm3.1 1.6 12.3 16.8h2.5L7.6 3.6Z');
      path.setAttribute('fill-rule','evenodd');path.setAttribute('fill','currentColor');
      icon.append(path);mark.append(icon);
      const jump=el('span',null,'kw-jump');
      jump.setAttribute('aria-hidden','true');
      content.append(el('strong',subject||handle));
      if(subject)content.append(el('span',handle,'kw-domain'));
      a.setAttribute('aria-label',[subject,handle,'Xで開く'].filter(Boolean).join('　'));
      a.append(mark,content,jump);
      return a;
    }
    const label=title||(meta?'一般社団法人メタシアター':host);
    const split=label.match(/^(.+?)(「.+」)$/);
    const heading=el('strong',split?split[1]:label);
    if(split)heading.append(el('span',split[2],'kw-section'));
    content.append(heading);
    content.append(el('span',title||meta?host:u.href.replace(/^https?:\/\//,''),'kw-domain'));
    a.append(content);return a;
  }
  function inline(p,str) {
    let start=0;
    const tokens=/\[([^\]\n]{1,500})\]\((https?:\/\/[^\s]+?)\)|\*\*([^*\n]+)\*\*|~~([^~\n]+)~~|\x60([^\x60\n]+)\x60|https?:\/\/[^\s「」『』、。！？）]+/gu;
    for(const m of str.matchAll(tokens)){
      p.append(str.slice(start,m.index));start=m.index+m[0].length;
      if(m[3]||m[4]||m[5])p.append(el(m[3]?'strong':m[4]?'s':'code',m[3]||m[4]||m[5]));
      else {const u=url(m[2]||m[0]);p.append(u?link(u,m[1]||m[0]):m[0])}
    }
    p.append(str.slice(start));
  }
  const xOrigin='https://platform.twitter.com';
  function embedX(u){
    if(u.protocol!=='https:'||!['x.com','twitter.com','www.x.com','www.twitter.com'].includes(u.host.toLowerCase()))return;
    const hit=u.pathname.match(/^\/([A-Za-z0-9_]{1,15})\/status\/(\d{1,20})\/?$/);
    if(!hit)return;
    const wrap=el('div',null,'kw-embed');
    const frame=el('iframe');
    frame.title='@'+hit[1]+' のX投稿';
    frame.referrerPolicy='no-referrer';
    frame.sandbox='allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox';
    frame.dataset.postId=hit[2];
    // The X document forces a scrollbar even at its full reported height.
    frame.setAttribute('scrolling','no');
    frame.height='700';
    frame.tabIndex=-1;
    frame.src=xOrigin+'/embed/Tweet.html?dnt=true&lang=ja&id='+hit[2];
    wrap.append(frame,card(u));
    return wrap;
  }
  // X sends the actual height again after layout or viewport changes.
  window.addEventListener('message',event=>{
    if(event.origin!==xOrigin)return;
    const msg=event.data?.['twttr.embed'];
    if(!msg||!['twttr.private.resize','twttr.private.rendered'].includes(msg.method))return;
    const param=msg.params?.[0];
    for(const frame of document.querySelectorAll('.kw-embed iframe')){
      if(event.source!==frame.contentWindow||String(param?.data?.tweet_id)!==frame.dataset.postId)continue;
      if(msg.method==='twttr.private.resize'&&Number.isFinite(param.height)&&param.height>0&&param.height<6000)
        frame.height=String(Math.ceil(param.height)+2);
      if(msg.method==='twttr.private.rendered'){
        frame.removeAttribute('tabindex');
        frame.parentElement.classList.add('kw-loaded');
        if(frame.parentElement.id&&location.hash==='#'+frame.parentElement.id)
          frame.parentElement.scrollIntoView({block:'center',behavior:'instant'});
      }
      break;
    }
  });
  const videoLine=/^!\[([^\]]*)\]\(video:([a-z0-9][a-z0-9_-]{0,79}\.mp4)\)$/;
  // Layout photos used the first label for alt text only. Keep it when adding a caption.
  const photoLine=/^!\[([^\]]*)\]\(photo:([a-f0-9-]{36})\)(?:\{(wide|portrait|single|pin-hand|pin-ring|pin)\}(?:\[([^\]]*)\])?)?$/;
  function render(root,post){
    root.replaceChildren();root.classList.add('kw-body');
    const headings=[],toc=[];
    const lines=(post.body||'').replace(/\r/g,'').trim().split('\n');
    let p=null,list=null,code=null,embedCount=0,lastWideLine=-2,lastWideFig=null;
    function block(element){root.append(element);p=list=null;lastWideFig=null;lastWideLine=-2}
    function linkedCard(u,title,note){
      block(card(u,title));
      if(note)block(el('span',note,'kw-description'));
    }
    for(let index=0;index<lines.length;index++){
      const line=lines[index];
      const s=line.trim();
      if(/^~~~$|^\x60{3}/.test(s)){if(code)code=null;else {code=el('pre','');block(code)}continue}
      if(code){code.append(line+'\n');continue}
      if(!s){p=list=null;continue}
      const note=lines[index+1]?.trim().match(/^補足[：:　 ]+(.+)/)?.[1];
      const source=s.match(/^出典[：:　 ]+(.+?)\s+(https?:\/\/\S+)$/);
      if(source&&url(source[2])){
        const u=url(source[2]),title=source[1];
        const ref=link(u,title),caption=el('span','出典　','kw-source');caption.append(ref);
        const sub=note?el('span',note,'kw-caption'):null;
        if(sub){index++;caption.append(sub)}
        if(p){
          p.classList.add('kw-pull');
          caption.classList.add('kw-citation');
          caption.replaceChildren(ref);
          ref.className='kw-credit';
          const name=el('span',title);
          const match=title.match(/^(.+?)(「.+」)$/);
          if(match)name.replaceChildren(match[1],el('span',match[2],'kw-section'));
          ref.replaceChildren(name);
          ref.setAttribute('aria-label','出典　'+title);
          if(sub)caption.append(sub);
          const passage=el('span',null,'kw-passage');
          passage.append(...p.childNodes);
          p.append(passage,caption);
          if(p.localName==='blockquote')p.cite=u.href;
          // A heading followed by an explicit, sourced quotation forms one sidebar.
          const heading=p.previousElementSibling;
          if(p.localName==='blockquote'&&heading?.matches('h2,h3')){
            const aside=el('aside',null,'kw-column');
            aside.setAttribute('aria-labelledby',heading.id);
            heading.before(aside);
            aside.append(heading,p);
          }
        }else{
          (p||root).append(caption);
        }
        p=list=null;continue;
      }
      const heading=s.match(/^(#{1,3})\s+(.+)/);
      if(heading){const h=el(heading[1].length<3?'h2':'h3',heading[2]);headings.push(h);h.id='kw-section-'+headings.length;block(h);continue}
      if(s==='[目次]'){const t=el('div',null,'kw-toc');block(t);toc.push(t);continue}
      if(s==='---'){block(el('hr'));continue}
      const movie=videoLine.exec(s);
      if(movie){
        const fig=el('figure',null,'kw-video'),player=el('video');
        player.controls=true;
        player.playsInline=true;
        player.preload='metadata';
        player.setAttribute('aria-label',movie[1]||'動画');
        player.src='./'+movie[2]+'#t=0.1';
        const fallback=el('a',movie[1]||'動画を開く');
        fallback.href='./'+movie[2];
        player.append(fallback);
        fig.append(player);
        block(fig);
        continue;
      }
      const img=photoLine.exec(s);
      if(img&&post.media?.[img[2]]?.startsWith('data:image/jpeg;base64,')){
        const mode=img[3]||'';
        const fig=el('figure'),photo=el('img');photo.alt=img[1];photo.src=post.media[img[2]];
        if(mode.startsWith('pin')){
          fig.id='hairpin';
          fig.className='kw-hairpin';
          const frame=el('div',null,'kw-pin-view');
          photo.alt='普段着のアバターの髪に留めた、青い縁取りの「いけすの瓦」のピン';
          frame.append(photo);
          const draw=style=>{
            frame.querySelector('svg')?.remove();
            if(style==='pin')return;
            const ns='http://www.w3.org/2000/svg';
            const mark=document.createElementNS(ns,'svg');
            mark.setAttribute('viewBox','0 0 1080 800');
            mark.setAttribute('aria-hidden','true');
            const stroke=document.createElementNS(ns,style==='pin-hand'?'path':'circle');
            if(style==='pin-hand'){
              stroke.setAttribute('d','M628 246 C564 220 471 256 414 304 C350 357 329 453 376 505 C426 560 544 557 626 519 C711 480 752 410 723 331 C694 247 590 224 501 253 C469 263 439 280 416 300');
            }else{
              stroke.setAttribute('cx','540');stroke.setAttribute('cy','400');stroke.setAttribute('r','172');
            }
            mark.append(stroke);frame.append(mark);
          };
          const studio=location.pathname.endsWith('/studio/article.html');
          const options=new URLSearchParams(location.search);
          const variant=studio?options.get('pin'):null;
          const shown=variant==='A'?'pin-hand':variant==='C'?'pin':mode;
          draw(shown);
          fig.append(frame);
          if(img[1])fig.append(el('figcaption',img[1]));
          if(studio&&options.get('compare')==='pin'){
            const choices=el('div',null,'kw-pin-choices');
            const variants=variant?[['pin-hand','A　手書き風'],['pin','C　丸なし']]:[['pin-hand','手書き風'],['pin-ring','丸'],['pin','丸なし']];
            for(const [value,label] of variants){
              const button=el('button',label);
              button.type='button';
              button.setAttribute('aria-pressed',String(value===shown));
              button.onclick=()=>{
                draw(value);
                for(const child of choices.children)child.setAttribute('aria-pressed',String(child===button));
              };
              choices.append(button);
            }
            fig.append(choices);
          }
          block(fig);continue;
        }
        fig.append(photo);
        if(mode){
          fig.className='kw-photo-'+mode;
          if(img[4])fig.append(el('figcaption',img[4]));
          if(mode==='wide'&&lastWideFig&&lastWideLine===index-1){
            let pair=lastWideFig.parentElement;
            if(!pair||!pair.classList?.contains('kw-photo-pair')){
              pair=el('div',null,'kw-photo-pair');
              lastWideFig.before(pair);
              pair.append(lastWideFig);
            }
            pair.append(fig);
            lastWideFig=fig;
            lastWideLine=index;
            p=list=null;
            continue;
          }
          block(fig);
          if(mode==='wide'){lastWideFig=fig;lastWideLine=index}
          continue;
        }
        if(img[1])fig.append(el('figcaption',img[1]));block(fig);continue;
      }
      const item=s.match(/^([-*]|\d+\.)\s+(.+)/);
      if(item){
        const tag=item[1].endsWith('.')?'ol':'ul';
        if(!list||list.localName!==tag){list=el(tag);root.append(list)}
        const li=el('li');inline(li,item[2]);list.append(li);p=null;continue;
      }
      list=null;
      const custom=s.match(/^カード[　 ]+(.+?)\s+(https?:\/\/\S+)$/);
      const u=url(custom?custom[2]:s);
      if(u){
        const embed=!custom&&embedX(u);
        if(embed){
          embed.id='kw-post-'+(++embedCount);
          block(embed);
          if(location.hash==='#'+embed.id)requestAnimationFrame(()=>embed.scrollIntoView({block:'center',behavior:'instant'}));
          if(note)block(el('span',note,'kw-description'));
        }else linkedCard(u,custom?.[1],note);
        if(note)index++;continue;
      }
      const quote=/^>\s?/.test(line),tag=quote?'blockquote':'p';
      if(!p||p.localName!==tag){p=el(tag);root.append(p)}else p.append('\n');
      inline(p,quote?line.replace(/^>\s?/,''):line);
      if(note&&p.querySelector('a')){p.append(el('span',note,'kw-caption'));index++}
    }
    for(const t of toc){
      if(!headings.length){t.remove();continue}
      t.append(el('strong','目次'));
      headings.forEach(h=>{const a=el('a',h.textContent);a.href='#'+h.id;if(h.localName==='h3')a.className='kw-sub';t.append(a)});
    }
  }
  function jst(iso){
    return new Date(Date.parse(iso)+9*3600000).toISOString().slice(0,16).replace('T',' ').replaceAll('-','.');
  }
  function dates(post){
    const shown=post.date.replaceAll('-','.')+(post.time?' '+post.time:'');
    const initial=post.time?post.date+'T'+post.time+':00+09:00':post.date;
    const result=[{text:(post.time?'投稿　':'')+shown,iso:initial}];
    if(post.updatedAt&&Number.isFinite(Date.parse(post.updatedAt))){
      const last=jst(post.updatedAt);
      if(post.time&&last>shown)result.push({text:'更新　'+last,iso:post.updatedAt});
      else if(post.editing&&!post.time)result.push({text:'下書き更新　'+last,iso:post.updatedAt});
    }
    return result;
  }
  window.KawaraWriting={render,url,jst,dates,videoLine,photoLine};
})();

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
