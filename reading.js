(() => {
  const params = new URLSearchParams(location.search);
  const article = location.pathname.endsWith('/article.html');
  const context = new URLSearchParams();
  for(const key of ['archive']) {
    if(params.has(key)) context.set(key,params.get(key));
  }
  function listLink(section='blog'){
    const q=new URLSearchParams(context);
    if(section!=='blog')q.delete('archive');
    return 'index.html'+(q.size?'?'+q:'')+'#'+section;
  }
  function articleLink(id,archive=false){
    const q=new URLSearchParams(context);
    if(archive)q.set('archive','5');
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
    const posts=[...list].sort((a,b)=>b.date.localeCompare(a.date));
    const index=posts.findIndex(p=>p.id===params.get('id'));
    const post=posts[index],root=document.querySelector('.story article');
    root.removeAttribute('aria-busy');
    if(!post){
      root.replaceChildren(node('h1','記事が見つかりませんでした。'));
      return;
    }
    document.title=post.title+' ｜ いけすの瓦';
    const date=node('time',post.date.replaceAll('-','.'));date.dateTime=post.date;
    const title=node('h1',post.title);
    root.replaceChildren(date,title);
    if(post.image){
      const img=new Image();img.className='story-cover';img.alt='';img.fetchPriority='high';img.src=post.image;
      identifyImage(img,post.id);root.append(img);
    }
    const body=node('div','');body.className='story-body';
    for(const para of (post.body||'').trim().split(/\r?\n\s*\r?\n/).filter(Boolean))body.append(node('p',para));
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
