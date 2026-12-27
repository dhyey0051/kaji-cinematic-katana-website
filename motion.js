'use strict';
const stage=document.getElementById('stage'),idle=document.getElementById('idle'),journey=document.getElementById('journey'),title=document.querySelector('#name span'),status=document.getElementById('status'),hint=document.getElementById('hint'),progress=document.getElementById('progress'),resume=document.getElementById('resume');
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));let state='idle',target=0,visual=0,last=null,queued=0,epoch=0;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function fit(){title.style.setProperty('--fit','1');let w=document.querySelector('#name').clientWidth;let raw=title.offsetWidth;if(raw)title.style.setProperty('--fit',(w/raw).toFixed(4))}
document.fonts?.ready.then(fit);document.fonts?.addEventListener('loadingdone',fit);window.addEventListener('resize',fit);fit();
// Download same-origin files in full so playback/seeking does not rely on host byte-range support.
let mediaReady=false;let switchLock=false;const blobCache=new Map();
async function mediaURL(path){if(blobCache.has(path))return blobCache.get(path);const job=(async()=>{try{
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),11000);let response,blob;try{response=await fetch(path,{credentials:'same-origin',cache:'force-cache',signal:controller.signal});if(!response.ok)throw Error('HTTP '+response.status);blob=await response.blob()}finally{clearTimeout(timer)}
    if(blob.size<100000 || /text\/html/i.test(blob.type))throw Error('Unexpected media response');
    return URL.createObjectURL(new Blob([blob],{type:'video/mp4'}));
  }catch(err){blobCache.delete(path);return path}})();blobCache.set(path,job);return job}
async function loadFilm(el){const path=el.dataset.src,url=await mediaURL(path);if(el.dataset.src!==path)return;el.src=url;el.load()}
function loop(){idle.muted=true;idle.defaultMuted=true;idle.play().then(()=>{resume.hidden=true;status.textContent='Living opening · scroll to explore'}).catch(()=>{resume.hidden=false;status.textContent='Tap Start motion to play the footage'})}
idle.addEventListener('error',()=>{status.textContent='Opening video failed to load · refresh to retry';resume.hidden=false});
journey.addEventListener('error',()=>{status.textContent='Camera footage failed to load · refresh to retry'});
let idleLoad=loadFilm(idle).then(()=>{mediaReady=true;if(idle.dataset.src!=='assets/idle-v2.mp4'||switchLock)return;if(!reduce)loop();else resume.hidden=false});
let journeyLoad=loadFilm(journey);
resume.addEventListener('click',()=>{if(!mediaReady){location.reload();return}loop()});

