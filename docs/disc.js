const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

// The outside groove is the most recently merged contribution.
// Give each repository a stable etching based on its name.
const record=$('#merges'), ctx=record.getContext('2d');
const cuts=$('#grooves');
const palette=getComputedStyle(record);
const pearl=palette.getPropertyValue('--pearl').trim();
const saffron=palette.getPropertyValue('--saffron').trim();
const deepRed=palette.getPropertyValue('--deep-red').trim();
let rows=[], chosen=-1;
const repo=url=>new URL(url).pathname.split('/').slice(1,3).join('/');
function drawDisc(){
  if(!ctx)return; // The contribution list also works without a drawing surface.
  const tau=Math.PI*2;
  ctx.clearRect(0,0,1120,1120);
  ctx.save();ctx.translate(560,560);
  function circle(r,style){
    ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.fillStyle=style;ctx.fill();
  }
  circle(542,'#a49e85');circle(540,'#080808');circle(531,'#151411');
  for(let r=177;r<531;r+=3){
    ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.lineWidth=1.5;ctx.strokeStyle='#0007';ctx.stroke();
  }
  const spacing=338/rows.length;
  rows.forEach(([url],i)=>{
    const hash=Array.from(repo(url)).reduce((acc,c)=>(acc*31+c.charCodeAt(0))>>>0,0);
    const base=522-spacing*(i+.5);
    ctx.beginPath();
    for(let n=0;n<=2200;n++){
      const a=tau*n/2200;
      const r=base+spacing*.27*Math.cos(a*(hash%101+42))*Math.sin(a*(3+hash%12)+hash%20);
      ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);
    }
    ctx.lineWidth=i===chosen?4:1.55;
    ctx.strokeStyle=i===chosen?saffron:pearl+'99';
    ctx.stroke();
  });
  circle(177,'#090d0b');circle(165,deepRed);circle(151,saffron);circle(149,deepRed);circle(12,'#131d1a');
  ctx.textAlign='center';ctx.fillStyle=pearl;
  ctx.font='italic 46px '+palette.getPropertyValue('--fell');ctx.fillText('On Repeat',0,-48);
  ctx.font='400 32px '+palette.getPropertyValue('--label-face');ctx.fillText('MERGE '+String(chosen+1).padStart(2,'0'),0,77);
  ctx.restore();
  record.dispatchEvent(new Event('etched'));
}
function selectCut(i,scroll=false){
  if(chosen===i||i<0||i>=rows.length)return;
  chosen=i;
  [...cuts.children].forEach((item,n)=>{
    item.classList.toggle('active',n===i);
    item.querySelector('button').setAttribute('aria-pressed',String(n===i));
  });
  if(scroll){
    const row=cuts.children[i];
    cuts.scrollTop=cuts.scrollTop+row.getBoundingClientRect().top-cuts.getBoundingClientRect().top-(cuts.clientHeight-row.offsetHeight)/2;
  }
  drawDisc();
}
function inspect(e){
  if(source.hidden||!rows.length||(e.type==='pointermove'&&e.buttons))return;
  const pos=record.parentElement.getBoundingClientRect();
  const radius=Math.hypot((e.clientX-pos.left)/pos.width-.5,(e.clientY-pos.top)/pos.height-.5)*1120;
  selectCut(Math.floor((522-radius)*rows.length/338),true);
}
const moon=$('.lunar-control');
moon.onpointermove=moon.onpointerdown=inspect;
function populate(data){
  rows=data;chosen=-1;cuts.replaceChildren();

  rows.forEach(([href,title,date,stars],i)=>{
    const item=document.createElement('div');
    item.className='cut';
    item.innerHTML='<button><i></i><span><b></b></span></button><a target="_blank" rel="noopener"><svg><use href="#out"/></svg></a>';
    const link=item.querySelector('a');
    link.href=href;
    link.setAttribute('aria-label','Open '+repo(href)+' #'+href.split('/').pop()+' on GitHub');
    item.querySelector('i').textContent=String(i+1).padStart(2,'0');
    item.querySelector('b').textContent=repo(href)+' · #'+href.split('/').pop();
    item.querySelector('span').append(title);
    item.title='Merged '+date.slice(0,10);
    if(stars!=null)item.title+=' · '+stars.toLocaleString('en-US')+' stars on GitHub';
    const button=item.querySelector('button');
    button.setAttribute('aria-label','Select groove '+(i+1)+' for '+repo(href)+' · '+title);
    button.onclick=button.onfocus=()=>selectCut(i);
    item.onpointerenter=()=>selectCut(i);
    cuts.append(item);
  });
  selectCut(0);
}
const source=$('.pressing'),retry=$('#retry');
function status(state,text,canRetry=false){
  source.dataset.state=state;
  record.toggleAttribute('data-pressed',rows.length>0);
  record.dispatchEvent(new Event('etched'));
  $('#count').textContent=text;
  cuts.setAttribute('aria-busy',String(state==='loading'||state==='refreshing'));
  retry.hidden=!canRetry;
}
function total(){
  const n=new Set(rows.map(r=>repo(r[0]))).size;
  return rows.length+' merged pull request'+(rows.length===1?'':'s')+' across '+n+(n===1?' repository.':' repositories.');
}
async function load(url,timeout){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),timeout);
  try{
    const response=await fetch(url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
    if(!response.ok)throw Error('Request failed');
    return await response.json();
  }finally{clearTimeout(timer)}
}
function valid(data){
  return Array.isArray(data)&&data.every(entry=>Array.isArray(entry)&&(entry.length===3||
    (entry.length===4&&Number.isSafeInteger(entry[3])&&entry[3]>=0))&&
    /^https:\/\/github\.com\/(?!Bhargavvvvvv\/)[^/]+\/[^/]+\/pull\/\d+$/i.test(entry[0])&&
    typeof entry[1]==='string'&&typeof entry[2]==='string');
}
async function press(){
  status(rows.length?'refreshing':'loading','Checking GitHub for merged pull requests…');
  if(!rows.length){
    try{
      const saved=await load('pressing.json',3000);
      if(valid(saved)&&saved.length){
        populate(saved);
        status('refreshing',total()+' Checking for updates…');
      }
    }catch{ /* A GitHub response can populate the page independently. */ }
  }
  try{
    const params=new URLSearchParams({q:'author:Bhargavvvvvv is:pr is:merged is:public -user:Bhargavvvvvv',per_page:100});
    const result=await load('https://api.github.com/search/issues?'+params,8000);
    if(!Array.isArray(result.items)||result.incomplete_results||result.total_count!==result.items.length)throw Error('Incomplete response');
    const fresh=result.items.map(i=>[i.html_url,i.title,i.pull_request.merged_at]).sort((a,b)=>b[2].localeCompare(a[2]));
    if(!valid(fresh))throw Error('Invalid data');
    const stars=new Map(rows.map(([url,,,count])=>[repo(url),count]));
    for(const entry of fresh){
      const count=stars.get(repo(entry[0]));
      if(count!=null)entry.push(count);
    }
    if(!fresh.length){
      rows=[];chosen=-1;
      status('empty','My contributions to other repositories will appear here after they merge. You can follow my work on GitHub.');
      return;
    }
    if(JSON.stringify(fresh)!==JSON.stringify(rows))populate(fresh);
    status('success',total());
  }catch{
    if(rows.length)status('saved',total()+' GitHub didn’t refresh. Showing the saved copy.',true);
    else status('error','I couldn’t load the record. Check your connection and retry, or visit my GitHub profile.',true);
  }
}
retry.onclick=press;
document.fonts.ready.then(()=>{if(rows.length)drawDisc()});
press();
// Generate three small, overlapping sample recordings from one deterministic signal.
let seed = 1984;
const signal = Array.from({length:240}, (_,t) => {
  seed = seed * 16807 % 2147483647;
  return (seed/2147483647 - .5) * (8 + 22 * Math.sin(t*.068)**4);
});
const clips = [signal.slice(0,200),signal.slice(36,214),signal.slice(74)];
const waves = clips.map((samples,i) => {
  const shape = document.createElementNS('http://www.w3.org/2000/svg','path');
  shape.setAttribute('d',samples.map((v,t) => {
    const a = Math.abs(v)+.42;
    return 'M'+t+' '+(15-a)+'h.84v'+2*a+'h-.84Z';
  }).join(''));
  document.querySelectorAll('.tracks svg')[i].append(shape);
  return shape;
});

