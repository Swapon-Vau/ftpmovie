const grid=document.querySelector('#movieGrid'),featured=document.querySelector('#featuredGrid'),empty=document.querySelector('#emptyState');
let movies=[],filter='all',query='',currentPage=1;
const pageSize=30;
const viewCountRequests=new Map();
function hydrateViewCounts(root){
 if(!root)return;
 root.querySelectorAll('[data-view-count]').forEach(el=>{
  const count=Number(el.dataset.viewCount||0);
  el.textContent=count.toLocaleString()+' views';
  el.hidden=false;
 });
}
const slugify=s=>String(s||'').toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normalizeSearch=s=>String(s??'').normalize('NFKC').toLocaleLowerCase().trim();
function match(m){const categories=Array.isArray(m.categories)?m.categories:[],title=normalizeSearch(m.title),cat=slugify(filter);return(filter==='all'||categories.some(c=>slugify(c)===cat)||title.includes(cat.replace(/-/g,' ')))&&(!query||title.includes(query))}
function card(m){return '<article class="movie-card"><a href="/post.html?slug='+encodeURIComponent(m.slug)+'"><div class="movie-poster">'+(m.thumbnail?'<img loading="lazy" src="'+esc(m.thumbnail)+'" alt="'+esc(m.title)+' poster">':'')+'<span class="poster-label"><span class="poster-category">'+esc(m.categories[0]||'MOVIE')+'</span><span class="home-view-count poster-view-count" data-view-count="'+Number(m.views||0)+'" hidden>…</span></span></div><h3>'+esc(m.title)+'</h3><div class="meta">'+new Date(m.published).getFullYear()+' · '+esc(m.categories.join(' · '))+'</div></a></article>'}
function renderPublicCategories(list){const grid=document.querySelector('.category-grid');if(grid)grid.innerHTML=list.map((name,i)=>'<a href="./?category='+encodeURIComponent(slugify(name))+'"><span class="category-symbol">'+['✦','◈','⚡','★','▶','☾','♡','▣'][i%8]+'</span><span class="category-name">'+esc(name)+'</span><span class="category-arrow">↗</span></a>').join('');}
function render(){const list=movies.filter(match),pages=Math.ceil(list.length/pageSize),start=(currentPage-1)*pageSize;grid.innerHTML=list.slice(start,start+pageSize).map(card).join('');hydrateViewCounts(grid);empty.hidden=list.length>0;const nav=document.querySelector('#pagination');if(!pages){nav.innerHTML='';return}const visiblePages=[];if(pages<=6){for(let p=1;p<=pages;p++)visiblePages.push(p)}else if(currentPage<=4){for(let p=1;p<=5;p++)visiblePages.push(p);visiblePages.push('…',pages)}else if(currentPage>=pages-3){visiblePages.push(1,'…');for(let p=pages-4;p<=pages;p++)visiblePages.push(p)}else{visiblePages.push(1,'…',currentPage-1,currentPage,currentPage+1,'…',pages)}let html='<button class="page-btn page-arrow" data-page="'+Math.max(1,currentPage-1)+'" '+(currentPage===1?'disabled':'')+' aria-label="Previous page">‹</button>';for(const p of visiblePages){html+=p==='…'?'<span class="page-ellipsis" aria-hidden="true">…</span>':'<button class="page-btn '+(p===currentPage?'active':'')+'" data-page="'+p+'" '+(p===currentPage?'aria-current="page"':'')+'>'+p+'</button>'}html+='<button class="page-btn page-arrow" data-page="'+Math.min(pages,currentPage+1)+'" '+(currentPage===pages?'disabled':'')+' aria-label="Next page">›</button>';nav.innerHTML=html}
function renderHeroMovies(){const box=document.querySelector('#heroMovies');if(!box)return;const picks=movies.slice(0,12);if(!picks.length)return;const cards=picks.map((m,i)=>'<a class="poster-marquee-card" href="/post.html?slug='+encodeURIComponent(m.slug)+'" aria-label="Read review: '+esc(m.title)+'">'+(m.thumbnail?'<img loading="eager" src="'+esc(m.thumbnail)+'" alt="'+esc(m.title)+' poster">':'<span class="poster-marquee-fallback">F</span>')+'<span class="poster-marquee-shade"></span><span class="poster-marquee-number">0'+(i+1)+'</span><span class="poster-marquee-title">'+esc(m.title)+'</span><span class="marquee-view-count" data-view-count="'+Number(m.views||0)+'" hidden>…</span></a>').join('');box.innerHTML='<div class="poster-marquee-window" tabindex="0"><div class="poster-marquee-track">'+cards+cards+'</div></div>';hydrateViewCounts(box);const viewport=box.querySelector('.poster-marquee-window');let resumeTimer=null,raf=0,lastTime=0,dragging=false,startX=0,startScroll=0,moved=false;const speed=28;const pause=()=>{if(resumeTimer){clearTimeout(resumeTimer);resumeTimer=null}viewport.classList.add('user-paused')};const resumeLater=()=>{if(resumeTimer)clearTimeout(resumeTimer);resumeTimer=setTimeout(()=>{viewport.classList.remove('user-paused');resumeTimer=null;lastTime=0},5000)};const tick=now=>{if(!viewport.classList.contains('user-paused')){if(lastTime){const dt=Math.min((now-lastTime)/1000,.05);viewport.scrollLeft+=speed*dt;const loopWidth=viewport.scrollWidth/2;if(loopWidth>0&&viewport.scrollLeft>=loopWidth)viewport.scrollLeft-=loopWidth}lastTime=now}else lastTime=0;raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick);viewport.addEventListener('pointerdown',e=>{pause();if(e.pointerType==='mouse'&&e.button===0){dragging=true;moved=false;startX=e.clientX;startScroll=viewport.scrollLeft;viewport.classList.add('is-dragging');viewport.setPointerCapture(e.pointerId)}},{passive:true});viewport.addEventListener('pointermove',e=>{if(!dragging)return;const dx=e.clientX-startX;if(Math.abs(dx)>4)moved=true;if(moved)viewport.scrollLeft=startScroll-dx},{passive:true});const endDrag=e=>{if(dragging){dragging=false;viewport.classList.remove('is-dragging');if(moved){const blockClick=ev=>{ev.preventDefault();ev.stopPropagation()},once={capture:true,once:true};viewport.addEventListener('click',blockClick,once)}}resumeLater()};viewport.addEventListener('pointerup',endDrag);viewport.addEventListener('pointercancel',endDrag);viewport.addEventListener('wheel',()=>{pause();resumeLater()},{passive:true});viewport.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){pause();viewport.scrollLeft+=e.key==='ArrowRight'?180:-180;resumeLater()}});}
function renderFeatured(){featured.innerHTML=movies.slice(0,7).map(m=>'<a class="feature-card" href="/post.html?slug='+encodeURIComponent(m.slug)+'">'+(m.thumbnail?'<img class="feature-image" loading="lazy" src="'+esc(m.thumbnail)+'" alt="'+esc(m.title)+' poster">':'')+'<span class="tag">✦ '+esc(m.categories[0]||'FEATURED')+'</span><h3>'+esc(m.title)+'</h3><p>'+new Date(m.published).getFullYear()+' / '+esc(m.categories.join(' · '))+'</p><span class="home-view-count feature-view-count" data-view-count="'+Number(m.views||0)+'" hidden>…</span></a>').join('');hydrateViewCounts(featured)}