const story=document.querySelector('#story'),storyTitle=document.querySelector('#story-title'),storyKicker=document.querySelector('#story-kicker'),storyDesc=document.querySelector('#story-desc');
// Timecodes use journey-v2, beginning at source frame 190. Camera / blade positions verified in contact sheet.
const fireBeats=[
 {at:1.55,jp:'鍔',en:'The guard',label:'01  /  Tsuba',desc:'The openwork guard catches the firelight in gold.',placement:'low'},
 {at:4.5,jp:'刃文',en:'The blade pattern',label:'02  /  Hamon',desc:'A pale, undulating line follows the steel toward its edge.',placement:'low'},
 {at:8.0,jp:'切先',en:'The point',label:'03  /  Kissaki',desc:'The blade changes angle and narrows to one clean point.',placement:'high'},
 {at:18.9,jp:'鞘',en:'The scabbard',label:'04  /  Saya',desc:'Crimson and gold flame motifs wrap the dark sheath. The fire is carried home.',placement:'low'},
 {at:28,jp:'',en:'',label:'',desc:''}
];
const endBeat={at:28,jp:'',en:'',label:'',desc:''};
function part(at,jp,en,label,desc,placement){return {at,jp,en,label,desc,placement}}
const profiles={
 fire:{name:'KAGERŌ',jp:'陽炎',label:'01 / KAGERŌ · FIRE',ink:'#faeed5',detail:'#f4e5d0',accent:'#e0b78b',idle:'assets/idle-v2.mp4',journey:'assets/journey-v2.mp4',poster:'assets/opening-poster.jpg',beats:fireBeats},
 water:{name:'SHIOSAI',jp:'潮騒',label:'02 / SHIOSAI · WATER',ink:'#e9f5fc',detail:'#dfedf5',accent:'#abd3eb',idle:'assets/water/idle.mp4',journey:'assets/water/journey.mp4',poster:'assets/water/opening-poster.jpg',beats:[
 part(.7,'鍔','The guard','01  /  Tsuba','Silver wave-scrolls encircle the navy grip.','low'),
 part(4.5,'刃文','The blade pattern','02  /  Hamon','The pale wave line follows the polished steel.','low'),
 part(8,'切先','The point','03  /  Kissaki','The sweeping edge tapers to a precise point.','high'),
 part(18.8,'鞘','The scabbard','04  /  Saya','Cresting white waves follow the midnight-blue sheath.','low'),endBeat]},
 earth:{name:'IWA',jp:'岩',label:'03 / IWA · EARTH',ink:'#eae3c8',detail:'#f0e9d7',accent:'#c5b989',idle:'assets/earth/idle.mp4',journey:'assets/earth/journey.mp4',poster:'assets/earth/opening-poster.jpg',beats:[
 part(.5,'鍔','The guard','01  /  Tsuba','Bronze ridges rise like mountain peaks around the green grip.','low'),
 part(4.5,'刃文','The blade pattern','02  /  Hamon','A pale wave traces the steel, echoing a mountain ridge.','low'),
 part(8,'切先','The point','03  /  Kissaki','The curved steel tapers to one clear point.','high'),
 part(18.75,'鞘','The scabbard','04  /  Saya','Bronze mountain forms decorate the deep green sheath.','low'),endBeat]},
 wind:{name:'HAYATE',jp:'疾風',label:'04 / HAYATE · WIND',ink:'#412b21',detail:'#2c211c',accent:'#654237',idle:'assets/wind/idle.mp4',journey:'assets/wind/journey.mp4',poster:'assets/wind/opening-poster.jpg',beats:[
 part(.58,'鍔','The guard','01  /  Tsuba','Openwork circles frame a fine silver rim.','low'),
 part(4.5,'刃文','The blade pattern','02  /  Hamon','A soft wave runs through the polished steel.','low'),
 part(8,'切先','The point','03  /  Kissaki','A crisp bevel meets the finely curved edge.','high'),
 part(19.0,'鞘','The scabbard','04  /  Saya','An ivory sheath, tied with pale cord, echoes the petals drifting past.','low'),endBeat]}
};
let currentSword='fire',beats=profiles.fire.beats;
stage.dataset.element='fire';
let currentBeat=-1,nextBeat=0,playing=false,rollingToken=0,lastWheel=0,wheelSum=0,lastTouchY=null,rewinding=false,requireFreshWheel=false;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function maxTime(){return Number.isFinite(journey.duration)?Math.max(0,journey.duration-.05):28}
function readyFrame(){return new Promise((ok,fail)=>{if(journey.readyState>=2&&!journey.seeking)ok();else{let timeout=setTimeout(()=>fail(Error('Video not ready')),20000);const done=()=>{if(journey.readyState>=2&&!journey.seeking){clearTimeout(timeout);ok()}};journey.addEventListener('loadeddata',done,{once:true});journey.addEventListener('seeked',done,{once:true});journey.addEventListener('error',()=>{clearTimeout(timeout);fail(Error('Video error'))},{once:true})}})}
function hideStory(){rollingToken++;story.classList.remove('visible','settled');story.classList.add('leaving')}
async function revealStory(i){const b=beats[i];if(!b||!b.jp)return;const token=++rollingToken;story.classList.remove('leaving','settled');story.dataset.placement=b.placement||'high';storyKicker.textContent=b.label;storyTitle.dataset.jp='true';storyTitle.textContent=b.jp;storyDesc.textContent=b.desc;story.classList.add('visible');
 if(reduce){storyTitle.textContent=b.en;storyTitle.dataset.jp='false';story.classList.add('settled');return}
 await wait(950);if(token!==rollingToken)return;
 storyTitle.dataset.jp='false';
 const target=Array.from(b.en),source=Array.from(b.jp),glyphs='火炎陽影風剣鋼静力光一二三四五六七八九零';
 for(let step=0;step<21;step++){if(token!==rollingToken)return;storyTitle.replaceChildren();let word=document.createElement('span');word.style.whiteSpace='nowrap';word.style.display='inline-block';storyTitle.append(word);target.forEach((ch,j)=>{if(ch===' '){storyTitle.append(document.createTextNode(' '));word=document.createElement('span');word.style.whiteSpace='nowrap';word.style.display='inline-block';storyTitle.append(word);return}const span=document.createElement('span');const fixed=step>=Math.floor(j*19/Math.max(1,target.length-1));span.className=fixed?'':'glyph';span.textContent=ch===' '?' ':fixed?ch:step<4&&source[j%source.length]?source[(j+step)%source.length]:glyphs[(j*7+step*3)%glyphs.length];word.append(span)});await wait(45)}
 if(token!==rollingToken)return;storyTitle.textContent=b.en;story.classList.add('settled')
}
async function playTo(i){if(playing||rewinding||i>=beats.length)return;nextBeat=i;hideStory();playing=true;status.textContent='A journey through the blade';hint.textContent='SCROLL UP TO REWIND';
 try{await journey.play()}catch(e){playing=false;status.textContent='Could not start camera motion · scroll again'}
}
async function engage(){if(state!=='idle')return;state='engaging';const stamp=++epoch;stage.classList.add('engaging');document.querySelector('.themes').inert=true;status.textContent='Camera movement starting…';try{await journeyLoad;await readyFrame();if(stamp!==epoch)return;journey.pause();journey.currentTime=0;await new Promise(r=>{if(!journey.seeking)r();else journey.addEventListener('seeked',r,{once:true})});if(stamp!==epoch)return;
 await wait(220);if(stamp!==epoch)return;stage.classList.add('active');stage.classList.remove('engaging');state='active';currentBeat=-1;nextBeat=0;setTimeout(()=>{if(stamp===epoch&&state==='active')idle.pause()},200);playTo(0)
 }catch(e){state='idle';stage.classList.remove('engaging','active');document.querySelector('.themes').inert=false;status.textContent='Camera film not ready · try scrolling again';if(mediaReady)loop()}}
