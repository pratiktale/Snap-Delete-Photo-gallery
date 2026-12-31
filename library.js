// The first and third rows repeat in the design. Give every position a unique identity.
const files = Array.from({length:54}, (_,i)=>{
  const src = source[i<3 ? i+6 : i===14 ? 3 : i];
  return new Blob([Uint8Array.from(atob(src.split(',')[1]),c=>c.charCodeAt(0))], {type:'image/jpeg'});
});
const pics=files.map(file=>URL.createObjectURL(file));
// Extend the album above the first row under the translucent navigation bar.
const cover=document.querySelector('.cover');
function fillCover(){
  const row=[3,4,5].map(i=>ids.includes(i)?i:ids[i%ids.length]).filter(i=>i!==undefined);
  if(cover.dataset.row===row.join())return;
  cover.dataset.row=row.join();
  cover.replaceChildren(...row.map(i=>{const img=new Image();img.alt='';img.src=pics[i];return img}));
}
const $=s=>document.querySelector(s), el=name=>document.getElementById(name);
const app=el('app'), gallery=el('gallery'), grid=el('grid'), photo=el('photo'), viewer=el('viewer'),
  panel=$('article'), shade=el('shade'), toast=el('toast'), glove=el('glove'), cv=el('dust');
const motionSetting=matchMedia('(prefers-reduced-motion:reduce)');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function animate(target,frames,duration=440,delay=0,easing='cubic-bezier(.22,.85,.25,1)'){
  return target.animate(frames,{duration:motionSetting.matches?1:duration,delay:motionSetting.matches?0:delay,easing,fill:'backwards'});
}
let ids=pics.map((_,i)=>i),sel=new Set(),fav=new Set(),cur=null,mode=false,only=false,reverse=false,filter='',busy=false,historyStack=[],effects={},timer;
let groupTitle=$('h1').innerHTML;
const btn=(label,action,cl='',disabled=false)=>'<button class="'+cl+'" onclick="'+action+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
function list(){
  const a=ids.filter(i=>only ? sel.has(i) : filter==='Favorites' ? fav.has(i) : !filter || category(i).toLowerCase().includes(filter.toLowerCase()) || String(i+1)===filter);
  return reverse?a.reverse():a;
}
function category(i){return [2,3,8,14,37,38,39,53].includes(i)?'Pets':[1,7,11,12,13,32,33,34,35,36].includes(i)?'Food':[9,10,26,27,28,29,30,31].includes(i)?'Travel':'Nature'}
function tile(i){return grid.querySelector('[data-id="'+i+'"]')}
const cells=pics.map((src,i)=>{
  const button=document.createElement('button'),img=new Image();
  img.src=src;img.alt='';img.draggable=false;
  button.dataset.id=i; button.className='tile';button.setAttribute('aria-label','Photo '+(i+1));

  button.append(img);
  button.onclick=()=>pick(i);
  return button;
});
function render(){
  fillCover();
  const v=cur!==null, a=list(), n=sel.size;
  app.classList.toggle('view',v);app.classList.toggle('selecting',mode);
  viewer.hidden=el('details').hidden=!v; el('titles').hidden=el('actions').hidden=v;
  el('select').hidden=mode;el('close').hidden=$('[aria-label="Selection options"]').hidden=!mode;
  el('browse').hidden=v||mode;el('editing').hidden=!v&&!mode;
  el('showSelected').hidden=!mode;el('tools').hidden=!v;
  $('[aria-label=Delete]').disabled=$('[aria-label=Share]').disabled=!v&&!n;
  el('showSelected').disabled=!n;
  el('showSelected').textContent=only?'Show All':n?'Show Selected ('+n+')':'Select Items';
  if(v){
    if(photo.src!==pics[cur]) photo.src=pics[cur];
    photo.alt='Photo '+(cur+1);
    photo.style.filter=effects[cur]||'none';
    $('[aria-label=Favorite]').classList.toggle('active',fav.has(cur));
    $('[aria-label=Favorite]').setAttribute('aria-pressed',fav.has(cur));
    return;
  }
  app.classList.remove('immersive');
  const same=a.length===grid.childElementCount && a.every((i,k)=>grid.children[k]===cells[i]);
  if(!same)grid.replaceChildren(...a.map(i=>cells[i]));
  for(const i of a){
    const cell=cells[i];
    cell.firstChild.style.filter=effects[i]||'none';
    cell.classList.toggle('chosen',sel.has(i));
    cell.setAttribute('aria-pressed',sel.has(i));
  }
  el('empty').hidden=!!a.length;
  el('empty').textContent=ids.length?'No matching photos':'No photos left';
  el('count').textContent=a.length+(a.length===1?' Item':' Items');
  if(only||filter)$('h1').textContent=only?'Selected':filter;
  else if(!$('h1 img'))$('h1').innerHTML=groupTitle;
  $('h1').style.fontSize=(only||filter)?'min(7.1cqw,8vw)':'';
}

