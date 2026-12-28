const grid=document.querySelector('#movieGrid'),featured=document.querySelector('#featuredGrid'),empty=document.querySelector('#emptyState');
let movies=[],filter='all',query='',currentPage=1;
const pageSize=30;
const viewCountRequests=new Map();
function hydrateViewCounts(root){
 if(!root)return;
 root.querySelectorAll('[data-view-slug]').forEach(el=>{
  const slug=el.dataset.viewSlug;
  if(!slug)return;
  if(!viewCountRequests.has(slug)){
   const request=fetch('/api/views/'+encodeURIComponent(slug),{credentials:'same-origin',headers:{'accept':'application/json'}})
    .then(r=>{if(!r.ok)throw new Error('Views unavailable');return r.json()})
    .then(data=>Number.isFinite(Number(data.views))?Number(data.views):0)
    .catch(()=>null);
   viewCountRequests.set(slug,request);
  }
  viewCountRequests.get(slug).then(count=>{
   if(count===null)return;
   el.textContent=count.toLocaleString()+' views';
   el.hidden=false;
  });
 });
}
const slugify=s=>String(s||'').toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normalizeSearch=s=>String(s??'').normalize('NFKC').toLocaleLowerCase().trim();
function match(m){const categories=Array.isArray(m.categories)?m.categories:[],title=normalizeSearch(m.title),cat=slugify(filter);return(filter==='all'||categories.some(c=>slugify(c)===cat)||title.includes(cat.replace(/-/g,' ')))&&(!query||title.includes(query))}
function card(m){return '<article class="movie-card"><a href="/post.html?slug='+encodeURIComponent(m.slug)+'"><div class="movie-poster">'+(m.thumbnail?'<img loading="lazy" src="'+esc(m.thumbnail)+'" alt="'+esc(m.title)+' poster">':'')+'<span class="poster-label"><span class="poster-category">'+esc(m.categories[0]||'MOVIE')+'</span><span class="home-view-count poster-view-count" data-view-slug="'+esc(m.slug)+'" hidden>…</span></span></div><h3>'+esc(m.title)+'</h3><div class="meta">'+new Date(m.published).getFullYear()+' · '+esc(m.categories.join(' · '))+'</div></a></article>'}
function renderPublicCategories(list){const grid=document.querySelector('.category-grid');if(grid)grid.innerHTML=list.map((name,i)=>'<a href="./?category='+encodeURIComponent(slugify(name))+'"><span class="category-symbol">'+['✦','◈','⚡','★','▶','☾','♡','▣'][i%8]+'</span><span class="category-name">'+esc(name)+'</span><span class="category-arrow">↗</span></a>').join('');const filters=document.querySelector('.filter-row');if(filters)filters.innerHTML='<button class="filter-chip '+(filter==='all'?'selected':'')+'" data-filter="all">All Movies</button>'+list.map(name=>'<button class="filter-chip '+(slugify(name)===filter?'selected':'')+'" data-filter="'+esc(slugify(name))+'">'+esc(name)+'</button>').join('');document.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-filter]').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');filter=b.dataset.filter;currentPage=1;render()}));}
function render(){const list=movies.filter(match),pages=Math.ceil(list.length/pageSize),start=(currentPage-1)*pageSize;grid.innerHTML=list.slice(start,start+pageSize).map(card).join('');hydrateViewCounts(grid);empty.hidden=list.length>0;const nav=document.querySelector('#pagination');if(!pages){nav.innerHTML='';return}const visiblePages=[];if(pages<=6){for(let p=1;p<=pages;p++)visiblePages.push(p)}else if(currentPage<=4){for(let p=1;p<=5;p++)visiblePages.push(p);visiblePages.push('…',pages)}else if(currentPage>=pages-3){visiblePages.push(1,'…');for(let p=pages-4;p<=pages;p++)visiblePages.push(p)}else{visiblePages.push(1,'…',currentPage-1,currentPage,currentPage+1,'…',pages)}let html='<button class="page-btn page-arrow" data-page="'+Math.max(1,currentPage-1)+'" '+(currentPage===1?'disabled':'')+' aria-label="Previous page">‹</button>';for(const p of visiblePages){html+=p==='…'?'<span class="page-ellipsis" aria-hidden="true">…</span>':'<button class="page-btn '+(p===currentPage?'active':'')+'" data-page="'+p+'" '+(p===currentPage?'aria-current="page"':'')+'>'+p+'</button>'}html+='<button class="page-btn page-arrow" data-page="'+Math.min(pages,currentPage+1)+'" '+(currentPage===pages?'disabled':'')+' aria-label="Next page">›</button>';nav.innerHTML=html}
function renderHeroMovies(){const box=document.querySelector('#heroMovies');if(!box)return;const picks=movies.slice(0,12);if(!picks.length)return;const cards=picks.map((m,i)=>'<a class="poster-marquee-card" href="/post.html?slug='+encodeURIComponent(m.slug)+'" aria-label="Read review: '+esc(m.title)+'">'+(m.thumbnail?'<img loading="eager" src="'+esc(m.thumbnail)+'" alt="'+esc(m.title)+' poster">':'<span class="poster-marquee-fallback">F</span>')+'<span class="poster-marquee-shade"></span><span class="poster-marquee-number">0'+(i+1)+'</span><span class="poster-marquee-title">'+esc(m.title)+'</span><span class="marquee-view-count" data-view-slug="'+esc(m.slug)+'" hidden>…</span></a>').join('');box.innerHTML='<div class="poster-marquee-window" tabindex="0"><div class="poster-marquee-track">'+cards+cards+'</div></div>';hydrateViewCounts(box);const viewport=box.querySelector('.poster-marquee-window');let resumeTimer=null,raf=0,lastTime=0,dragging=false,startX=0,startScroll=0,moved=false;const speed=28;const pause=()=>{if(resumeTimer){clearTimeout(resumeTimer);resumeTimer=null}viewport.classList.add('user-paused')};const resumeLater=()=>{if(resumeTimer)clearTimeout(resumeTimer);resumeTimer=setTimeout(()=>{viewport.classList.remove('user-paused');resumeTimer=null;lastTime=0},5000)};const tick=now=>{if(!viewport.classList.contains('user-paused')){if(lastTime){const dt=Math.min((now-lastTime)/1000,.05);viewport.scrollLeft+=speed*dt;const loopWidth=viewport.scrollWidth/2;if(loopWidth>0&&viewport.scrollLeft>=loopWidth)viewport.scrollLeft-=loopWidth}lastTime=now}else lastTime=0;raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick);viewport.addEventListener('pointerdown',e=>{pause();if(e.pointerType==='mouse'&&e.button===0){dragging=true;moved=false;startX=e.clientX;startScroll=viewport.scrollLeft;viewport.classList.add('is-dragging');viewport.setPointerCapture(e.pointerId)}},{passive:true});viewport.addEventListener('pointermove',e=>{if(!dragging)return;const dx=e.clientX-startX;if(Math.abs(dx)>4)moved=true;if(moved)viewport.scrollLeft=startScroll-dx},{passive:true});const endDrag=e=>{if(dragging){dragging=false;viewport.classList.remove('is-dragging');if(moved){const blockClick=ev=>{ev.preventDefault();ev.stopPropagation()},once={capture:true,once:true};viewport.addEventListener('click',blockClick,once)}}resumeLater()};viewport.addEventListener('pointerup',endDrag);viewport.addEventListener('pointercancel',endDrag);viewport.addEventListener('wheel',()=>{pause();resumeLater()},{passive:true});viewport.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){pause();viewport.scrollLeft+=e.key==='ArrowRight'?180:-180;resumeLater()}});}
function renderFeatured(){featured.innerHTML=movies.slice(0,7).map(m=>'<a class="feature-card" href="/post.html?slug='+encodeURIComponent(m.slug)+'">'+(m.thumbnail?'<img class="feature-image" loading="lazy" src="'+esc(m.thumbnail)+'" alt="'+esc(m.title)+' poster">':'')+'<span class="tag">✦ '+esc(m.categories[0]||'FEATURED')+'</span><h3>'+esc(m.title)+'</h3><p>'+new Date(m.published).getFullYear()+' / '+esc(m.categories.join(' · '))+'</p><span class="home-view-count feature-view-count" data-view-slug="'+esc(m.slug)+'" hidden>…</span></a>').join('');hydrateViewCounts(featured)}
document.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-filter]').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');filter=b.dataset.filter;currentPage=1;render()}));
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
fetch('/api/categories').then(r=>r.ok?r.json():{categories:[]}).then(d=>renderPublicCategories(Array.isArray(d.categories)?d.categories:[])).catch(()=>{});\nfetch('/api/posts').then(r=>{if(!r.ok)throw new Error('index load failed');return r.json()}).then(data=>{movies=data;renderHeroMovies();renderFeatured();const p=new URLSearchParams(location.search);if(p.has('category')){filter=slugify(p.get('category'));document.querySelectorAll('[data-filter]').forEach(b=>b.classList.toggle('selected',slugify(b.dataset.filter)===filter))}if(p.has('q')){query=p.get('q').toLowerCase();document.querySelector('#searchInput').value=p.get('q')}render();if(p.has('category'))setTimeout(()=>document.querySelector('#latest').scrollIntoView({behavior:'smooth',block:'start'}),180)}).catch(()=>{empty.hidden=false;empty.textContent='Posts could not be loaded. Please refresh.'});