function reset(){++epoch;playing=false;rewinding=false;hideStory();state='idle';currentBeat=-1;nextBeat=0;journey.pause();journey.currentTime=0;stage.classList.remove('active','engaging');document.querySelector('.themes').inert=false;progress.style.width='0';hint.textContent='SCROLL TO EXPLORE';loop()}
async function rewind(){if(state==='idle')return;if(state==='engaging'){reset();return}if(rewinding)return;playing=false;journey.pause();hideStory();let i=Math.max(-1,beats.findLastIndex(b=>b.at < journey.currentTime-.45));if(i<0){reset();return}rewinding=true;const start=journey.currentTime,end=beats[i].at,t0=performance.now(),stamp=epoch;await new Promise(resolve=>{function step(now){if(stamp!==epoch||!rewinding){resolve();return}let u=Math.min(1,(now-t0)/900),v=start+(end-start)*(u*u*(3-2*u));if(!journey.seeking||u===1)journey.currentTime=v;if(u<1)requestAnimationFrame(step);else resolve()}requestAnimationFrame(step)});if(stamp!==epoch)return;rewinding=false;currentBeat=i;nextBeat=i+1;revealStory(i);hint.textContent='SCROLL TO CONTINUE';status.textContent='Take a moment · scroll to continue'}
function intent(dir){if(switchLock||state==='engaging')return;if(dir<0){rewind();return}if(state==='idle'){engage();return}if(!playing&&!rewinding&&currentBeat<beats.length-1)playTo(currentBeat+1)}
// Mouse position has no navigation effect. Only a deliberate wheel gesture, keyboard or touch swipe triggers a chapter.
window.addEventListener('wheel',e=>{e.preventDefault();const now=performance.now(),delta=e.deltaY*(e.deltaMode===1?28:e.deltaMode===2?stage.clientHeight:1);if(now-lastWheel>300){wheelSum=0;requireFreshWheel=false}lastWheel=now;if(requireFreshWheel)return;wheelSum+=delta;if(Math.abs(wheelSum)>30){const dir=Math.sign(wheelSum);wheelSum=0;if(!playing||dir<0)intent(dir)}},{passive:false});
stage.addEventListener('touchstart',e=>{lastTouchY=e.touches[0].clientY},{passive:true});
stage.addEventListener('touchend',e=>{if(lastTouchY===null)return;const delta=lastTouchY-e.changedTouches[0].clientY;lastTouchY=null;if(Math.abs(delta)>35)intent(Math.sign(delta))},{passive:true});
window.addEventListener('keydown',e=>{if(['ArrowDown','PageDown','ArrowUp','PageUp','Home'].includes(e.key)){e.preventDefault();if(e.key==='Home')reset();else intent(['ArrowDown','PageDown'].includes(e.key)?1:-1)}});
function tick(){if(state==='active'){if(playing&&journey.currentTime>=Math.min(maxTime(),beats[nextBeat].at)-.035){journey.pause();currentBeat=nextBeat;playing=false;wheelSum=0;requireFreshWheel=true;revealStory(currentBeat);hint.textContent=currentBeat===beats.length-1?'THE FOUR ELEMENTS':'SCROLL TO CONTINUE';status.textContent=currentBeat===beats.length-1?'Scroll up to revisit the journey':'Take a moment · scroll to continue'}progress.style.width=(100*journey.currentTime/maxTime()).toFixed(2)+'%'}stage.dataset.state=state;stage.dataset.actualTime=journey.currentTime.toFixed(3);stage.dataset.chapter=currentBeat;requestAnimationFrame(tick)}
requestAnimationFrame(tick);

