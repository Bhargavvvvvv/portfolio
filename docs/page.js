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
  visible=button;
  const era=button?.dataset.era;
  const index=releases.indexOf(button);
  for (const el of releases)el.setAttribute('aria-pressed',String(el===button));
  home.hidden=!button;
  about.hidden=!!button;
  liner.hidden=!button;
  entries.forEach((entry,i)=>entry.hidden=index!==i);
  one('.choices').hidden=era!=='midnights';
  one('.source-links').hidden=era!=='collaboration';
  if(button){
    title.className=button.classList[1];
    title.textContent=button.querySelector('strong').textContent;
    one('.era-type').textContent=subtitles[index];
    one('#tagline').textContent=button.querySelector('.caption span').textContent;
  }
  story.inert=false;
  scrollToStage(0);
  if(focusOnArrival && button===current)(button?title:about.querySelector('h1')).focus({preventScroll:true});
}

function select(button,focusStory=false){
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
  changeRecord(button,showStory).catch(()=>{
    // If a record canvas cannot be allocated, never leave the story inert.
    changeRecord=null;
    one('.flight').replaceChildren();
    one('.lunar-orbit').hidden=true;
    for(const release of releases)release.classList.remove('selected','lifting');
    showStory(current);
  });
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
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && current)select(null,true);
});

const items=document.querySelectorAll('.choices button');
items.forEach(item=>{
  item.setAttribute('aria-label','Show '+document.querySelector('#'+item.getAttribute('aria-controls')+' h3').textContent.trim());
  item.onclick=()=>{
    items.forEach(tab=>{
      tab.setAttribute('aria-pressed',String(tab===item));
      document.getElementById(tab.getAttribute('aria-controls')).hidden=tab!==item;
    });
  };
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
    moduleFor('backdrop.js?v=8'),moduleFor('shore.js?v=7'),
    retry(artwork('alpenglow'),decode),retry(artwork('sky-and-sail'),decode)
  ]);
  return startScene(createShore,range,weather);
}
const lake=startLake().catch(()=>{
  root.dataset.scene='still';
  return null;
});
Promise.all([lake,moduleFor('record.js?v=12')]).then(([moon,player])=>{
  if(!moon)return;
  player.connect(moon,sheet,visible);
  changeRecord=player.changeRecord;
}).catch(()=>{ /* Without a player, selecting a sleeve still opens its story. */ });