// IP-based live visitor heartbeat (one active visitor per public IP).
(function(){const count=document.getElementById('liveVisitorCount');if(!count)return;let busy=false;async function heartbeat(){if(busy)return;busy=true;try{const r=await fetch('/api/online',{method:'POST',credentials:'same-origin',headers:{'accept':'application/json'}});if(!r.ok)throw new Error('online count unavailable');const data=await r.json();count.textContent=Number(data.online||0).toLocaleString();}catch{count.textContent='—';}finally{busy=false;}}heartbeat();setInterval(heartbeat,30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)heartbeat();});})();

/* Public website controls configured from the authenticated admin panel. */
(function(){
 function mountAd(slot,code){if(!slot||!code)return;const tpl=document.createElement('template');tpl.innerHTML=code;slot.replaceChildren(tpl.content.cloneNode(true));slot.querySelectorAll('script').forEach(old=>{const s=document.createElement('script');for(const attr of old.attributes)s.setAttribute(attr.name,attr.value);s.textContent=old.textContent;old.replaceWith(s)});}
 fetch('/api/site-settings',{headers:{accept:'application/json'}}).then(r=>r.ok?r.json():{}).then(s=>{
  if(!s||typeof s!=='object')return;
  if(s.siteName){document.querySelectorAll('.brand > span').forEach(el=>{el.textContent=s.siteName});}if(s.seoTitle){document.title=s.seoTitle;const og=document.querySelector('meta[property="og:title"]');if(og)og.content=s.seoTitle;}
  if(s.seoDescription){let m=document.querySelector('meta[name="description"]');if(m)m.content=s.seoDescription;let og=document.querySelector('meta[property="og:description"]');if(og)og.content=s.seoDescription;}
  if(s.keywords){let m=document.querySelector('meta[name="keywords"]');if(!m){m=document.createElement('meta');m.name='keywords';document.head.append(m)}m.content=s.keywords;}
  if(s.themeColor)document.documentElement.style.setProperty('--bg',s.themeColor);
  if(s.accentColor)document.documentElement.style.setProperty('--purple',s.accentColor);
  if(s.tagline){const p=document.querySelector('.footer-brand-card p');if(p)p.textContent=s.tagline;}
  if(s.announcement!==undefined){const n=document.querySelector('.announce-copy');if(n)n.textContent=s.announcement;}
  if(s.announcementEnabled===false){const n=document.querySelector('.announcement');if(n)n.hidden=true;}
  if(s.footerText){const n=document.querySelector('.footer-bottom > span:last-child');if(n)n.textContent=s.footerText;}
  const slots=document.querySelectorAll('[data-ad-slot]');
  slots.forEach((slot,i)=>{const key=slot.dataset.adSlot==='top'?'adTop':slot.dataset.adSlot==='middle'?'adMiddle':null;if(key&&s[key])mountAd(slot,s[key]);else if(key&&s[key]==='')slot.replaceChildren();});
 }).catch(()=>{});
})();
