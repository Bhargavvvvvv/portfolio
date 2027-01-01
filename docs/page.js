import {soundFX} from './sound.js';
const root=document.documentElement;
root.dataset.scene='loading';
let changeRecord;

const one=selector=>document.querySelector(selector);
const releases=[...document.querySelectorAll('.release')];
const entries=[...document.querySelectorAll('.entry')];
const home=one('.home'),story=one('#story');
const about=one('.intro'),liner=one('.liner'),title=one('#era-title');
const subtitles=['2018 – 2022  /  University of Mumbai','2022 – 2025  /  Infosys + Merkle','2025 – 2027  /  KTH Stockholm','2026 – present  /  SIWI + KTH AI Society','open source','projects'];
let current=null, visible=null, focusOnArrival=false;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const hint=one('.catalog-hint');
const littleRecord=one('.little-record'),postcard=one('#postcard'),back=one('.turn-back');
let turningBack;
function turnCard(open,focus=true){
  if(turningBack){
    turningBack.onfinish=null;
    turningBack.cancel();
  }
  turningBack=null;
  littleRecord.setAttribute('aria-expanded',String(open));
  about.inert=open;
  postcard.inert=!open;
  if(open)postcard.hidden=false;
  if(focus)soundFX('turn',open);
  if(focus)(open?back:littleRecord).focus({preventScroll:true});
  if(open)return;
  if(!focus||reduce.matches){
    postcard.hidden=true;
    return;
  }
  // Keep the paper opaque until it turns edge-on, so the two texts never compete.
  about.animate([{opacity:0},{opacity:1}],{delay:165,duration:115,fill:'backwards',easing:'ease-out'});
  turningBack=postcard.animate([
    {opacity:1,transform:'perspective(75rem) rotateY(0deg) scale(1) rotate(-1.3deg)'},
    {opacity:1,offset:.64},
    {opacity:0,transform:'perspective(75rem) rotateY(-82deg) scale(.72) rotate(-3deg)'}
  ],{duration:205,easing:'ease-in',fill:'forwards'});
  turningBack.onfinish=()=>{postcard.hidden=true;turningBack.cancel();turningBack=null};
}
littleRecord.onclick=()=>turnCard(true);
back.onclick=()=>turnCard(false);

// Wait for the shelf on shorter screens so the one-time peek is visible.
if(!reduce.matches && 'IntersectionObserver' in window){
  const observer=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting || entry.intersectionRatio<.5)return;
    observer.disconnect();
    if(!hint.hidden)releases[0].classList.add('peek');
  },{threshold:.5});
  observer.observe(one('.pack'));
}

function scrollToStage(top){
  if(Math.abs(scrollY-top)>4)window.scrollTo({top,behavior:reduce.matches?'instant':'smooth'});
}

// Swap the notes only after the final requested record has settled.
function showStory(button){
  const catalog=one('#catalog');
  const changesTracklist=visible===projectRelease || button===projectRelease;
  const previousTop=catalog.offsetTop;
  visible=button;
  const era=button?.dataset.era;
  const index=releases.indexOf(button);
  for (const el of releases)el.setAttribute('aria-pressed',String(el===button));
  home.hidden=!button;
  turnCard(false,false);
  about.hidden=!!button;
  liner.hidden=!button;
  entries.forEach((entry,i)=>entry.hidden=index!==i);
  showList(false);
  one('.jump-projects').hidden=button===projectRelease;
  one('.source-links').hidden=era!=='collaboration';
  if(button){
    title.className=button.classList[1];
    title.textContent=button.querySelector('strong').textContent;
    one('.era-type').textContent=subtitles[index];
    one('#tagline').textContent=button.querySelector('.caption span').textContent;
  }
  // The tracklist and the intro can differ in height. Ease the shelf into
  // its new position during the text reveal, after both records have landed.
  const shift=previousTop-catalog.offsetTop;
  if(changesTracklist && shift && !reduce.matches && catalog.animate){
    catalog.animate([{transform:'translateY('+shift+'px)'},{transform:'none'}],
      {duration:520,easing:'cubic-bezier(.22,.72,.26,1)'});
  }
  story.inert=false;
  scrollToStage(0);
  if(focusOnArrival && button===current)(button?title:about.querySelector('h1')).focus({preventScroll:true});
}

