'use strict';
// The site never receives a token. GitHub authenticates writers and confirms publication.
const sgBoard = (() => {
  const repo = 'Siegfriedmod2/siegfriedmod3.github.io';
  const issues = 'https://github.com/'+repo+'/issues';
  const tags = {review:'Review',bug:'Bug',idea:'Idea'};
  const feedURL = page => 'https://api.github.com/repos/'+repo+'/issues?state=all&sort=created&direction=desc&per_page=100&page='+page;
  function permalink(mod) {
    return issues+'?q='+encodeURIComponent('is:issue in:title "'+mod.title+'"');
  }
  function compose(mod,topic,rating,message,receipt){
    const url = new URL(issues+'/new');
    const stars = topic==='review' ? rating : 0;
    const brief = Array.from(message.replace(/\s+/g,' ')).slice(0,54).join('');
    const label = '['+mod.title+'] ['+tags[topic]+']'+(mod.version?' v'+mod.version:'')+(stars?' '+stars+'/5':'');
    url.searchParams.set('title', label+' '+brief);
    // A per-submission marker links the issue to this card even if its title changes.
    url.searchParams.set('body', message+'\n\n<!-- sg-feedback:'+mod.id+':'+topic+':'+stars+':'+receipt+' -->');
    return url.href;
  }
  function parse(row,modIds){
    if(!row || row.pull_request || !Number.isSafeInteger(row.number) || row.number<1 || typeof row.body!=='string') return null;
    const label=/<!-- sg-feedback:([a-z0-9-]+):(review|idea|bug):([0-5]):([a-f0-9]{12}) -->\s*$/;
    const hit=row.body.match(label);
    if(!hit || !modIds.has(hit[1]))return null;
    const message=row.body.slice(0,hit.index).trim();
    if(!message)return null;
    const [,id,topic,rating,receipt]=hit;
    return {id,topic,rating:topic==='review'?Number(rating):0,receipt,number:row.number,
      message:message.slice(0,2000),author:row.user?.login||'GitHub',date:row.created_at,
      url:issues+'/'+row.number,replies:Number(row.comments)||0};
  }
  return {compose,parse,feedURL,permalink};
})();

