const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
const easeOut=x=>1-(1-clamp(x))**3;
const mix=(a,b,p)=>a+(b-a)*p;
function timeline(duration,paint){
  return new Promise((resolve,reject)=>{
    const start=performance.now();
    function frame(t){
      const ms=Math.max(0,t-start);
      try {paint(Math.min(duration,ms))}catch(error){reject(error);return}
      if(ms<duration)requestAnimationFrame(frame);else resolve();
    }
    frame(start);
  });
}
// Pre-sample pixels once. Each frame only updates the disintegrating edge and
// airborne grains. Intact areas keep their original pixels and contrast.
function prepareDust(nodes,seed){
  const ctx=cv.getContext('2d',{willReadFrequently:true}),rect=app.getBoundingClientRect();
  const scale=Math.min(1.85,730/rect.width),W=cv.width=Math.round(rect.width*scale),H=cv.height=Math.round(rect.height*scale);
  const boxes=[];
  const low=cur===null?Math.round(($('footer').getBoundingClientRect().top-rect.top)*scale):H;
  const high=cur===null?Math.round(105*W/402):0;
  ctx.save();ctx.beginPath();ctx.rect(0,high,W,low-high);ctx.clip();
  for(const node of nodes){
    const r=node.getBoundingClientRect();
    const x=Math.round((r.left-rect.left)*scale), y=Math.round((r.top-rect.top)*scale);
    const w=Math.round((r.right-rect.left)*scale)-x, h=Math.round((r.bottom-rect.top)*scale)-y;
    if(y>=low||y+h<=high||!w||!h)continue;
    const image=node.querySelector('img')||node;
    ctx.filter=image.style.filter||'none';ctx.drawImage(image,x,y,w,h);
    boxes.push({x,y,w,h});
  }
  ctx.restore();
  const base=ctx.getImageData(0,0,W,H),pixels=new Uint32Array(base.data.buffer);
  ctx.clearRect(0,0,W,H);
  const output=ctx.createImageData(W,H),out=new Uint32Array(output.data.buffer);
  // Release neighboring grains in waves, with smaller turbulent eddies along the edge.
  // Store the seed, not frame buffers, in the undo history. Replay uses the
  // same launch times, turbulence and velocities for every individual grain.
  const grains=[];
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const area=boxes.reduce((n,r)=>n+r.w*r.h,0);
  const step=area>650000?3:2;
  for(const box of boxes){
    const {x,y,w,h}=box,delay=boxes.length>1?Math.floor(y/h)*58+(x/W)*98:0;
    const shift=(x+w/2)/W;
    for(let j=0;j<h;j+=step)for(let i=0;i<w;i+=step){
      const X=x+i,Y=y+j;if(Y<high||Y>=low||X<0||X>=W)continue;
      const k=Y*W+X, color=pixels[k]&0xffffff;
      const fx=i/w,fy=j/h;
      const r=random(),z=random();
      const front=.61*(1-fx)+.20*fy+.05*Math.sin(fy*11+fx*3)+.027*Math.sin(fx*29+fy*33)+.014*Math.cos(fx*57-fy*48);
      const start=Math.max(1,front*1300+delay+random()*180-30);
      const swirl=4*fy+3*fx+random()*1.4,wind=(.11+.57*r-.26*shift+.065*Math.cos(swirl*3.6))*W;
      grains.push({x:X,y:Y,k,start,inv:1/(740+z*600),color,
        sx:Math.min(w-i,step),sy:Math.min(h-j,step,low-Y),
        vx:wind,vy:W*(.115+.36*random()),a:swirl,jitter:(random()-.5)*W*.13,
        size:random()>.65?2:1,alpha:155+random()*99});
    }
  }
  const end=boxes.length>1?2740:2490;
  function paint(ms){
    // Random-access playback, so a skipped frame can never lose a fragment.
    out.fill(0);
    if(ms<=0)out.set(pixels);
    else if(ms<end){
      for(const g of grains){
        const age=(ms-g.start)*g.inv;
        if(age<0){
          for(let dy=0;dy<g.sy;dy++){
            const o=g.k+dy*W;
            for(let dx=0;dx<g.sx;dx++)out[o+dx]=pixels[o+dx];
          }
          continue;
        }
        if(age>=1)continue;
        const t=age*age,f=age*(1-.66*age),eddy=g.a*3+age*6.8;
        const x=(g.x+g.vx*t+f*(g.jitter+W*.084*Math.sin(eddy)))|0;
        const y=(g.y-g.vy*(age*.55+t*.45)+f*(g.jitter+W*.082*Math.cos(eddy+g.a)))|0;
        if(y<0||x<0||y>=H-1||x>=W-1)continue;
        const alpha=(g.alpha*(1-t)*(1-smooth((ms-end+350)/350)))|0;
        const k=y*W+x, rgba=g.color|(alpha<<24);
        if(!(out[k]>>>24))out[k]=rgba;
        if(age<.21||g.size===2&&age<.66){
          out[k+1]=rgba;out[k+W]=rgba;
          if(age<.12)out[k+1+W]=rgba;
        }
      }
    }
    ctx.putImageData(output,0,0);
  }
  return {paint,end};
}
function positions(){return new Map([...grid.children].map(node=>[+node.dataset.id,node.getBoundingClientRect()]))}
function reflow(before,skip=[]){
  const rect=app.getBoundingClientRect();
  for(const node of grid.children){
    if(skip.includes(+node.dataset.id))continue;
    const r=node.getBoundingClientRect(),old=before.get(+node.dataset.id);
    if(r.top>rect.bottom||r.bottom<rect.top)continue;
    if(old)animate(node,[{translate:(old.left-r.left)+'px '+(old.top-r.top)+'px'},{translate:'0 0'}],580);
    else animate(node,[{scale:.72,opacity:0},{scale:1.025,opacity:1},{scale:1}],540);
  }
}
function hideLater(){clearTimeout(timer);timer=setTimeout(()=>{toast.hidden=true},12000)}
toast.onmouseenter=toast.onfocusin=()=>clearTimeout(timer);
toast.onmouseleave=toast.onfocusout=hideLater;