function select(button,focusStory=false){
  if(!indexList.hidden)showIndex(false);
  if(current===button){
    if(!story.inert)scrollToStage(0);
    if(button&&focusStory&&visible===button)title.focus({preventScroll:true});
    return;
  }
  // Keep the entire sleeve in frame until the record arrives, even on a
  // short viewport where the intro and the catalog cannot fit together.
  const bottom=one('.pack').getBoundingClientRect().bottom+scrollY;
  scrollToStage(Math.max(0,bottom+12-innerHeight));
  current=button;
  hint.hidden=true;
  focusOnArrival=focusStory;
  if(!changeRecord || root.dataset.scene!=='live')return showStory(button);
  story.inert=true;
  const recover=()=>{
    // If a record canvas cannot be allocated, never leave the story inert.
    changeRecord=null;
    one('.flight').replaceChildren();
    one('.lunar-orbit').hidden=true;
    for(const release of releases)release.classList.remove('selected','lifting');
    showStory(current);
  };
  try{changeRecord(button,showStory,recover)}catch{recover()}
}

home.onclick=e=>select(null,e.detail===0);
releases.forEach((el,i)=>{
  el.onclick=e=>select(el===current?null:el,e.detail===0);
  el.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    const next=releases[(i+(e.key==='ArrowRight'?1:-1)+releases.length)%releases.length];
    next.focus({preventScroll:true});
    select(next);
  };
});
// The index and the sleeves choose the same release. Keep the full-size
// shelf in the layout so a flight always starts at the real jacket.
const indexToggle=one('.index-toggle'),indexList=one('#era-index');
const projectRelease=one('.release.midnights');
const topics=['education','work experience','master’s at KTH','AI work','open source','projects'];
const indexItems=releases.map((release,i)=>{
  const button=document.createElement('button');
  button.className=release.classList[1];
  button.setAttribute('aria-controls','story');
  const cover=release.querySelector('.jacket').cloneNode(true);
  cover.setAttribute('aria-hidden','true');
  const name=document.createElement('span');
  name.textContent=release.querySelector('strong').textContent;
  const topic=document.createElement('em');
  topic.textContent=topics[i];
  button.append(cover,name,topic);
  button.onclick=()=>select(release,true);
  indexList.append(button);
  return button;
});
function showIndex(open){
  indexToggle.setAttribute('aria-expanded',String(open));
  indexList.hidden=!open;
  if(open){
    indexItems.forEach((item,i)=>item.setAttribute('aria-current',String(current===releases[i])));
    indexList.scrollIntoView({block:'nearest',behavior:reduce.matches?'instant':'smooth'});
  }
}
indexToggle.onclick=()=>showIndex(indexList.hidden);
one('.jump-projects').onclick=()=>select(projectRelease,true);
matchMedia('(max-width:980px)').addEventListener('change',()=>showIndex(false));
const stacked=matchMedia('(max-width:820px)');
function arrangeCatalog(){
  const links=one('.lake-links');
  if(stacked.matches)one('.catalog-heading').before(links);
  else one('.catalog-heading').after(links);
}
stacked.onchange=arrangeCatalog;
arrangeCatalog();

// Keep one set of track controls in reading order. Phones alternate between
// the list and the active demo in the same space above the landscape.
const tracklist=one('#tracklist'),trackToggle=one('.track-toggle'),apps=one('.apps');
const items=[...tracklist.querySelectorAll('button')];
const meter=one('.meter');
const panels=items.map(item=>document.getElementById(item.getAttribute('aria-controls')));
const phone=matchMedia('(max-width:680px)');
let track=0;
function showList(open){
  trackToggle.setAttribute('aria-expanded',String(open));
  apps.inert=open;
  tracklist.hidden=visible!==projectRelease || (phone.matches && !open);
}
function arrangeTracks(){
  if(phone.matches)apps.before(tracklist);
  else one('.sleeve-title').append(tracklist);
  showList(false);
}
phone.onchange=arrangeTracks;
arrangeTracks();
trackToggle.onclick=()=>{
  showList(!apps.inert);
  if(apps.inert)items[track].focus({preventScroll:true});
};
function cue(index){
  if(index!==track)soundFX('track');
  track=(index+items.length)%items.length;
  items.forEach((item,i)=>{
    item.setAttribute('aria-pressed',String(i===track));
    panels[i].inert=i!==track;
  });
  items[track].querySelector('em').before(meter);
  const position=one('.track-position');
  position.textContent=items[track].querySelector('span').textContent+' / '+String(items.length).padStart(2,'0');
  one('.track-status').textContent='Project '+(track+1)+' of '+items.length+', '+panels[track].querySelector('h3').textContent.trim();
}
items.forEach((item,i)=>{
  item.onclick=()=>{
    cue(i);
    if(phone.matches){
      showList(false);
      panels[i].querySelector('a').focus({preventScroll:true});
    }
  };
  item.onkeydown=e=>{
    const jump={ArrowDown:i+1,ArrowUp:i-1,Home:0,End:items.length-1}[e.key];
    if(jump===undefined)return;
    e.preventDefault();
    cue(jump);
    items[track].focus();
  };
});
one('.prev-track').onclick=()=>{cue(track-1);showList(false)};
one('.next-track').onclick=()=>{cue(track+1);showList(false)};
cue(0);
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  if(!indexList.hidden){
    showIndex(false);
    indexToggle.focus();
  }else if(apps.inert){
    showList(false);
    trackToggle.focus();
  }else if(about.inert)turnCard(false);
  else if(current)select(null,true);
});