function transformFrom(a,b){return 'translate('+(a.left-b.left)+'px,'+(a.top-b.top)+'px) scale('+a.width/b.width+')'}
function pick(i){
  if(busy)return;
  if(mode){
    const before=only?positions():null;
    sel.has(i)?sel.delete(i):sel.add(i);
    if(!sel.size)only=false;
    render();
    if(before)reflow(before);
    animate(el('showSelected'),[{scale:.965},{scale:1.02},{scale:1}],350);
    return;
  }
  let r=tile(i).getBoundingClientRect();cur=i;render();
  const p=photo.getBoundingClientRect();
  animate(photo,[{transformOrigin:'0 0',transform:transformFrom(r,p)},{transformOrigin:'0 0',transform:'none'}],530);
  animate(viewer,[{backgroundColor:'rgba(255,255,255,0)'},{backgroundColor:'#fff'}],410);
  animate(el('details'),[{opacity:0,translate:'0 -12%'},{opacity:1,translate:'0'}],430);
  animate(el('editing'),[{opacity:0,translate:'0 16%'},{opacity:1,translate:'0'}],460);
}
function back(){
  if(cur===null||busy)return;
  let target=tile(cur),p=photo.getBoundingClientRect(),r=target?.getBoundingClientRect();
  const ghost=photo.cloneNode();ghost.removeAttribute('id');
  cur=null;render();
  if(!r||!r.width||!target.isConnected)return;
  const frame=app.getBoundingClientRect();
  ghost.style.cssText+=';position:absolute;width:100%;aspect-ratio:1;top:'+(p.top-frame.top)+'px;z-index:2;transform-origin:0 0';
  app.append(ghost);target.style.visibility='hidden';
  animate(ghost,[{transform:'none'},{transform:transformFrom(r,p)}],450).finished.finally(()=>{
    ghost.remove();target.style.visibility='';
  });
  animate(gallery,[{opacity:.2},{opacity:1}],420);
}
function selectMode(b){
  mode=b;sel.clear();only=false;render();
  animate(b?el('editing'):el('browse'),[{opacity:0,translate:'0 25%'},{opacity:1,translate:'0 -3%'},{opacity:1,translate:'0'}],470);
  animate(b?el('close'):el('select'),[{scale:.68,opacity:0},{scale:1.04,opacity:1},{scale:1}],420);
}
function toggleSubset(){
  const before=positions();only=!only;render();gallery.scrollTop=0;reflow(before);
}
// A horizontal drag can select a range while a vertical swipe scrolls normally.
let sweep=null,skipPick=false;
grid.addEventListener('pointerdown',e=>{
  const cell=e.target.closest('.tile');
  if(!mode||only||!cell||busy)return;
  sweep={x:e.clientX,y:e.clientY,start:cell,origin:new Set(sel),active:false,id:e.pointerId};
});
grid.addEventListener('pointermove',e=>{
  if(!sweep||e.pointerId!==sweep.id)return;
  if(!sweep.active){
    if(Math.abs(e.clientX-sweep.x)<9)return;
    sweep.active=true;grid.setPointerCapture(e.pointerId);
  }
  const current=document.elementFromPoint(e.clientX,e.clientY)?.closest('.tile');
  if(!current)return;
  const a=list(),from=a.indexOf(+sweep.start.dataset.id),to=a.indexOf(+current.dataset.id);
  sel=new Set(sweep.origin);
  for(const id of a.slice(Math.min(from,to),Math.max(from,to)+1))sweep.origin.has(a[from])?sel.delete(id):sel.add(id);
  render();
});
function endSweep(){skipPick=!!sweep?.active;sweep=null;setTimeout(()=>skipPick=false,0)}
grid.addEventListener('pointerup',endSweep);grid.addEventListener('pointercancel',endSweep);
grid.addEventListener('click',e=>{if(skipPick)e.stopPropagation()},true);
function popup(html,style=''){
  panel.innerHTML=html;panel.className=style;shade.hidden=false;
  animate(panel,[{transform:'scale(.48)',opacity:0},{transform:'scale(1.025)',opacity:1,offset:.72},{transform:'scale(1)'}],390);
  const first=panel.querySelector('input,button:enabled');
  if(first)first.focus({preventScroll:true,focusVisible:false});
}
shade.onclick=e=>{if(e.target===shade||e.target.closest('button'))shade.hidden=true};
const groups=['','Favorites','Nature','Travel','Food','Pets'];
function collections(){popup('<p>Collections</p>'+groups.slice(1).map((g,i)=>btn(g,'collection('+(i+1)+')')).join('')+btn('Recently Deleted','setTimeout(recent,0)'),'left')}
function recent(){popup('<p>'+(pics.length-ids.length)+' deleted photos</p>'+btn('Restore Last Deletion','undo()','',!historyStack.length)+btn('Restore All','restoreAll()','',!historyStack.length),'left')}
function restoreAll(){ids=pics.map((_,i)=>i);historyStack=[];toast.hidden=true;collection(0)}
function collection(k){filter=groups[k];gallery.scrollTop=0;selectMode(false)}
function searchPhotos(){popup('<p>Search by category or photo number</p><input maxlength="9" placeholder="Pets, Food, Nature, Travel">'+btn('Search Photos','findPhotos()'));$('input').onkeydown=e=>{if(e.key==='Enter')findPhotos()}}
function findPhotos(){filter=$('input').value.replace(/[^a-zA-Z0-9]/g,'');shade.hidden=true;gallery.scrollTop=0;render()}
function allMenu(){popup(btn('Select All','only=false;sel=new Set(list());render()')+btn('Deselect All','selectMode(true)'),'menuTop')}
function sortMenu(){popup(btn('Newest First','reverse=false;render()')+btn('Oldest First','reverse=true;render()'),'menuTop')}
function more(){popup(btn('Save Photo','save(cur)')+btn('Delete Photo','setTimeout(confirmDelete,0)','red'),'menuTop')}
function save(i){let a=document.createElement('a');a.href=pics[i];a.download='Photo-'+(i+1)+'.jpg';a.click()}
function sharePhotos(){
  const a=cur==null?[...sel]:[cur], selected=a.map(i=>new File([files[i]],'Photo-'+(i+1)+'.jpg',{type:'image/jpeg'}));
  if(navigator.canShare?.({files:selected}))navigator.share({files:selected}).catch(()=>{});
  else popup(btn('Download Photos','download()'),'left');
}
function download(){(cur==null?[...sel]:[cur]).forEach(save)}
function favorite(){fav.has(cur)?fav.delete(cur):fav.add(cur);render();animate($('[aria-label=Favorite]'),[{scale:.7},{scale:1.25},{scale:1}])}
function info(){popup('<p>Photo '+(cur+1)+' · '+category(cur)+'</p><p>JPEG · '+photo.naturalWidth+' × '+photo.naturalHeight+'</p>')}
function adjust(){popup(['Original','Mono','Vivid','Warm'].map((x,i)=>btn(x,'effect('+i+')')).join(''))}
function effect(k){effects[cur]=['','grayscale(1)','saturate(1.6)','sepia(.45)'][k];render()}
function confirmDelete(){
  if(busy)return;
  let n=cur===null?sel.size:1;if(!n)return;
  const copy=n===1?'This photo will be deleted from the library. It will stay in Recently Deleted for this session.':'Some photos will also<br>be deleted from an<br>album';
  popup('<p>'+copy+'</p>'+btn(n===1?'Delete Photo':'Delete '+n+' Photos','snap()','red'),'confirm');
}
function move(d){
  let a=list(),i=a.indexOf(cur)+d;
  if(a[i]!=null){cur=a[i];render();animate(photo,[{translate:d*90+'%'},{translate:'0'}],450)}
}
viewer.onpointerdown=e=>{
  if(busy)return;
  let x=e.clientX,y=e.clientY;viewer.setPointerCapture(e.pointerId);
  viewer.onpointerup=f=>{
    let dx=x-f.clientX;
    if(f.clientY-y>70)back();
    else if(Math.abs(dx)>35)move(Math.sign(dx));
    else app.classList.toggle('immersive');
  }
};
document.onkeydown=e=>{
  if(busy)return;
  if(!shade.hidden){
    if(e.key==='Escape')shade.hidden=true;
    if(e.key==='Tab'){
      const items=[...panel.querySelectorAll('button:enabled,input')],i=items.indexOf(document.activeElement);
      e.preventDefault();items[(i+items.length+(e.shiftKey?-1:1))%items.length]?.focus();
    }
    return;
  }
  if((e.metaKey||e.ctrlKey)&&e.key==='z'){e.preventDefault();undo()}
  else if(e.key==='Escape')cur===null?selectMode(false):back();
  else if(cur!==null&&['ArrowRight','ArrowLeft'].includes(e.key))move(e.key==='ArrowLeft'?-1:1);
  else if(e.key==='Delete'&&(cur!==null||sel.size))confirmDelete();
};