// Use a direct correlation on the miniature sample, with a fixed comparison window.
function estimateLag(samples) {
  let best = -Infinity, lag = 0;
  for(let offset=0;offset<=240-samples.length;offset++) {
    let score = 0;
    for(let i=0;i<100;i++) score += samples[i]*clips[0][i+offset];
    if(score>best) { best=score; lag=offset; }
  }
  return lag;
}
function demo(selector, action) {
  const el=document.querySelector(selector);
  const button=el.querySelector('button');
  const label=button.textContent;
  const output=el.querySelector('output');
  const original=output.textContent;
  let applied=false;
  button.disabled=false;
  button.addEventListener('click', () => {
    applied=!applied;
    const result=action(applied);
    output.textContent=applied?result:original;
    button.textContent=applied?'Reset demo':label;
  });
}
demo('.audio', active => {
  waves.forEach((shape,i)=>{
    const lag = active ? estimateLag(clips[i]) : 0;
    shape.style.transform='translateX('+lag+'px)';
  });
  return '3 tracks aligned';
});
const logs=document.querySelector('.logs pre');
const example=logs.innerHTML;
demo('.logs', active => {
  if(!active) { logs.innerHTML=example; return; }
  const lines=logs.textContent.split('\n');
  const [request, id]=lines[1].split(/\s+id=/);
  const error=lines.find(line=>line.startsWith('['+id+']'));
  const email=lines[2].replace(/=.*/, '=[redacted]');
  logs.textContent=['Support ticket #'+id,'',request,error,email].join('\n');
  return '1 email redacted';
});