const steps=document.querySelector('.steps');
function check(){
  const left=steps.querySelectorAll('input:not(:checked)').length;
  steps.querySelector('output').textContent=left?left+' of 3 steps left':'All three steps complete';
}
steps.onchange=check;check();

document.querySelectorAll('.apps img').forEach(image=>{
  const report=()=>{
    const note=document.createElement('p');
    note.setAttribute('role','status');
    note.textContent='The preview didn’t load. Open the project using its title above.';
    (image.closest('a')||image).replaceWith(note);
  };
  if(image.complete&&!image.naturalWidth)report();
  else image.addEventListener('error',report,{once:true});
});

// Keep the chapter text usable even if an image or animation module is offline.
// Different URLs let the browser retry a rejected module or a failed image.
async function retry(url,load,firstAttempt=0){
  for(let attempt=firstAttempt;attempt<3;attempt++){
    const src=new URL(url,document.baseURI);
    if(attempt){
      if(!navigator.onLine)await new Promise(resolve=>window.addEventListener('online',resolve,{once:true}));
      await new Promise(resolve=>setTimeout(resolve,attempt===1?450:1500));
      src.searchParams.set('retry',attempt);
    }
    let timer;
    try{
      return await Promise.race([
        load(src.href),
        new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Timed out: '+url)),12000)})
      ]);
    }catch(error){
      if(attempt===2)throw error;
    }finally{clearTimeout(timer)}
  }
}
const moduleFor=path=>retry(path,src=>import(src));
const small=matchMedia('(max-width:760px)').matches;
const artwork=name=>name+(small?'-small':'')+'.webp';
async function decode(src,image=new Image()){
  image.src=src;
  await image.decode();
  return image;
}

// The still is normal HTML and loads before the optional animation. Recover
// it independently, without replacing the responsive source on a resize.
const poster=one('.harbour .poster');
const recoverPoster=()=>{
  const source=one('.harbour source');
  const usePhone=matchMedia(source.media).matches;
  const url=usePhone?source.srcset:poster.src;
  if(url.includes('retry='))return;
  retry(url,decode,1).then(image=>{
    if(usePhone)source.srcset=image.src;
    else poster.src=image.src;
  }).catch(()=>{ /* The canvas can still load independently. */ });
};
poster.addEventListener('error',recoverPoster);
if(poster.complete&&!poster.naturalWidth)recoverPoster();

const sheet=new Image();
retry(artwork('eras'),src=>decode(src,sheet)).then(image=>{
  if(image.src.includes('retry='))root.style.setProperty('--covers','url("'+image.src+'")');
}).catch(()=>{ /* The small preview stays on the sleeves. */ });

async function startLake(){
  const [{startScene},{createShore},range,weather]=await Promise.all([
    moduleFor('backdrop.js?v=15'),moduleFor('shore.js?v=12'),
    retry(artwork('alpenglow'),decode),retry(artwork('sky-and-sail'),decode)
  ]);
  return startScene(createShore,range,weather);
}
const lake=startLake().catch(()=>{
  root.dataset.scene='still';
  return null;
});
Promise.all([lake,moduleFor('record.js?v=19')]).then(([moon,player])=>{
  if(!moon)return;
  player.connect(moon,sheet,visible,select);
  changeRecord=player.changeRecord;
}).catch(()=>{ /* Without a player, selecting a sleeve still opens its story. */ });
