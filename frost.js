// A blur pyramid with continuous vertical blending. Mask the actual pixels, not
// a backdrop-filter surface, so the fade also works on software compositors.
function installFrost(){
  const frosted=el('frost'),ctx=frosted.getContext('2d');
  const pad=32,width=402+pad*2,height=219+pad*2;
  function makeLayer(divisor){
    const canvas=document.createElement('canvas');
    canvas.width=Math.round(width/divisor);canvas.height=Math.round(height/divisor);
    return canvas.getContext('2d');
  }
  const raw=makeLayer(.5),layer=makeLayer(1);
  const levels=[
    // Downsampling factor, extra diffusion, opaque until, transparent by.
    [1,.7,155,218],[2,.68,134,189],[4,.58,106,158],
    [6,.58,91,128],[10,.67,67,109],[16,.72,42,92]
  ].map(([n,blur,y0,y1])=>{
    const small=makeLayer(n);
    const mask=layer.createLinearGradient(0,pad+y0,0,pad+y1);
    mask.addColorStop(0,'#000');mask.addColorStop(.25,'#000d');
    mask.addColorStop(.75,'#0002');mask.addColorStop(1,'#0000');
    return {small,blur,mask};
  });
  frosted.width=402;frosted.height=219;
  const drawImage=(img,x,y,w,h)=>{
    if(img.complete&&img.naturalWidth)raw.drawImage(img,x,y,w,h);
  };
  function paint(){
    pending=0;
    if(viewer.hidden===false)return;
    const rect=app.getBoundingClientRect(),unit=402/rect.width;
    if(!isFinite(unit))return;
    raw.setTransform(2,0,0,2,pad*2,pad*2);
    raw.fillStyle='white';raw.fillRect(-pad,-pad,width,height);
    const offset=gallery.scrollTop*unit;
    if(offset<104+pad){
      raw.fillStyle='#827c75';raw.fillRect(0,-pad,402,136-offset);
      for(let i=0;i<cover.children.length;i++)drawImage(cover.children[i],134*i,-30-offset,134,134.25);
    }
    let moving=false;
    for(const tile of grid.children){
      const r=tile.getBoundingClientRect(),x=(r.left-rect.left)*unit,y=(r.top-rect.top)*unit;
      const w=r.width*unit,h=r.height*unit;
      if(y+h<0||y>219+pad||tile.style.visibility==='hidden')continue;
      if(tile.getAnimations().length)moving=true;
      raw.globalAlpha=tile.classList.contains('chosen')&&!busy ? .78 : 1;
      raw.filter=tile.firstChild.style.filter||'none';
      drawImage(tile.firstChild,x,y,w,h);
      raw.filter='none';raw.globalAlpha=1;
      if(tile.classList.contains('chosen')&&!busy){
        raw.fillStyle='#008aff';raw.strokeStyle='#fff';raw.lineWidth=1;
        raw.beginPath();raw.arc(x+w-20,y+h-20,11,0,Math.PI*2);raw.fill();raw.stroke();
        raw.beginPath();raw.lineWidth=1.7;raw.moveTo(x+w-26,y+h-20);
        raw.lineTo(x+w-22,y+h-16);raw.lineTo(x+w-14,y+h-24);raw.stroke();
      }
    }
    // Extend boundary pixels into the kernel so edges don't turn milky.
    raw.drawImage(raw.canvas,2*pad,2*pad,2,2*height-2*pad,-pad,0,pad,height-pad);
    raw.drawImage(raw.canvas,2*(pad+401),2*pad,2,2*height-2*pad,402,0,pad,height-pad);
    raw.drawImage(raw.canvas,0,2*pad,2*width,2,-pad,-pad,width,pad);
    ctx.clearRect(0,0,402,219);
    let prev=raw.canvas;
    for(const {small,blur,mask} of levels){
      const {width:w,height:h}=small.canvas;
      small.drawImage(prev,0,0,w,h);
      prev=small.canvas;
      layer.clearRect(0,0,width,height);
      layer.filter='blur('+blur*width/w+'px)';
      layer.drawImage(prev,0,0,width,height);
      layer.filter='none';
      layer.globalCompositeOperation='destination-in';
      layer.fillStyle=mask;layer.fillRect(0,0,width,height);
      layer.globalCompositeOperation='source-over';
      ctx.drawImage(layer.canvas,-pad,-pad);
    }
    if(moving)request();
  }
  let pending=0;
  function request(){if(!pending)pending=requestAnimationFrame(paint)}
  gallery.addEventListener('scroll',request,{passive:true});
  gallery.addEventListener('load',request,true);
  new ResizeObserver(request).observe(app);
  const observer=new MutationObserver(request);
  observer.observe(gallery,{subtree:true,attributes:true,childList:true});
  observer.observe(app,{attributes:true,attributeFilter:['class']});
  observer.observe(document.body,{attributes:true,attributeFilter:['class']});
  request();
}
installFrost();
