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
function card(m){return '<article class="movie-card"><a href="/post.html?slug='+encodeURIComponent(m.slug)+'"><div class="movie-poster">'+(m.thumbnail?'<img loading="lazy" src="'+esc(m.thumbnail)+'" alt="'+esc(m.title)+' poster">':'')+(m.pinned?'<span class="poster-status poster-pinned">PINNED</span>':'')+(m.upcoming?'<span class="poster-status poster-upcoming">UPCOMING</span>':'')+'<span class="poster-label"><span class="poster-category">'+esc(m.categories[0]||'MOVIE')+'</span><span class="home-view-count poster-view-count" data-view-count="'+Number(m.views||0)+'" hidden>…</span></span></div><h3>'+esc(m.title)+'</h3><div class="meta">'+new Date(m.published).getFullYear()+' · '+esc(m.categories.join(' · '))+'</div></a></article>'}
function renderPublicCategories(list){const grid=document.querySelector('.category-grid');if(grid)grid.innerHTML=list.map((name,i)=>'<a href="./?category='+encodeURIComponent(slugify(name))+'"><span class="category-symbol">'+['✦','◈','⚡','★','▶','☾','♡','▣'][i%8]+'</span><span class="category-name">'+esc(name)+'</span><span class="category-arrow">↗</span></a>').join('');}
function render(){const list=movies.filter(match).filter(m=>!m.upcoming||m.pinned).sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||new Date(b.published)-new Date(a.published)||String(a.slug).localeCompare(String(b.slug))),pages=Math.ceil(list.length/pageSize),start=(currentPage-1)*pageSize;grid.innerHTML=list.slice(start,start+pageSize).map(card).join('');hydrateViewCounts(grid);empty.hidden=list.length>0;const nav=document.querySelector('#pagination');if(!pages){nav.innerHTML='';return}const visiblePages=[];if(pages<=6){for(let p=1;p<=pages;p++)visiblePages.push(p)}else if(currentPage<=4){for(let p=1;p<=5;p++)visiblePages.push(p);visiblePages.push('…',pages)}else if(currentPage>=pages-3){visiblePages.push(1,'…');for(let p=pages-4;p<=pages;p++)visiblePages.push(p)}else{visiblePages.push(1,'…',currentPage-1,currentPage,currentPage+1,'…',pages)}let html='<button class="page-btn page-arrow" data-page="'+Math.max(1,currentPage-1)+'" '+(currentPage===1?'disabled':'')+' aria-label="Previous page">‹</button>';for(const p of visiblePages){html+=p==='…'?'<span class="page-ellipsis" aria-hidden="true">…</span>':'<button class="page-btn '+(p===currentPage?'active':'')+'" data-page="'+p+'" '+(p===currentPage?'aria-current="page"':'')+'>'+p+'</button>'}html+='<button class="page-btn page-arrow" data-page="'+Math.min(pages,currentPage+1)+'" '+(currentPage===pages?'disabled':'')+' aria-label="Next page">›</button>';nav.innerHTML=html}
function renderHeroMovies(){const box=document.querySelector('#heroMovies');if(!box)return;const picks=movies.slice(0,12);if(!picks.length)return;const cards=picks.map((m,i)=>'<a class="poster-marquee-card" href="/post.html?slug='+encodeURIComponent(m.slug)+'" aria-label="Read review: '+esc(m.title)+'">'+(m.thumbnail?'<img loading="eager" src="'+esc(m.thumbnail)+'" alt="'+esc(m.title)+' poster">':'<span class="poster-marquee-fallback">F</span>')+'<span class="poster-marquee-shade"></span><span class="poster-marquee-number">0'+(i+1)+'</span><span class="poster-marquee-title">'+esc(m.title)+'</span><span class="marquee-view-count" data-view-count="'+Number(m.views||0)+'" hidden>…</span></a>').join('');box.innerHTML='<div class="poster-marquee-window" tabindex="0"><div class="poster-marquee-track">'+cards+cards+'</div></div>';hydrateViewCounts(box);const viewport=box.querySelector('.poster-marquee-window');let resumeTimer=null,raf=0,lastTime=0,dragging=false,startX=0,startScroll=0,moved=false;const speed=28;const pause=()=>{if(resumeTimer){clearTimeout(resumeTimer);resumeTimer=null}viewport.classList.add('user-paused')};const resumeLater=()=>{if(resumeTimer)clearTimeout(resumeTimer);resumeTimer=setTimeout(()=>{viewport.classList.remove('user-paused');resumeTimer=null;lastTime=0},5000)};const tick=now=>{if(!viewport.classList.contains('user-paused')){if(lastTime){const dt=Math.min((now-lastTime)/1000,.05);viewport.scrollLeft+=speed*dt;const loopWidth=viewport.scrollWidth/2;if(loopWidth>0&&viewport.scrollLeft>=loopWidth)viewport.scrollLeft-=loopWidth}lastTime=now}else lastTime=0;raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick);viewport.addEventListener('pointerdown',e=>{pause();if(e.pointerType==='mouse'&&e.button===0){dragging=true;moved=false;startX=e.clientX;startScroll=viewport.scrollLeft;viewport.classList.add('is-dragging');viewport.setPointerCapture(e.pointerId)}},{passive:true});viewport.addEventListener('pointermove',e=>{if(!dragging)return;const dx=e.clientX-startX;if(Math.abs(dx)>4)moved=true;if(moved)viewport.scrollLeft=startScroll-dx},{passive:true});const endDrag=e=>{if(dragging){dragging=false;viewport.classList.remove('is-dragging');if(moved){const blockClick=ev=>{ev.preventDefault();ev.stopPropagation()},once={capture:true,once:true};viewport.addEventListener('click',blockClick,once)}}resumeLater()};viewport.addEventListener('pointerup',endDrag);viewport.addEventListener('pointercancel',endDrag);viewport.addEventListener('wheel',()=>{pause();resumeLater()},{passive:true});viewport.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){pause();viewport.scrollLeft+=e.key==='ArrowRight'?180:-180;resumeLater()}});}
function renderUpcoming(){const section=document.querySelector('#upcomingSection'),box=document.querySelector('#upcomingGrid');if(!section||!box)return;const list=movies.filter(m=>m.upcoming&&!m.pinned).sort((a,b)=>new Date(b.published)-new Date(a.published)||String(a.slug).localeCompare(String(b.slug)));section.hidden=!list.length;box.innerHTML=list.map(card).join('');hydrateViewCounts(box)}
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
homeDataPromise.then(data=>{movies=Array.isArray(data.posts)?data.posts:[];renderPublicCategories(Array.isArray(data.categories)?data.categories:[]);renderHeroMovies();renderFeatured();renderUpcoming();const p=new URLSearchParams(location.search);if(p.has('category')){filter=slugify(p.get('category'));}if(p.has('q')){query=p.get('q').toLowerCase();document.querySelector('#searchInput').value=p.get('q')}render();if(p.has('category'))setTimeout(()=>document.querySelector('#latest').scrollIntoView({behavior:'smooth',block:'start'}),180)}).catch(()=>{empty.hidden=false;empty.textContent='Posts could not be loaded. Please refresh.'});