const searchInput=document.querySelector('#searchInput');
const liveBox=document.querySelector('#liveSearchResults');
function renderLiveResults(value){
 const term=normalizeSearch(value);
 if(!liveBox)return;
 if(term.length<1){liveBox.hidden=true;liveBox.innerHTML='';return}
 const found=movies.filter(m=>normalizeSearch(m.title).includes(term)).slice(0,8);
 liveBox.innerHTML=found.length?found.map(m=>'<a class="live-result" href="/post.html?slug='+encodeURIComponent(m.slug)+'">'+(m.thumbnail?'<img src="'+esc(m.thumbnail)+'" alt="">':'<span class="live-result-placeholder">F</span>')+'<span class="live-result-info"><strong>'+esc(m.title)+'</strong><small>'+esc((m.categories||[]).join(' · '))+'</small></span><span class="live-result-arrow">↗</span></a>').join(''):'<div class="live-no-result">No matching movies found.</div>';
 hydrateViewCounts(liveBox);
 liveBox.hidden=false;
}
function runSearch(value){query=normalizeSearch(value);currentPage=1;renderLiveResults(value);render()}
if(searchInput){searchInput.addEventListener('input',()=>runSearch(searchInput.value));searchInput.addEventListener('search',()=>runSearch(searchInput.value));searchInput.addEventListener('keyup',()=>runSearch(searchInput.value));searchInput.addEventListener('focus',()=>{if(searchInput.value.trim())renderLiveResults(searchInput.value)});searchInput.addEventListener('keydown',e=>{if(e.key==='Escape'){liveBox.hidden=true;searchInput.blur()}});}
document.addEventListener('click',e=>{if(liveBox&&!e.target.closest('#searchForm')&&!e.target.closest('#liveSearchResults'))liveBox.hidden=true;});
document.querySelector('#searchForm').addEventListener('submit',e=>{e.preventDefault();runSearch(searchInput.value);document.querySelector('#latest').scrollIntoView({behavior:'smooth'})});
document.querySelector('#pagination').addEventListener('click',e=>{const b=e.target.closest('[data-page]');if(!b||b.disabled)return;currentPage=Number(b.dataset.page);render();document.querySelector('#latest').scrollIntoView({behavior:'smooth',block:'start'})});
document.querySelector('#menuToggle').addEventListener('click',()=>{const n=document.querySelector('#mainNav'),o=n.classList.toggle('open');document.querySelector('#menuToggle').setAttribute('aria-expanded',String(o))});
document.querySelector('#year').textContent=new Date().getFullYear();
const homeDataPromise=fetch('/api/home-data',{headers:{'accept':'application/json'}}).then(r=>{if(!r.ok)throw new Error('index load failed');return r.json()});
homeDataPromise.then(data=>{movies=Array.isArray(data.posts)?data.posts:[];renderPublicCategories(Array.isArray(data.categories)?data.categories:[]);renderHeroMovies();renderFeatured();const p=new URLSearchParams(location.search);if(p.has('category')){filter=slugify(p.get('category'));}if(p.has('q')){query=p.get('q').toLowerCase();document.querySelector('#searchInput').value=p.get('q')}render();if(p.has('category'))setTimeout(()=>document.querySelector('#latest').scrollIntoView({behavior:'smooth',block:'start'}),180)}).catch(()=>{empty.hidden=false;empty.textContent='Posts could not be loaded. Please refresh.'});