function showUndo(n){
  toast.querySelector('span').textContent=n+' photo'+(n===1?'':'s')+' deleted';
  toast.hidden=false;
  animate(toast,[{translate:'0 65%',opacity:0},{translate:'0 -6%',opacity:1},{translate:'0'}],550,80);
  hideLater();
}
function getTargets(record){
  const nodes=record.single?[photo]:record.batch.map(tile).filter(Boolean);
  if(!record.single&&nodes.length){
    const bounds=app.getBoundingClientRect();
    const visible=nodes.some(node=>{
      const r=node.getBoundingClientRect();
      return r.bottom>bounds.top+bounds.width*.28 && r.top<bounds.bottom-bounds.width*.26;
    });
    if(!visible)nodes[0].scrollIntoView({block:'center'});
  }
  return nodes;
}
function snap(){
  if(busy)return;
  const single=cur!==null,batch=single?[cur]:[...sel];
  if(!batch.length)return;
  const record={single,batch,filter,reverse,only,seed:Math.floor(Math.random()*4294967296)};
  const nodes=getTargets(record);
  record.scroll=gallery.scrollTop;
  return playSnap(record,false,nodes);
}
function undo(){
  if(!historyStack.length||busy)return;
  return playSnap(historyStack[historyStack.length-1],true,[]);
}
// Make space for the returning pictures exactly as the second hand snaps.
// They remain hidden until the particle renderer has assembled every pixel.
function openSlots(record,fullMotion){
  const before=positions();
  ids.push(...record.batch);ids.sort((a,b)=>a-b);
  filter=record.filter;reverse=record.reverse;cur=null;mode=false;
  only=record.only&&fullMotion;sel=only?new Set(record.batch):new Set();
  render();gallery.scrollTop=record.scroll;
  if(record.single&&fullMotion){
    cur=record.batch[0];render();
    animate(viewer,[{opacity:0},{opacity:1}],310);
  }else if(!record.single&&fullMotion){
    reflow(before,record.batch);
  }
  const nodes=fullMotion?getTargets(record):record.batch.map(tile).filter(Boolean);
  nodes.forEach(node=>node.style.visibility='hidden');
  return nodes;
}
function finishDeletion(record,before){
  historyStack.push(record);
  ids=ids.filter(i=>!record.batch.includes(i));cur=null;mode=only=false;sel.clear();
  if(!list().length)filter='';
  render();gallery.scrollTop=record.scroll;
  if(record.single){
    animate(gallery,[{opacity:0,scale:.98},{opacity:1,scale:1}],570);
    animate($('header'),[{opacity:0},{opacity:1}],470);
  }else reflow(before);
  animate(el('browse'),[{opacity:0,translate:'0 20%'},{opacity:1,translate:'0'}],470);
  showUndo(record.batch.length);
}
async function finishRestore(record){
  historyStack.pop();
  if(cur!==null){
    // Let the user see the reassembled full-size photo before it settles
    // into the same square it was opened from.
    await wait(370);
    const p=photo.getBoundingClientRect(),ghost=photo.cloneNode();
    ghost.removeAttribute('id');
    cur=null;render();gallery.scrollTop=record.scroll;
    const target=tile(record.batch[0]);
    if(!target)return;
    const r=target.getBoundingClientRect(),frame=app.getBoundingClientRect();
    ghost.style.cssText+=';position:absolute;width:100%;aspect-ratio:1;top:'+(p.top-frame.top)+'px;z-index:2;transform-origin:0 0';
    app.append(ghost);target.style.visibility='hidden';
    animate(gallery,[{opacity:.15},{opacity:1}],510);
    try{await animate(ghost,[{transform:'none'},{transform:transformFrom(r,p)}],535).finished}
    finally{ghost.remove();target.style.visibility=''}
  }else if(only){
    const before=positions();
    only=false;sel.clear();render();gallery.scrollTop=record.scroll;reflow(before);
  }
}
async function playSnap(record,restoring,nodes){
  const fullMotion=!motionSetting.matches;
  const before=positions();
  busy=true;document.body.classList.add('busy');shade.hidden=toast.hidden=true;
  app.classList.remove('immersive');app.inert=true;clearTimeout(timer);
  let opened=false;
  function revealSlots(){
    if(!restoring||opened)return;
    nodes=openSlots(record,fullMotion);opened=true;
  }
  let dust;
  try{
    if(fullMotion){
      glove.classList.toggle('restoring',restoring);
      glove.hidden=false;
      if(!restoring){dust=prepareDust(nodes,record.seed);record.duration=dust.end}
      const impact=1330;
      // One clock keeps finger release, stone light and the first frame aligned.
      await timeline(impact+(record.duration??(record.batch.length>1?2740:2490)),ms=>{
        if(ms<2680)pose(ms,restoring);else glove.hidden=true;
        if(ms<impact)return;
        if(restoring&&!opened){
          revealSlots();
          dust=prepareDust(nodes,record.seed);
        }
        if(cv.hidden){
          nodes.forEach(node=>node.style.visibility='hidden');
          cv.hidden=false;
        }
        const elapsed=ms-impact;
        dust.paint(restoring?dust.end-elapsed:elapsed);
      });
    }else{
      revealSlots();
      nodes.forEach(node=>node.style.visibility='');
      await Promise.all(nodes.map(node=>node.animate(
        {opacity:restoring?[0,1]:[1,0]}, {duration:235,fill:'forwards'}
      ).finished));
    }
  }catch(error){
    console.warn('Finishing transition without particles.',error);
    revealSlots();
  }finally{
    cv.hidden=glove.hidden=true;
    nodes.forEach(node=>{node.style.visibility='';node.getAnimations().forEach(a=>a.cancel())});
    try{
      if(restoring)await finishRestore(record);
      else finishDeletion(record,before);
    }finally{
      busy=false;app.inert=false;document.body.classList.remove('busy');
    }
  }
}
cv.hidden=true;
render();