function whenFrame(el){return new Promise((ok,fail)=>{if(el.readyState>=2)return ok();const timer=setTimeout(()=>fail(Error('Video timed out')),20000);el.addEventListener('loadeddata',()=>{clearTimeout(timer);ok()},{once:true});el.addEventListener('error',()=>{clearTimeout(timer);fail(Error('Video unavailable'))},{once:true})})}
function setTheme(key){const p=profiles[key];currentSword=key;beats=p.beats;stage.dataset.element=key;stage.style.setProperty('--ink',p.ink);stage.style.setProperty('--detail',p.detail);stage.style.setProperty('--accent',p.accent);title.textContent=p.name;document.querySelector('#jp-name').textContent=p.jp;document.querySelector('#sword-label').textContent=p.label;document.querySelectorAll('[data-sword]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sword===key)));fit()}
async function selectSword(key){if(state!=='idle'||switchLock||key===currentSword||!profiles[key])return;switchLock=true;const p=profiles[key];document.querySelectorAll('[data-sword]').forEach(b=>b.disabled=true);status.textContent='Preparing '+p.name.toLowerCase()+'…';Array.from(document.querySelectorAll('[data-sword]')).find(b=>b.dataset.sword===key)?.setAttribute('aria-busy','true');const overlay=document.createElement('div');overlay.className='theme-overlay';overlay.style.setProperty('--incoming-ink',p.ink);
 const incoming=document.createElement('video');incoming.muted=true;incoming.defaultMuted=true;incoming.playsInline=true;incoming.loop=true;incoming.preload='auto';incoming.poster=p.poster;overlay.append(incoming);
 const mask=document.createElement('div');mask.className='title-mask';const heading=document.createElement('h1');heading.className='title';const span=document.createElement('span');span.textContent=p.name;heading.append(span);mask.append(heading);overlay.append(mask);stage.append(overlay);
 try{const url=await mediaURL(p.idle);incoming.src=url;incoming.load();await whenFrame(incoming);await incoming.play();const journeyPrep=mediaURL(p.journey);
 span.style.setProperty('--fit','1');if(span.offsetWidth)span.style.setProperty('--fit',(heading.clientWidth/span.offsetWidth).toFixed(4));
 playing=false;rewinding=false;journey.pause();hideStory();++epoch;
 if(typeof elementalTransition==='function'){await elementalTransition(overlay,key,stage);overlay.style.clipPath='inset(0)';overlay.style.webkitClipPath='inset(0)'}else{overlay.style.transition='clip-path .75s ease';overlay.style.clipPath='inset(0 0 0 0)';await wait(800)}
 idle.pause();idle.dataset.src=p.idle;idle.src=url;idle.poster=p.poster;idle.load();journey.dataset.src=p.journey;journeyLoad=journeyPrep.then(jurl=>{if(journey.dataset.src!==p.journey)return;journey.src=jurl;journey.load()});await whenFrame(idle);idle.currentTime=incoming.currentTime%idle.duration;setTheme(key);state='idle';currentBeat=-1;nextBeat=0;stage.classList.remove('active','engaging');document.querySelector('.themes').inert=false;progress.style.width='0';hint.textContent='SCROLL TO EXPLORE';await idle.play();await wait(120);overlay.remove();loop()
 }catch(e){overlay.remove();status.textContent='Could not switch swords · try again';if(state==='idle')loop()}finally{switchLock=false;document.querySelectorAll('[data-sword]').forEach(b=>{b.disabled=false;b.removeAttribute('aria-busy')})}
}
document.querySelectorAll('[data-sword]').forEach(b=>{b.addEventListener('click',()=>selectSword(b.dataset.sword));b.addEventListener('pointerenter',()=>{let p=profiles[b.dataset.sword];if(p)mediaURL(p.idle)})});
// Prewarm small idle films only, never wait for a previous journey before switching.
idleLoad.then(async()=>{for(const k of ['water','earth','wind']){if(!switchLock)await mediaURL(profiles[k].idle);else await wait(125)}});
