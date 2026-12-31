'use strict';
(() => {
const $ = (selector, root=document) => root.querySelector(selector);
const all = (selector, root=document) => [...root.querySelectorAll(selector)];
const html = document.documentElement, dialog = $('#details'), list = $('#list');
const query = $('#query'), category = $('#category');
const read = key => {try {return localStorage.getItem('sg-'+key)} catch {return null}};
const write = (key,value) => {try{localStorage.setItem('sg-'+key,value);return true}catch{return false}};
let language = read('language')==='en'?'en':'th';
const t = (th,en) => language==='en'?en:th;
const pick = strings => t(...strings);
const labels = all('[data-en]').map(el=>[el,el.textContent,el.dataset.en]);
const aria = all('[data-label]').map(el=>[el,el.getAttribute('aria-label'),el.dataset.label]);
const state = {
  available:['พร้อมโหลด','Available'], building:['กำลังพัฒนา','In development'], concept:['ไอเดียมอด','Concept']
};
const entries = window.SIEGFRIED_MODS, groups = new Map(entries.map(m=>[m.category[1],m.category]));
const canDownload = m => m.status==='available' && /^[\w.-]+\.mcaddon$/i.test(m.file||'');
const downloadPath = m => './downloads/'+encodeURIComponent(m.file);
const cover = m => './assets/'+m.id+'.webp?v=forge3';
const status = m => canDownload(m)?'available':m.status==='concept'?'concept':'building';
const icons = name => '<svg class="ic" aria-hidden="true"><use href="#i-'+name+'"/></svg>';
const text = value => String(value).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function bookmarks(){
  try{
    const ids=JSON.parse(read('bookmarks')||'[]');
    return new Set(entries.filter(m=>ids.includes(m.id)).map(m=>m.id));
  }catch{return new Set()}
}
let saved = bookmarks(), showSaved=location.hash==='#saved', filter='all';
let os = /Android/i.test(navigator.userAgent)?'android':/Windows/i.test(navigator.userAgent)?'windows':'ios';
let toastTimer;
function notify(message){
  clearTimeout(toastTimer);
  const el=$('#notice');
  el.textContent=message;
  el.hidden=false;
  toastTimer=setTimeout(()=>el.hidden=true,2400);
}
function updateIcon(b,m){
  const marked=saved.has(m.id);
  const label=marked?t('เอาออกจากที่บันทึก','Remove from saved'):t('บันทึก','Save');
  b.setAttribute('aria-pressed', String(marked));
  b.setAttribute('aria-label',label+' '+m.title);
  b.title=label;
  if(b.matches('.saveWide'))b.innerHTML=icons('bookmark')+label;
}
function updateCount(){
  const badge=$('#savedCount');
  badge.hidden=!saved.size;
  badge.textContent=saved.size;
}
let pendingRender=false;
$('[data-filter="building"]').hidden=!entries.some(m=>status(m)==='building');
function toggleBookmark(id){
  const m=entries.find(item=>item.id===id);
  if(!m)return;
  if(saved.has(id))saved.delete(id);else saved.add(id);
  const persisted=write('bookmarks',JSON.stringify([...saved]));
  const current=all('.mod-card').findIndex(el=>el.dataset.id===id);
  for(const b of all('[data-mark]'))if(b.dataset.mark===id)updateIcon(b,m);
  updateCount();
  if(showSaved){
    if(dialog.open)pendingRender=true;
    else{
      render();
      const rest=all('.saveBtn');
      (rest[Math.min(current,rest.length-1)]||$('#resetList')).focus({preventScroll:true});
    }
  }
  if(!dialog.open)notify(!persisted?t('บันทึกได้เฉพาะหน้านี้','Saved for this visit only'):
    saved.has(id)?t('บันทึกแล้ว','Saved')+' · '+m.title:t('เอาออกแล้ว','Removed')+' · '+m.title);
}
function badge(m){
  return '<span class="badge '+status(m)+'">'+pick(state[status(m)])+'</span>';
}
function categoryText(m){
  const extra=m.version?'v'+m.version:m.subtitle;
  return '<span class="genre">'+icons(m.icon)+text(pick(m.category))+(extra?'<span>'+text(extra)+'</span>':'')+'</span>';
}
function talk(m){
  const title=t('ความคิดเห็น','Comments');
  return '<button type="button" class="talk" data-discuss="'+m.id+'" aria-haspopup="dialog" aria-label="'+title+' • '+text(m.title)+'">'+icons('chat')+'<span>'+title+'</span><span class="nComments" hidden></span></button>';
}
function card(m,idx){
  const action=m.page?'a':'button';
  const destination=m.page?'href="'+text(m.page)+'"':'type="button" aria-haspopup="dialog" data-view="'+m.id+'"';
  const direct=canDownload(m)?'<a class="quick" href="'+downloadPath(m)+'" download="'+text(m.file)+'" aria-label="'+t('ดาวน์โหลด ','Download ')+text(m.title)+'" title="'+t('ดาวน์โหลด','Download')+'">'+icons('download')+'</a>':'';
  return '<article class="mod-card" data-id="'+m.id+'" style="--n:'+idx%3+'">'+
    '<div class="thumb"><img alt="" src="'+cover(m)+'" decoding="async" '+(idx<3?'':'loading="lazy"')+'>'+badge(m)+'</div>'+
    '<button class="saveBtn" type="button" data-mark="'+m.id+'">'+icons('bookmark')+'</button>'+
    '<div class="caption"><h3><'+action+' class="openMod" '+destination+'>'+text(m.title)+'</'+action+'></h3>'+
    categoryText(m)+'</div><div class="cardActions">'+talk(m)+direct+'</div></article>';
}
function normalize(s){return s.toLowerCase().normalize('NFC').replace(/\s+/g,' ').trim()}
function getResults(){
  const q=normalize(query.value).split(' ');
  return entries.filter(m=>{
    if(showSaved&&!saved.has(m.id))return false;
    if(filter!=='all'&&status(m)!==filter)return false;
    if(category.value&&m.category[1]!==category.value)return false;
    const hay=normalize([m.title,m.subtitle,m.version?'v'+m.version:'',...m.category,...m.summary,m.tags,'minecraft bedrock มอด แอดออน'].join(' '));
    return q.every(term=>hay.includes(term));
  });
}
function render(){
  const results=getResults();
  const noneSaved=showSaved&&saved.size===0;
  $('#saved').hidden=!showSaved;
  $('#clear').hidden=!query.value;
  $('kbd').hidden=!!query.value;
  $('#selectedCategory').textContent=category.selectedOptions[0].textContent;
  $('.category-select').classList.toggle('selected',!!category.value);
  for(const b of all('[data-filter]'))b.setAttribute('aria-pressed',String(b.dataset.filter===filter));
  const note=$('#filterNote');
  note.hidden=!category.value&&filter!=='concept'&&!showSaved;
  const lines=[];
  if(showSaved)lines.push(t('บันทึกในเบราว์เซอร์นี้','Saved in this browser'));
  if(category.value)lines.push(pick(groups.get(category.value)));
  if(filter==='concept')lines.push(t('แนวคิดตัวอย่าง ยังไม่มีไฟล์ดาวน์โหลด','Example ideas only. No download files.'));
  note.textContent=lines.join(' · ');
  list.innerHTML=results.map(card).join('');
  window.sgObserve?.(list);
  window.sgCounts?.();
  all('.saveBtn').forEach((b,i)=>updateIcon(b,results[i]));
  $('#resultCount').textContent=t('พบ '+results.length+' รายการ',results.length+' results');
  $('#empty').hidden=!!results.length;
  list.hidden=!results.length;
  if(!results.length){
    $('#empty h2').textContent=noneSaved?t('ยังไม่ได้บันทึกมอด','No saved mods yet'):t('ไม่พบมอดที่ตรงกัน','No matching mods');
    $('#empty p').textContent=noneSaved?t('แตะรูปที่คั่นบนปกมอดเพื่อเก็บไว้ดูที่นี่','Tap the bookmark on a cover to keep a mod here.'):t('ลองเปลี่ยนคำค้นหรือเลือกหมวดหมู่อื่น','Try another search or choose a different category.');
    $('#resetList').textContent=noneSaved?t('ไปที่คลังมอด','Browse library'):t('ล้างการค้นหาและตัวกรอง','Clear search and filters');
  }
  updateCount();
  activeNav();
}
function resetFilters(next='all'){
  filter=next;
  query.value='';
  category.value='';
}
function setMode(savedOnly,next='all'){
  showSaved=savedOnly;
  resetFilters(next);
  render();
}
function showDetails(id){
  const m=entries.find(item=>item.id===id);
  if(!m)return;
  const info=status(m)==='concept'?t('ไอเดียตัวอย่าง ยังไม่ได้สร้างเป็นมอด','Example concept. This mod has not been built.'):t('กำลังพัฒนา ยังไม่มีไฟล์ดาวน์โหลด','In development. No file is available yet.');
  const action=canDownload(m)?'<a class="btn primary" href="'+downloadPath(m)+'" download="'+text(m.file)+'">'+icons('download')+t('ดาวน์โหลด','Download')+'</a>':'<p class="explain">'+info+'</p>';
  $('#detailBody').innerHTML='<div class="detailCover"><img src="'+cover(m)+'" alt="">'+badge(m)+'</div>'+
    '<div class="about">'+categoryText(m)+'<h2 id="detailTitle">'+text(m.title)+'</h2><p>'+text(pick(m.summary))+'</p>'+action+
    '<button type="button" class="btn secondary saveWide" data-mark="'+m.id+'"></button></div>';
  $('.about').insertAdjacentHTML('beforeend',talk(m));
  updateIcon($('.saveWide'),m);
  dialog.showModal();
  dialog.scrollTop=0;
}
dialog.addEventListener('close',()=>{
  if(pendingRender){
    pendingRender=false;
    const id=$('.saveWide').dataset.mark;
    render();
    const previous=all('.openMod').find(b=>b.dataset.view===id);
    (previous||$('.openMod')||$('#resetList')).focus({preventScroll:true});
  }
});
dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
});
$('[data-close]').onclick=()=>dialog.close();
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-mark],[data-view]');
  if(!b)return;
  if(b.dataset.mark)toggleBookmark(b.dataset.mark);else showDetails(b.dataset.view);
});
for(const b of all('[data-filter]'))b.onclick=()=>{filter=b.dataset.filter;render()};
category.onchange=render;
query.oninput=render;
$('#clear').onclick=()=>{query.value='';render();query.focus()};
$('#searchForm').onsubmit=e=>{
  e.preventDefault();
  query.blur();
  render();
  $('#browse').scrollIntoView({block:'start'});
};
$('#resetList').onclick=()=>{
  const goHome=showSaved&&!saved.size;
  setMode(showSaved&&!goHome);
  if(goHome)location.hash='mod';
  else $('[data-filter="all"]').focus({preventScroll:true});
};
window.addEventListener('storage',e=>{
  if(e.key==='sg-bookmarks'||e.key===null){saved=bookmarks();render();if(dialog.open)updateIcon($('.saveWide'),entries.find(m=>m.id===$('.saveWide').dataset.mark))}
});
const install={
 ios:[['บันทึกลงแอปไฟล์','Save to Files'],['เปิดหน้ามอดใน Safari แตะดาวน์โหลด แล้วเปิดโฟลเดอร์ดาวน์โหลดในแอปไฟล์','Open the mod page in Safari, tap Download, then find the file in your Downloads folder in Files.'],['แตะค้างที่ไฟล์ .mcaddon เลือกแชร์ แล้วเลือก Minecraft รอจนเกมนำเข้าครบ','Touch and hold the .mcaddon file, tap Share, and choose Minecraft. Wait for the add-on to import.']],
 android:[['บันทึกไฟล์มอด','Save the add-on'],['แตะดาวน์โหลดมอด แล้วเข้าโฟลเดอร์ดาวน์โหลดในแอปจัดการไฟล์','Tap Download, then open Downloads in your file manager.'],['แตะไฟล์ .mcaddon แล้วเลือกเปิดด้วย Minecraft รอให้เกมนำเข้าครบ','Tap the .mcaddon file, choose Open with Minecraft and wait for the add-on to import.']],
 windows:[['ดาวน์โหลดไฟล์มอด','Download the add-on'],['คลิกดาวน์โหลดมอด แล้วเปิดโฟลเดอร์ Downloads ใน File Explorer','Click Download, then open Downloads in File Explorer.'],['ดับเบิลคลิกไฟล์ .mcaddon หรือคลิกขวา เลือกเปิดด้วย Minecraft for Windows รอให้นำเข้าครบ','Double-click the .mcaddon file, or right-click and open it with Minecraft for Windows. Wait for the import to finish.']]
};
function steps(){
  const step=install[os];
  const instructions=[
    [step[0],step[1]],
    [['นำเข้า Minecraft','Import into Minecraft'],step[2]],
    [['เปิดใช้ในโลก','Enable the add-on'],['เปิดการตั้งค่าโลก เลือกแพ็กพฤติกรรมและแพ็กทรัพยากรของมอดตามคำแนะนำในหน้ามอด แล้วเข้าเล่น','Open world settings and activate the behavior and resource packs listed on the mod page. Then enter your world.']]
  ];
  $('.steps').innerHTML=instructions.map(([title,desc],i)=>'<li><span class="number" aria-hidden="true">0'+(i+1)+'</span><h3>'+pick(title)+'</h3><p>'+pick(desc)+'</p></li>').join('');
  for(const b of all('[data-os]'))b.setAttribute('aria-pressed',String(b.dataset.os===os));
}
for(const b of all('[data-os]'))b.onclick=()=>{os=b.dataset.os;steps()};
function theme(dark){
  html.dataset.theme=dark?'dark':'light';
  $('meta[name="theme-color"]').content=dark?'#101011':'#f7f6f3';
  $('#theme').setAttribute('aria-pressed',String(dark));
}
$('#theme').onclick=()=>{theme(html.dataset.theme!=='dark');write('theme',html.dataset.theme)};
const menu=$('#menuBtn'),langs=$('#langBtn');
function openMenu(b,open){
  if(b===menu)$('#nav').classList.toggle('open',open);
  else $('#langs').hidden=!open;
  b.setAttribute('aria-expanded',String(open));
}
function closeMenus(){openMenu(langs,false);openMenu(menu,false)}
for(const b of [menu,langs])b.onclick=()=>{
  const open=b.getAttribute('aria-expanded')!=='true';
  closeMenus();openMenu(b,open);
};
for(const b of all('[data-lang]'))b.onclick=()=>{
  language=b.dataset.lang;
  write('language',language);
  translate();
  closeMenus();langs.focus();
};
document.addEventListener('click',e=>{if(!e.target.closest('#menuBtn,#langBtn'))closeMenus()});
document.addEventListener('focusin',e=>{if(!e.target.closest('header'))closeMenus()});
matchMedia('(max-width:880px)').addEventListener('change',closeMenus);
document.addEventListener('keydown',e=>{
  if(document.querySelector("dialog[open]"))return;
  if(e.key==='Escape'){
    if(!$('#langs').hidden)langs.focus();
    if($('#nav').classList.contains('open'))menu.focus();
    closeMenus();
  }else if(e.key==='/'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&e.target!==query&&e.target!==category){
    e.preventDefault();closeMenus();query.focus();query.select();query.scrollIntoView({block:'center'});
  }
});
function translate(){
  html.lang=language;
  document.title=t('คลังมอด Minecraft Bedrock','Minecraft Bedrock Mods')+' | Siegfriedmod2';
  labels.forEach(([el,th,en])=>el.textContent=t(th,en));
  aria.forEach(([el,th,en])=>el.setAttribute('aria-label',t(th,en)));
  $('#langText').textContent=language.toUpperCase();
  all('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===language)));
  query.placeholder=t('ค้นหาชื่อมอดหรือหมวดหมู่','Search mods or categories');
  const previous=category.value;
  category.replaceChildren(new Option(t('ทุกหมวดหมู่','All categories'),''));
  for(const [key,label] of groups)category.add(new Option(pick(label),key));
  category.value=previous;
  steps();render();
}
const nav=all('#nav a');
function activeNav(){
  const atBottom=window.scrollY>0&&innerHeight+window.scrollY>=html.scrollHeight-3;
  const current=atBottom||$('#faq').getBoundingClientRect().top<=110?'#faq':
    $('#how').getBoundingClientRect().top<=110?'#how':showSaved?'#saved':'#mod';
  for(const a of nav)if(a.hash===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
}
let frame;
window.addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;activeNav()})},{passive:true});
window.addEventListener('resize',activeNav);
for(const a of all('a[href="#mod"], a[href="#saved"]')){
  a.addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey)return;
    setMode(a.hash==='#saved');
  });
}
$('#showAvailable').onclick=()=>setMode(false,'available');
window.addEventListener('hashchange',()=>{
  if(location.hash==='#saved'&&!showSaved)setMode(true);
  else if(['#mod','', '#browse'].includes(location.hash)&&showSaved)setMode(false);
  if(location.hash==='#saved')$('#browse').scrollIntoView({block:'start'});
  activeNav();
});
window.addEventListener('pageshow',e=>{
  if(e.persisted){saved=bookmarks();language=read('language')==='en'?'en':'th';theme(read('theme')!=='light');translate()}
});
theme(html.dataset.theme==='dark');
translate();
if(location.hash==='#saved')$('#browse').scrollIntoView({block:'start'});
})();