// IP-based live visitor heartbeat (one active visitor per public IP).
(function(){const count=document.getElementById('liveVisitorCount');if(!count)return;let busy=false;async function heartbeat(){if(busy||document.hidden)return;busy=true;try{const r=await fetch('/api/online',{method:'POST',credentials:'same-origin',headers:{'accept':'application/json'}});if(!r.ok)throw new Error('online count unavailable');const data=await r.json();count.textContent=Number(data.online||0).toLocaleString();}catch{count.textContent='—';}finally{busy=false;}}heartbeat();setInterval(heartbeat,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)heartbeat();});})();

/* Public website controls configured from the authenticated admin panel. */
(function(){
 const defaultAd='<script>var atOptions={key:"7d8921430bf95ee52e294d676b3f6d25",format:"iframe",height:250,width:300,params:{}};<\\/script><script data-cfasync="false" src="https://bancadeltempoidea.org/22/7d8921430bf95ee52e294d676b3f6d25"><\\/script>';
 const adDocument=code=>'<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:0;width:300px;height:250px;overflow:hidden;background:transparent">'+(code&&code.trim()?code:defaultAd)+'</body></html>';
 const mountAd=(slot,code)=>{
  if(!slot||slot.dataset.adMounted==='true')return;
  const frame=document.createElement('iframe');
  frame.title='300 by 250 advertisement';frame.width='300';frame.height='250';
  frame.loading='eager';frame.referrerPolicy='strict-origin-when-cross-origin';
  frame.style.cssText='display:block;width:300px;height:250px;max-width:100%;border:0;border-radius:10px;margin:0 auto;background:#fff;flex:0 0 auto';
  const adDocument='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:0;width:300px;height:250px;overflow:hidden;background:transparent"><script>var atOptions={key:"7d8921430bf95ee52e294d676b3f6d25",format:"iframe",height:250,width:300,params:{}};<\/script><script data-cfasync="false" src="https://bancadeltempoidea.org/22/7d8921430bf95ee52e294d676b3f6d25"><\/script></body></html>';
  frame.srcdoc=adDocument;
  slot.hidden=false;slot.dataset.adMounted='true';
  slot.style.cssText='display:flex;align-items:center;justify-content:center;width:min(100%,326px);min-height:276px;height:auto;margin:20px auto 28px;padding:12px;overflow:hidden;box-sizing:border-box;text-align:center;border:1px solid rgba(221,199,255,.24);border-radius:20px;background:linear-gradient(145deg,rgba(167,139,250,.16),rgba(244,114,182,.09) 58%,rgba(255,255,255,.035));box-shadow:0 18px 42px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.16);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px)';
  slot.replaceChildren(frame);
 };
 const getSlotSettings=()=>homeDataPromise.then(data=>data.settings&&typeof data.settings==='object'?data.settings:{});
 getSlotSettings().then(s=>{
  document.querySelectorAll('[data-ad-slot]').forEach(slot=>{
   const key=slot.dataset.adSlot==='latest'?'adMiddle':'adTop';
   const enabled=s[key+'Enabled']!==false;
   if(enabled)mountAd(slot,s[key]||'');else slot.hidden=true;
  });
 }).catch(()=>document.querySelectorAll('[data-ad-slot]').forEach(slot=>mountAd(slot,'')));

 // Show a dismissible ad before opening a movie review.
 getSlotSettings().then(s=>{window.__ftpMovieAdSettings=s}).catch(()=>{window.__ftpMovieAdSettings={}});
 document.addEventListener('click',event=>{
  const link=event.target.closest('#movieGrid a[href*="post.html"],#featuredGrid a[href*="post.html"],#heroMovies a[href*="post.html"]');
  if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  const adSettings=window.__ftpMovieAdSettings||{};
  if(adSettings.adInterstitialEnabled===false)return;
  event.preventDefault();
  const destination=link.href;
  if(document.getElementById('movieAdGate'))return;
  const overlay=document.createElement('div');
  overlay.id='movieAdGate';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Advertisement before movie review');
  overlay.style.cssText='position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(7,5,14,.88);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)';
  const panel=document.createElement('div');
  panel.className='movie-ad-panel';
  panel.style.cssText='position:relative;width:min(100%,360px);min-height:326px;padding:48px 18px 18px;border:1px solid rgba(221,199,255,.3);border-radius:24px;background:linear-gradient(145deg,rgba(167,139,250,.2),rgba(244,114,182,.12) 58%,rgba(255,255,255,.06)),#171124;box-shadow:0 28px 90px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.18);display:flex;align-items:center;justify-content:center;box-sizing:border-box';
  const mobileStyle=document.createElement('style');
  mobileStyle.textContent='@media(max-width:600px){#movieAdGate{padding:0!important;inset:0!important;width:100vw;height:100vh;height:100dvh;align-items:stretch!important;justify-content:stretch!important}#movieAdGate .movie-ad-panel{width:100vw!important;height:100vh!important;height:100dvh!important;min-height:100vh!important;min-height:100dvh!important;max-width:none!important;padding:calc(env(safe-area-inset-top) + 58px) 12px calc(env(safe-area-inset-bottom) + 18px)!important;border:0!important;border-radius:0!important;box-shadow:none!important}#movieAdGate iframe{max-width:100%!important;flex:0 0 auto}}';
  const close=document.createElement('button');
  close.type='button';close.textContent='×';close.setAttribute('aria-label','Close advertisement and continue to movie');
  close.style.cssText='position:absolute;top:10px;right:10px;width:34px;height:34px;border:1px solid rgba(255,255,255,.3);border-radius:50%;background:rgba(255,255,255,.13);color:#fff;font:700 25px/1 Arial,sans-serif;cursor:pointer;box-shadow:0 5px 16px rgba(0,0,0,.3)';
  const frame=document.createElement('iframe');
  frame.title='Advertisement';frame.width='300';frame.height='250';frame.loading='eager';frame.referrerPolicy='strict-origin-when-cross-origin';
  frame.style.cssText='display:block;width:300px;height:250px;max-width:100%;border:0;border-radius:10px;background:transparent';
  const adDocument='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:0;width:300px;height:250px;overflow:hidden;background:transparent"><script>var atOptions={key:"7d8921430bf95ee52e294d676b3f6d25",format:"iframe",height:250,width:300,params:{}};<\/script><script data-cfasync="false" src="https://bancadeltempoidea.org/22/7d8921430bf95ee52e294d676b3f6d25"><\/script></body></html>';
  frame.srcdoc=adDocument;
  const continueToPost=()=>{overlay.remove();location.href=destination};
  close.addEventListener('click',continueToPost);
  panel.append(close,frame);overlay.append(mobileStyle,panel);document.body.append(overlay);close.focus();
  const escapeHandler=e=>{if(e.key==='Escape'){document.removeEventListener('keydown',escapeHandler);continueToPost();}};
  document.addEventListener('keydown',escapeHandler);
 });
 homeDataPromise.then(data=>{
  const s=data.settings&&typeof data.settings==='object'?data.settings:{};
  if(s.siteName){document.querySelectorAll('.brand > span').forEach(el=>{el.textContent=s.siteName});}
  if(s.seoTitle){document.title=s.seoTitle;const og=document.querySelector('meta[property="og:title"]');if(og)og.content=s.seoTitle;}
  if(s.seoDescription){let m=document.querySelector('meta[name="description"]');if(m)m.content=s.seoDescription;let og=document.querySelector('meta[property="og:description"]');if(og)og.content=s.seoDescription;}
  if(s.keywords){let m=document.querySelector('meta[name="keywords"]');if(!m){m=document.createElement('meta');m.name='keywords';document.head.append(m)}m.content=s.keywords;}
  if(s.themeColor)document.documentElement.style.setProperty('--bg',s.themeColor);
  if(s.accentColor)document.documentElement.style.setProperty('--purple',s.accentColor);
  if(s.tagline){const p=document.querySelector('.footer-brand-card p');if(p)p.textContent=s.tagline;}
  if(s.announcement!==undefined){const n=document.querySelector('.announce-copy');if(n)n.textContent=s.announcement;}
  if(s.announcementEnabled===false){const n=document.querySelector('.announcement');if(n)n.hidden=true;}
  if(s.footerText){const n=document.querySelector('.footer-bottom > span:last-child');if(n)n.textContent=s.footerText;}
 }).catch(()=>{});
})();;