// IP-based live visitor heartbeat (one active visitor per public IP).
(function(){const count=document.getElementById('liveVisitorCount');if(!count)return;let busy=false;async function heartbeat(){if(busy||document.hidden)return;busy=true;try{const r=await fetch('/api/online',{method:'POST',credentials:'same-origin',headers:{'accept':'application/json'}});if(!r.ok)throw new Error('online count unavailable');const data=await r.json();count.textContent=Number(data.online||0).toLocaleString();}catch{count.textContent='—';}finally{busy=false;}}heartbeat();setInterval(heartbeat,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)heartbeat();});})();

/* Public website controls configured from the authenticated admin panel. */
(function(){
 const defaultAd='<script>var atOptions={key:"7d8921430bf95ee52e294d676b3f6d25",format:"iframe",height:250,width:300,params:{}};<\/script><script data-cfasync="false" src="https://bancadeltempoidea.org/22/7d8921430bf95ee52e294d676b3f6d25"><\/script>';
 const adDocument=code=>'<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:0;width:300px;height:250px;overflow:hidden;background:transparent">'+(code&&code.trim()?code:defaultAd)+'</body></html>';
 const mountAd=(slot,code)=>{
  if(!slot||slot.dataset.adMounted==='true')return;
  const frame=document.createElement('iframe');
  frame.title='300 by 250 advertisement';frame.width='300';frame.height='250';
  frame.loading='eager';frame.referrerPolicy='strict-origin-when-cross-origin';
  frame.style.cssText='display:block;width:300px;height:250px;max-width:100%;border:0;border-radius:10px;margin:0 auto;background:#fff;flex:0 0 auto';
  frame.srcdoc=adDocument(code);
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
  const link=event.target.closest('a[href*="post.html"]');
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
  frame.srcdoc=adDocument(adSettings.adInterstitial||'');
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


/* FtpMovie Facebook community popup — once per browser every 24 hours. */
(function(){
 const KEY='ftpmovie_community_popup_last_seen_v1';
 const WAIT=24*60*60*1000;
 try{
  const last=Number(localStorage.getItem(KEY)||0);
  if(last&&Date.now()-last<WAIT)return;
 }catch(_){/* Continue without persistence if storage is unavailable. */}
 const show=()=>{
  if(document.getElementById('ftpCommunityPopup'))return;
  const style=document.createElement('style');
  style.textContent=`
   #ftpCommunityPopup{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(5,3,10,.78);backdrop-filter:blur(9px);-webkit-backdrop-filter:blur(9px);animation:ftpPopFade .25s ease}
   #ftpCommunityPopup .ftp-community-card{position:relative;width:min(100%,440px);padding:42px 26px 27px;text-align:center;overflow:hidden;border:1px solid rgba(226,205,255,.24);border-radius:26px;background:radial-gradient(ellipse at 10% 0%,rgba(167,139,250,.2),transparent 48%),radial-gradient(ellipse at 100% 100%,rgba(244,114,182,.15),transparent 48%),linear-gradient(145deg,#211631,#130e20 72%);box-shadow:0 30px 90px rgba(0,0,0,.62),inset 0 1px 0 rgba(255,255,255,.13);color:#fff;font-family:Outfit,'Hind Siliguri',sans-serif}
   #ftpCommunityPopup .ftp-community-card:before{content:'';position:absolute;top:0;left:12%;right:12%;height:3px;border-radius:0 0 8px 8px;background:linear-gradient(90deg,#8b6be8,#ed6bb5,#f6c76b)}
   #ftpCommunityPopup .ftp-community-close{position:absolute;top:13px;right:14px;width:37px;height:37px;border:1px solid rgba(255,255,255,.13);border-radius:50%;background:rgba(255,255,255,.07);color:#d9cde8;font-size:25px;line-height:1;cursor:pointer}
   #ftpCommunityPopup .ftp-community-logo{margin:2px 0 9px;font-size:clamp(31px,8vw,43px);font-weight:800;letter-spacing:-1.8px;line-height:1.2}
   #ftpCommunityPopup .ftp-community-logo span{color:#f07ab9}
   #ftpCommunityPopup .ftp-community-sub{margin:0 auto 24px;max-width:340px;color:#bdb1cd;font-size:14px;line-height:1.6}
   #ftpCommunityPopup .ftp-community-heading{margin:0 0 19px;font-size:clamp(20px,5vw,25px);font-weight:800;letter-spacing:-.5px}
   #ftpCommunityPopup .ftp-community-join{display:flex;align-items:center;justify-content:center;gap:12px;width:100%;min-height:62px;padding:13px 17px;border:1px solid rgba(255,255,255,.2);border-radius:15px;background:linear-gradient(110deg,#4267b2,#1877f2);box-shadow:0 12px 28px rgba(24,119,242,.25),inset 0 1px 0 rgba(255,255,255,.22);color:#fff;text-decoration:none;font-size:clamp(15px,4vw,18px);font-weight:800;transition:transform .2s,filter .2s}
   #ftpCommunityPopup .ftp-community-join:hover{transform:translateY(-2px);filter:brightness(1.08)}
   #ftpCommunityPopup .ftp-community-join svg{width:25px;height:25px;flex:0 0 auto;fill:currentColor}
   #ftpCommunityPopup .ftp-community-note{margin:18px 0 0;color:#9d91ad;font-size:12px;line-height:1.5}
   @keyframes ftpPopFade{from{opacity:0}to{opacity:1}}
   @media(max-width:480px){#ftpCommunityPopup{padding:15px}#ftpCommunityPopup .ftp-community-card{padding:45px 19px 24px;border-radius:22px}#ftpCommunityPopup .ftp-community-sub{font-size:13px;margin-bottom:21px}#ftpCommunityPopup .ftp-community-join{min-height:58px}}
   @media(prefers-reduced-motion:reduce){#ftpCommunityPopup{animation:none}#ftpCommunityPopup .ftp-community-join{transition:none}}
  `;
  const overlay=document.createElement('div');overlay.id='ftpCommunityPopup';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Join the FtpMovie Facebook group');
  const card=document.createElement('div');card.className='ftp-community-card';
  card.innerHTML='<button class="ftp-community-close" type="button" aria-label="Close popup">×</button><div class="ftp-community-logo">Ftp<span>Movie</span></div><p class="ftp-community-sub">Movies, reviews and entertainment — all in one place.</p><h2 class="ftp-community-heading">Stay Connected With FtpMovie</h2><a class="ftp-community-join" href="https://www.facebook.com/share/g/1EqMxRM1L5/" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.413c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.513c-1.49 0-1.956.93-1.956 1.885v2.266h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"/></svg><span>Join Our Facebook Group</span></a><p class="ftp-community-note">Latest movie updates and community discussions — join us on Facebook.</p>';
  const close=()=>{try{localStorage.setItem(KEY,String(Date.now()))}catch(_){}overlay.remove();style.remove();document.removeEventListener('keydown',keyHandler)};
  const keyHandler=e=>{if(e.key==='Escape')close()};
  card.querySelector('.ftp-community-close').addEventListener('click',close);
  overlay.addEventListener('click',e=>{if(e.target===overlay)close()});
  overlay.append(card);document.head.append(style);document.body.append(overlay);document.addEventListener('keydown',keyHandler);
  card.querySelector('.ftp-community-close').focus();
 };
 window.setTimeout(show,1100);
})();
