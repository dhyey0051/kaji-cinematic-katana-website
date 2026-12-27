/* KAJI v7: a rising, folded elemental wave reveals actual incoming footage.
   Full motion is generated procedurally; no reference image pixels. */
(() => {
'use strict';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const mix=(a,b,t)=>a+(b-a)*t;
const rgb=(c,a=1)=>'rgba('+c.join(',')+','+clamp(a)+')';
const seedRandom=seed=>{let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}};
const styles={
 fire:{duration:1100,light:[255,246,187],mid:[255,137,39],dark:[116,24,4],rough:1.14},
 water:{duration:1180,light:[232,254,255],mid:[27,142,218],dark:[8,44,87],rough:.85},
 earth:{duration:1220,light:[185,168,106],mid:[89,110,45],dark:[44,44,16],rough:1.45},
 wind:{duration:1160,light:[255,246,235],mid:[235,180,191],dark:[165,107,124],rough:.38}
};
const aliases={kagero:'fire','kagerō':'fire',shiosai:'water',iwa:'earth',hayate:'wind',white:'wind'};
function elementalTransition(overlay,element,stage){
 return new Promise(resolve=>{
  if(!overlay||!stage){resolve();return}
  const key=String(element?.element||element?.id||element||'fire').toLowerCase();
  const type=styles[key]?key:(aliases[key]||'fire'), T=styles[type];
  const old={clip:overlay.style.clipPath,webkit:overlay.style.webkitClipPath,will:overlay.style.willChange};
  overlay.style.opacity='1';overlay.style.visibility='visible';overlay.style.willChange='clip-path';
  const cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');Object.assign(cv.style,{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none',zIndex:999});stage.append(cv);
  const ctx=cv.getContext('2d'), rng=seedRandom(14403+type.charCodeAt(0));
  const finish=()=>{cv.remove();overlay.style.clipPath=old.clip;overlay.style.webkitClipPath=old.webkit;overlay.style.willChange=old.will;resolve()};
  if(!ctx||matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return}
  // Irregular horizontal wave: its two main folds reference physical wave movement,
  // not a diagonal polygon. Left rises first, central trough, second crest, right trails.
  const fold=(x,q,t)=>{
    const a=Math.exp(-Math.pow((x-(.36+.037*Math.sin(t*4.7)))/.155,2));
    const b=Math.exp(-Math.pow((x-(.70-.026*Math.sin(t*5.3)))/.135,2));
    const c=Math.exp(-Math.pow((x-.94)/.19,2));
    const envelope=Math.pow(Math.sin(Math.PI*q),.66);
    let large=.28*a-.125*b+.10*c+.127*x-.035*Math.sin(12*x+t*3.3);
    let small=(Math.sin(x*37.1+t*6.3)*.011+Math.sin(x*78.4-t*11.4)*.007+Math.sin(x*157.7+t*16)*.004+Math.sin(x*307-t*18)*.0014)*T.rough;
    if(type==='earth')small+=.011*(Math.abs(Math.sin(88*x+t*4))-.5)+.006*(Math.abs(Math.sin(151*x-t*8))-.5);
    return 1.12-1.60*q+envelope*(large+small);
  };
  const bits=Array.from({length:type==='fire'?142:type==='water'?116:type==='earth'?82:70},()=>({x:rng(),phase:rng(),size:.32+rng()*1.62,speed:.6+rng()*1.7,angle:rng()*6.28,spin:(rng()-.5)*8,life:.20+rng()*.33,spread:rng(),hue:rng()}));
  const rocks=Array.from({length:144},(_,i)=>({x:(i+rng()*.7)/144,r:.36+rng()*1.1,y:rng(),shade:rng(),rot:rng()*6.28,shape:Array.from({length:7},()=>.61+rng()*.43)}));
  const ripples=Array.from({length:64},(_,i)=>({x:(i+rng())/64,k:rng(),s:rng(),a:rng()}));
  let start=null;
  function frame(ts){
    if(!overlay.isConnected||!stage.isConnected){finish();return}
    if(start===null)start=ts;
    const p=clamp((ts-start)/T.duration),q=p*p*(3-2*p),t=p*1.04;
    const W=stage.clientWidth,H=stage.clientHeight,dp=Math.min(2,devicePixelRatio||1);
    if(!W||!H){finish();return}
    if(cv.width!==Math.round(W*dp)||cv.height!==Math.round(H*dp)){cv.width=Math.round(W*dp);cv.height=Math.round(H*dp)}
    ctx.setTransform(dp,0,0,dp,0,0);ctx.clearRect(0,0,W,H);
    const base=Math.max(1.3,H*.0073),env=Math.pow(Math.sin(Math.PI*p),.34),n=180,pts=[],poly=[];
    const Y=x=>fold(x,q,t)*H;
    for(let i=0;i<=n;i++){const x=i/n,y=Y(x);pts.push([x*W,y]);poly.push((x*100).toFixed(3)+'% '+(clamp(y/H)*100).toFixed(3)+'%')}
    poly.push('100% 100%','0% 100%');
    overlay.style.clipPath='polygon('+poly.join(',')+')';overlay.style.webkitClipPath=overlay.style.clipPath;
    function trace(width,col,delta=0){ctx.beginPath();pts.forEach(([x,y],i)=>{const dy=typeof delta==='function'?delta(x/W):delta;i?ctx.lineTo(x,y+dy):ctx.moveTo(x,y+dy)});ctx.strokeStyle=col;ctx.lineWidth=Math.max(.2,width);ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke()}
    function band(top,bottom,fill){ctx.beginPath();pts.forEach(([x,y],i)=>{const d=typeof top==='function'?top(x/W):top;i?ctx.lineTo(x,y+d):ctx.moveTo(x,y+d)});for(let i=pts.length-1;i>=0;i--){let[x,y]=pts[i];const d=typeof bottom==='function'?bottom(x/W):bottom;ctx.lineTo(x,y+d)}ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
    // Soft, local shadows/underlighting tie the crest into the old and new images.
    ctx.save();ctx.globalCompositeOperation='source-over';
    if(type==='fire'){
      ctx.globalCompositeOperation='screen';
      trace(base*9,rgb(T.dark,.14*env));trace(base*5.2,rgb(T.mid,.18*env));trace(base*2.5,rgb(T.mid,.57*env));
      for(let j=0;j<96;j++){
        const x=(j+.5)/96,X=x*W,y=Y(x),s=Math.sin(j*1.83-p*15.4),len=base*(1.2+5.1*Math.pow(Math.max(0,Math.sin(j*2.2+p*25.4)),2)),wid=base*(.5+.6*Math.sin(j*4.2+t)**2);
        ctx.beginPath();ctx.moveTo(X-wid,y+base*.55);ctx.bezierCurveTo(X-wid*1.5,y-len*.35,X+s*len*.60,y-len*.65,X+s*len*.40,y-len);ctx.bezierCurveTo(X+s*len*.62,y-len*.48,X+wid*1.2,y-len*.15,X+wid,y+base*.63);ctx.closePath();
        const g=ctx.createLinearGradient(X,y-len,X,y+base);g.addColorStop(0,rgb(T.mid,0));g.addColorStop(.52,rgb(T.mid,.68*env));g.addColorStop(1,rgb(T.light,.92*env));ctx.fillStyle=g;ctx.fill();
      }
      trace(base*1.3,rgb(T.mid,.92*env));trace(base*.45,rgb(T.light,.93*env));
    }else if(type==='water'){
      // Thin blue moving water body catches light at its foamy leading edge.
      trace(base*10,rgb(T.dark,.19*env),base*2.1);trace(base*6.2,rgb(T.mid,.24*env),base*2);
      band(x=>-base*.36, x=>base*(3.9+.9*Math.sin(x*27+p*6)),rgb(T.dark,.42*env));
      band(x=>-.15*base, x=>base*(2.5+.5*Math.sin(x*43+t*8)),rgb(T.mid,.42*env));
      trace(base*1.65,rgb(T.light,.31*env),base*.35);trace(base*.66,rgb(T.light,.94*env));
      trace(base*.24,rgb(T.light,.54*env),x=>base*(1.45+.42*Math.sin(x*47+t*9)));
      for(const r of ripples){let x=r.x,X=x*W,y=Y(x),R=base*(.5+r.s*1.6),a=env*(.22+.7*r.k);ctx.strokeStyle=rgb(T.light,a);ctx.lineWidth=Math.max(.4,base*.15);ctx.beginPath();ctx.ellipse(X,y+base*(.5+1.9*r.a),R*1.3,R*.38,Math.sin(x*14)*.5,0,Math.PI*1.6);ctx.stroke()}
    }else if(type==='earth'){
      // Raised irregular stone/moss ridge with shadowed facets, never a solid scene wipe.
      trace(base*10,rgb(T.dark,.18*env),base*2.4);
      band(x=>-base*(.6+.8*Math.abs(Math.sin(x*48+t))),x=>base*(4.0+Math.sin(x*25+t*3)),rgb(T.dark,.88*env));
      band(x=>-base*(.35+.85*Math.abs(Math.sin(x*66+t))),x=>base*(2.3+.8*Math.sin(x*35+t*3)),rgb(T.mid,.89*env));
      for(const a of rocks){
        const X=a.x*W,y=Y(a.x)+base*(.25+a.y*2.45),r=base*(.75+1.35*a.r);ctx.save();ctx.translate(X,y);ctx.rotate(a.rot);ctx.beginPath();for(let k=0;k<7;k++){const ang=k*Math.PI*2/7,rad=r*a.shape[k];const xx=Math.cos(ang)*rad,yy=Math.sin(ang)*rad*.65;k?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy)}ctx.closePath();
        const c=a.shade<.30?[65,62,32]:a.shade<.68?[95,113,53]:[144,139,78];ctx.fillStyle=rgb(c,.93*env);ctx.fill();
        ctx.clip();ctx.fillStyle=rgb(T.light,.36*env);ctx.beginPath();ctx.moveTo(-r,0);ctx.lineTo(-r*.15,-r);ctx.lineTo(r*.9,-r*.32);ctx.lineTo(r*.3,r*.15);ctx.closePath();ctx.fill();
        ctx.strokeStyle=rgb([171,152,96],.47*env);ctx.lineWidth=.5;ctx.stroke();ctx.restore();
      }
      trace(base*.35,rgb([208,176,105],.71*env),-base*.35);trace(base*.65,rgb([129,146,73],.6*env),base*1.3)
    }else{
      // Silk-like soft folded fabric, pearl highlights and scattered pink petals.
      trace(base*11,rgb(T.mid,.11*env),base*1.5);
      band(x=>-base*(.8+.5*Math.sin(x*32+t*4)),x=>base*(3.8+1.2*Math.sin(x*23+t)),rgb(T.mid,.21*env));
      band(x=>-base*.7,x=>base*(2.3+.55*Math.sin(x*39-t*6)),rgb(T.light,.42*env));
      trace(base*1.7,rgb(T.light,.81*env),base*.3);trace(base*.5,rgb(T.mid,.72*env),-base*.5);
      trace(base*.27,rgb(T.dark,.24*env),x=>base*(1.1+.75*Math.sin(x*29-t*4)));
      trace(base*.26,rgb(T.light,.78*env),x=>base*(2.6+.55*Math.sin(x*41+t*7)));
    }
    ctx.globalCompositeOperation='source-over';
    for(const a of bits){
      const u=((p*a.speed+a.phase)%1)/a.life;if(u>1)continue;
      const x=clamp(a.x+Math.sin(a.angle)*u*.027),X=x*W+Math.cos(a.angle)*u*base*4;
      const direction=type==='earth'?1:-1,Yy=Y(x)+direction*u*H*(.025+a.spread*.09);
      if(X<0||X>W||Yy<0||Yy>H)continue;
      const alpha=env*(1-u)**1.3*(.45+.55*a.hue),r=base*.19*a.size;ctx.save();ctx.translate(X,Yy);ctx.rotate(a.angle+a.spin*u);
      if(type==='fire'){ctx.globalCompositeOperation='screen';ctx.fillStyle=rgb(T.light,alpha);ctx.fillRect(-r*.4,-r*1.55,r*.8,r*2.4);ctx.fillStyle=rgb(T.mid,alpha*.28);ctx.beginPath();ctx.ellipse(0,0,r*1.8,r*.65,0,0,Math.PI*2);ctx.fill()}
      else if(type==='water'){ctx.fillStyle=rgb(T.light,alpha*.94);ctx.beginPath();ctx.ellipse(0,0,r*.65,r*1.2,0,0,Math.PI*2);ctx.fill()}
      else if(type==='earth'){ctx.fillStyle=rgb(a.hue>.55?T.mid:T.dark,alpha);ctx.beginPath();ctx.moveTo(-r,r*.3);ctx.lineTo(-r*.6,-r*.8);ctx.lineTo(r*.6,-r);ctx.lineTo(r*1.1,r*.4);ctx.lineTo(.2*r,r);ctx.closePath();ctx.fill()}
      else{const s=r*(1.2+1.15*a.hue);ctx.fillStyle=rgb(a.hue>.7?T.light:T.mid,alpha*.9);ctx.beginPath();ctx.moveTo(-s,0);ctx.bezierCurveTo(-s*.5,-s*.9,s*.75,-s*.85,s*1.25,0);ctx.bezierCurveTo(s*.7,s*.8,-s*.65,s*.9,-s,0);ctx.fill()}
      ctx.restore();
    }
    ctx.restore();
    if(p>=1){finish();return}requestAnimationFrame(frame)
  }
  overlay.style.clipPath='polygon(0 100%,100% 100%,100% 100%,0 100%)';overlay.style.webkitClipPath=overlay.style.clipPath;
  requestAnimationFrame(frame);
 })
}
window.elementalTransition=elementalTransition;
})();