(() => {
  const mods = new Map(window.SIEGFRIED_MODS.map(m=>[m.id,m]));
  const en = () => document.documentElement.lang==='en';
  const t = (th,eng) => en()?eng:th;
  const ic = key => '<svg aria-hidden="true" class="ic"><use href="#i-'+key+'"/></svg>';
  const box=document.createElement('dialog');
  box.id='feedback';
  box.setAttribute('aria-labelledby','feedbackTitle');
  document.body.append(box);
  const $ = selector=>box.querySelector(selector);
  const all = selector=>Array.from(box.querySelectorAll(selector));
  const topics={review:['รีวิว','Review','star'],bug:['แจ้งบั๊ก','Bug','bug'],idea:['เสนอไอเดีย','Idea','bulb']};
  const subject=type=>t(...topics[type]);
  const prompts={
    review:['รู้สึกยังไงกับมอดนี้? ชอบส่วนไหนเป็นพิเศษ?','What did you think of this mod? What stood out?'],
    bug:['เจอปัญหาอะไร? เกิดตอนไหน? ใช้เครื่องและเวอร์ชันเกมอะไร?','What went wrong? What triggered it? Include your device and game version.'],
    idea:['อยากให้เพิ่มหรือปรับอะไรในมอดนี้?','What would you add or change in this mod?']
  };
  let mod, topic, draft, sent, refreshing=false, refreshedAt=0, nextPage=1, more=false, failure=false;
  const rows=new Map(), memory=new Map(), lastTopic=new Map();
  function key(){return 'sg-draft-2-'+mod.id+'-'+topic}
  function loadDraft(){
    try {
      const stored=JSON.parse(sessionStorage.getItem(key()));
      if(stored && typeof stored.message==='string' && Number.isInteger(stored.rating) && stored.rating>=0 && stored.rating<=5)return stored;
    } catch {}
    return memory.get(key())||{message:'',rating:0};
  }
  function saveDraft(){
    memory.set(key(),draft);
    try {sessionStorage.setItem(key(),JSON.stringify(draft))} catch {}
  }
  function open(item){
    mod=item;
    const title=t('ความคิดเห็น','Comments');
    const hint=t('ต้องลงชื่อเข้าใช้ GitHub ข้อความและชื่อบัญชีจะเป็นสาธารณะเมื่อกดยืนยัน','Sign in to GitHub to confirm. Your message and username will be public.');
    box.innerHTML='<div class="fbHead"><img width="58" height="49" alt="">'+
      '<div><span id="feedbackTitle">'+title+'</span><h2></h2></div>'+
      '<button class="iconBtn" id="shutFeedback" type="button" aria-label="'+t('ปิด','Close')+'" autofocus>'+ic('close')+'</button></div>'+
      '<div class="fbBody"><form id="postFeedback" novalidate>'+
      '<div class="chooseTopic" role="group" aria-label="'+t('ประเภทความคิดเห็น','Feedback type')+'">'+
      Object.keys(topics).map(k=>'<button type="button" data-topic="'+k+'">'+ic(topics[k][2])+subject(k)+'</button>').join('')+'</div>'+
      '<div id="rating" role="group" aria-label="'+t('ให้คะแนน','Rating')+'">'+
      [1,2,3,4,5].map(n=>'<button type="button" data-star="'+n+'" aria-label="'+n+t(' ดาว',' stars')+'">'+ic('star')+'</button>').join('')+
      '<span id="ratingLabel" aria-live="polite"></span></div>'+
      '<label for="opinion" id="question"></label><textarea id="opinion" maxlength="360" rows="3" required aria-describedby="publishHint postState" dir="auto"></textarea>'+
      '<div class="counterLine"><span id="postState" role="status"></span><span id="fbCount"></span></div>'+
      '<p id="publishHint">'+hint+'</p>'+
      '<button class="btn primary" type="submit">'+ic('chat')+t('ไปยืนยันใน GitHub','Confirm on GitHub')+'</button>'+
      '<div id="pending" hidden><p>'+t('ยังต้องกดสร้าง Issue ใน GitHub จากนั้นกลับมารีเฟรชที่นี่','Finish creating the issue on GitHub, then refresh here.')+'</p>'+
      '<a target="_blank" rel="noopener noreferrer">'+t('เปิดอีกครั้ง','Open again')+'</a></div></form>'+
      '<div class="fbTop"><h3>'+t('ความคิดเห็นล่าสุด','Latest comments')+'</h3>'+
      '<button class="iconBtn" id="refreshBoard" aria-label="'+t('รีเฟรชความคิดเห็น','Refresh comments')+'">'+ic('refresh')+'</button></div>'+
      '<div id="feedStatus" aria-live="polite"></div><div id="replies"></div>'+
      '<button id="moreFeedback" type="button" class="textLink" hidden>'+t('โหลดเพิ่มเติม','Load more')+'</button>'+
      '<a class="issueLink" href="'+sgBoard.permalink(mod)+'" target="_blank" rel="noopener noreferrer">'+t('ดูบน GitHub','View on GitHub')+'</a></div>';
    $('.fbHead img').src='./assets/'+mod.id+'.webp?v=forge3';
    $('.fbHead h2').textContent=mod.title+(mod.version?' · v'+mod.version:'');
    $('#shutFeedback').onclick=()=>box.close();
    $('#refreshBoard').onclick=()=>load(true);
    $('#moreFeedback').onclick=()=>load(true,nextPage);
    for(const b of all('[data-topic]'))b.onclick=()=>choose(b.dataset.topic);
    for(const b of all('[data-star]'))b.onclick=()=>{
      draft.rating=draft.rating===+b.dataset.star?0:+b.dataset.star;
      edited();paintStars();
    };
    $('#opinion').oninput=()=>{draft.message=$('#opinion').value;edited()};
    $('#postFeedback').onsubmit=submit;
    choose(lastTopic.get(mod.id)||'review');
    box.showModal();box.scrollTop=0;
    load(false);
  }
  function choose(k){
    topic=k;lastTopic.set(mod.id,k);
    draft=loadDraft();
    for(const tab of all('[data-topic]'))tab.setAttribute('aria-pressed',tab.dataset.topic===k);
    $('#question').textContent=k==='review'&&mod.status==='concept'?t('รู้สึกยังไงกับไอเดียนี้? อยากลองส่วนไหน?','What do you think of this concept? What would you try?'):t(...prompts[k]);
    $('#opinion').value=draft.message;
    $('#rating').hidden=k!=='review';
    $('#postState').textContent='';
    $('#opinion').removeAttribute('aria-invalid');
    paintStars();count();
    $('#pending').hidden=!draft.receipt;
    if(draft.receipt)$('#pending a').href=sgBoard.compose(mod,topic,draft.rating,draft.message.trim(),draft.receipt);
  }
  function paintStars(){
    for(const b of all('[data-star]')){
      b.classList.toggle('lit',+b.dataset.star<=draft.rating);
      b.setAttribute('aria-pressed',+b.dataset.star===draft.rating);
    }
    $('#ratingLabel').textContent=draft.rating ? draft.rating+' / 5' : t('ให้คะแนนได้ตามต้องการ','Optional rating');
  }
  function edited(){
    delete draft.receipt;
    $('#pending').hidden=true;$('#postState').textContent='';
    $('#opinion').removeAttribute('aria-invalid');
    saveDraft();count();
  }
  function count(){$('#fbCount').textContent=$('#opinion').value.length+' / 360'}
  function submit(e){
    e.preventDefault();
    const message=$('#opinion').value.trim();
    if(!message){
      $('#postState').textContent=t('เขียนข้อความก่อนส่ง','Please enter a message.');
      $('#opinion').setAttribute('aria-invalid','true');
      $('#opinion').focus();
      return;
    }
    draft.message=$('#opinion').value;
    draft.receipt ||= Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>n.toString(16).padStart(2,'0')).join('');
    saveDraft();
    const link=$('#pending a');
    link.href=sgBoard.compose(mod,topic,draft.rating,message,draft.receipt);
    $('#pending').hidden=false;$('#postState').textContent='';
    sent=Date.now();
    link.click();
  }
  function updateCounts(){
    if(!refreshedAt)return;
    const counts=new Map();
    for(const item of rows.values())counts.set(item.id,(counts.get(item.id)||0)+1);
    for(const el of document.querySelectorAll('[data-discuss] .nComments')){
      const count=counts.get(el.closest('[data-discuss]').dataset.discuss);
      el.hidden=!count;el.textContent=count?String(count)+(more?'+':''):'';
    }
  }
  window.sgCounts=updateCounts;
  function feed(){
    updateCounts();
    if(!box.open)return;
    const entries=Array.from(rows.values()).filter(item=>item.id===mod.id).sort((a,b)=>b.number-a.number);
    const refresh=$('#refreshBoard'),status=$('#feedStatus'),replies=$('#replies');
    refresh.disabled=refreshing;refresh.setAttribute('aria-busy',String(refreshing));
    $('#moreFeedback').hidden=!more;$('#moreFeedback').disabled=refreshing;
    status.textContent=refreshing ? t('กำลังอ่านจาก GitHub…','Checking GitHub…') :
      failure ? t('โหลดความคิดเห็นไม่ได้ ลองรีเฟรชภายหลังหรือดูบน GitHub','Unable to refresh. Please try later or view on GitHub.') :
      entries.length?'':more?t('ยังไม่พบในชุดนี้ ลองโหลดเพิ่ม','No matches in this batch. Try loading more.'):
      t('ยังไม่มีความคิดเห็นสำหรับมอดนี้','No comments for this mod yet.');
    replies.replaceChildren();
    for(const item of entries){
      if(item.receipt===draft.receipt && item.topic===topic){
        draft={message:'',rating:0};saveDraft();choose(topic);sent=0;
        $('#postState').textContent=t('เผยแพร่ความคิดเห็นแล้ว','Comment published.');
      }
      const card=document.createElement('article');
      const when=new Date(item.date);
      const date=Number.isNaN(when.getTime())?'':when.toLocaleDateString(en()?'en-US':'th-TH',{day:'numeric',month:'short',year:'numeric'});
      const header=document.createElement('div'),name=document.createElement('strong'),tag=document.createElement('span');
      name.textContent='@'+item.author;tag.textContent=subject(item.topic)+(item.rating?' · '+item.rating+'/5':'');
      header.append(name,tag);
      const paragraph=document.createElement('p');
      paragraph.dir='auto';paragraph.textContent=item.message;
      const a=document.createElement('a');
      a.href=item.url;a.target='_blank';a.rel='noopener noreferrer';
      a.textContent=date+' · '+(item.replies?item.replies+t(' คำตอบ',' replies'):t('ตอบกลับ','Reply'))+' '+t('ใน GitHub','on GitHub');
      card.append(header,paragraph,a);replies.append(card);
    }
  }
  async function load(force,page=1){
    if(refreshing || (!force && Date.now()-refreshedAt<45000)){feed();return}
    refreshing=true;failure=false;feed();
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),9500);
    try {
      const response=await fetch(sgBoard.feedURL(page),{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-cache',headers:{Accept:'application/vnd.github+json'}});
      if(!response.ok)throw Error('Feedback response '+response.status);
      const raw=await response.json();
      if(!Array.isArray(raw))throw Error('Invalid response');
      const parsed=raw.map(v=>sgBoard.parse(v,mods)).filter(Boolean);
      if(page===1)rows.clear();
      for(const item of parsed)rows.set(item.number,item);
      more=/rel="next"/.test(response.headers.get('link')||'');
      nextPage=page+1;refreshedAt=Date.now();
    }catch{failure=true}
    finally{refreshing=false;clearTimeout(timer);feed()}
  }
  const back=()=>{
    if(!box.open||document.hidden||!sent||Date.now()-sent<800)return;
    sent=0;
    load(true);
  };
  document.addEventListener('visibilitychange',back);
  window.addEventListener('focus',back);
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-discuss]');if(!b)return;
    const item=mods.get(b.dataset.discuss);
    if(item && !box.open)open(item);
  });
  box.addEventListener('click',e=>{
    if(e.target!==box)return;
    const r=box.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close();
  });
})();
