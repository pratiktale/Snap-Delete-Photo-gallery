const handCanvas=el('hand'),hand=handCanvas.getContext('2d');
const pairSource=el('pairSource');
// Rasterize each plate only once, then animate the small joint textures.
// Paths below use absolute, paired coordinates in the source image.
const textures=new Map();
function plate(source,d){
  let texture=textures.get(d);
  if(!texture){
    const xy=d.match(/-?[0-9]+/g).map(Number);
    const xs=xy.filter((_,i)=>!(i%2)),ys=xy.filter((_,i)=>i%2);
    const x=Math.min(...xs)-1,y=Math.min(...ys)-1;
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(...xs)-x+1;canvas.height=Math.max(...ys)-y+1;
    const ctx=canvas.getContext('2d');
    ctx.translate(-x,-y);ctx.clip(new Path2D(d));ctx.drawImage(source,0,0,736,1308);
    texture={canvas,x,y};textures.set(d,texture);
  }
  hand.drawImage(texture.canvas,texture.x,texture.y);
}
function pivot(x,y,angle,draw){
  hand.save();hand.translate(x,y);hand.rotate(angle*Math.PI/180);
  hand.translate(-x,-y);draw();hand.restore();
}
function glow(x,y,r,color,intensity){
  if(intensity<=0)return;
  const radial=hand.createRadialGradient(x,y,0,x,y,r);
  radial.addColorStop(0,'white');radial.addColorStop(.2,color);
  radial.addColorStop(1,color+'00');
  hand.save();hand.globalCompositeOperation='screen';hand.globalAlpha=clamp(intensity);
  hand.fillStyle=radial;hand.fillRect(x-r,y-r,2*r,2*r);hand.restore();
}
// Both gloves use the same texture. Joint coordinates are measured in the
// 736 x 1308 design space, before the wrist is placed on the screen.
const gold={
  center:[197,1107],scale:.298,contact:[317,304],
  lights:[[59,364,53,'#0b9bff'],[115,350,53,'#ff5d00'],[181,345,59,'#03fd78'],[251,346,59,'#ff67ff'],[144,453,93,'#ff23a6'],[354,518,52,'#ffab00']],
  palm:'M24 337L66 326 91 303 112 311 158 288 177 300 226 284 252 302 310 290 312 311 311 383 317 414 350 419 404 463 391 564 339 628 373 867 381 929 378 939 380 992 375 1061 301 1123 0 1123 0 414Z',
  little:{base:[74,312],joint:[75,264],
    root:'M38 343L38 248Q70 231 104 246L104 314 89 305 65 329Z',
    tip:'M38 262L40 189 111 195 101 260 75 257 40 270Z'},
  ring:{base:[137,294],joint:[143,218],
    root:'M101 315L98 234 107 205Q137 191 172 200L169 269 158 292Q135 313 101 315Z',
    tip:'M101 233L110 155 153 125Q174 132 179 154L177 178 172 214 162 225Q128 215 101 233Z'},
  middle:{base:[197,291],joint:[208,210],
    root:'M165 300L165 260 175 199 239 198 241 258 231 290Q197 309 165 300Z',
    tip:'M172 220L177 178 191 146 233 113 279 136 270 169 252 182 238 225Q198 210 172 220Z'},
  index:{base:[269,294],joint:[292,223],
    root:'M233 289L246 239 255 211 328 212 317 297Q285 324 251 309Z',
    tip:'M248 231L281 142 352 153 335 236Q283 224 248 231Z'},
  thumb:{base:[346,463],joint:[375,369],
    root:'M311 428L325 412 334 375 370 348 391 344 413 364 413 428 404 480 380 465 350 449Z',
    tip:'M339 391L312 369 313 293 344 277 406 339 413 368 399 375 385 349 350 365Z'}
};
const red={
  center:[568,1111],scale:.312,contact:[665,302],
  lights:[[436,384,45,'#8ee5ff'],[485,362,51,'#b1efff'],[549,360,49,'#b8c9ff'],[478,469,102,'#63deff'],[689,488,51,'#a0f6ff']],
  palm:'M413 367L435 331 460 325 480 301 509 297 526 287 572 293 603 309 638 314 658 386 672 411 686 447 723 458 736 510 695 586 736 944 736 1120 382 1120 379 988 381 928 372 824 393 623 407 462 412 392Z',
  little:{base:[447,330],joint:[455,291],
    root:'M416 353L428 289 446 276 478 275 465 332 445 339Z',
    tip:'M430 300L449 259 489 239 468 282Z'},
  ring:{base:[490,314],joint:[504,252],
    root:'M460 327L467 266 484 238 529 231 514 299 483 309Z',
    tip:'M475 267L493 213 554 193 521 255Z'},
  middle:{base:[543,297],joint:[565,237],
    root:'M509 303L533 221 597 219 588 263 573 301Z',
    tip:'M524 241L544 202 600 155 662 162 645 206 611 215 585 257 564 235Z'},
  index:{base:[600,310],joint:[629,252],
    root:'M564 302Q581 268 595 239L665 235 649 306 640 326Z',
    tip:'M593 248L618 216 662 198 710 189 726 225 709 268 658 273Q623 240 593 248Z'},
  thumb:{base:[664,453],joint:[694,405],
    root:'M627 450L655 399 676 377 736 388 736 465 713 501 673 472Z',
    tip:'M658 414L683 304 736 299 736 409 728 441Q692 433 658 414Z'}
};
// Articulate the base and tip independently. Foreshortening is strongest
// when the finger curls away from the viewer at the second knuckle.
function finger(part,turn,curl,bend){
  const [x,y]=part.base,[jx,jy]=part.joint;
  pivot(x,y,turn,()=>{
    hand.save();
    hand.translate(x,y);hand.scale(1,Math.cos(curl));hand.translate(-x,-y);
    pivot(jx,jy,bend,()=>{
      hand.save();
      hand.translate(jx,jy);hand.scale(1,Math.cos(curl*.68));hand.translate(-jx,-jy);
      plate(pairSource,part.tip);
      hand.restore();
    });
    plate(pairSource,part.root);
    hand.restore();
  });
}
function drawHand(rig,ms,ready,strike,charge){
  const warm=ready*(1-smooth((ms-1620)/540));
  const hit=strike*(1-smooth((ms-1620)/540));
  const crimson=rig===red;
  hand.translate(150,358);hand.scale(rig.scale,rig.scale);
  hand.translate(-rig.center[0],-rig.center[1]);
  // Dark bands behind the articulated knuckles keep the joints covered.
  hand.fillStyle=crimson?"#591018":"#643616";
  hand.beginPath();
  if(crimson)hand.ellipse(547,302,77,24,-.12,0,Math.PI*2);
  else hand.ellipse(194,289,66,25,0,0,Math.PI*2);
  hand.fill();
  finger(rig.little,-6*warm,.98*warm,6*warm);
  finger(rig.ring,-5*warm,1.02*warm,8*warm);
  if(crimson){
    finger(rig.middle,48*warm+21*hit,.64*warm+.78*hit,4*warm+9*hit);
    finger(rig.index,-15*warm+5*hit,.27*warm,-6*warm);
    finger(rig.thumb,-18*warm+25*hit,.15*warm,-3*warm);
  }else{
    finger(rig.middle,63*warm+23*hit,.66*warm+.72*hit,4*warm+17*hit);
    finger(rig.index,-16*warm+5*hit,.14*warm,-7*warm);
    finger(rig.thumb,-6*warm+14*hit,.12*warm,-3*warm);
  }
  plate(pairSource,rig.palm);
  rig.lights.forEach(([x,y,r,color],i)=>glow(x,y,r,color,charge*(.54+.19*Math.sin(5*charge+i))));
}
function pose(ms,restoring){
  const ready=smooth((ms-620)/650),strike=easeOut((ms-1290)/153),relax=smooth((ms-1450)/560);
  const lift=easeOut(ms/740),exit=smooth((ms-2000)/680);
  const y=(1-lift)*124-4*Math.sin(lift*Math.PI)-2*ready+6*strike-4*relax+exit*66;
  const angle=(restoring?-9:10)*(1-lift)-5*ready+14*strike-9*relax;
  glove.style.transform='translateY('+y+'%) rotate('+angle+'deg)';
  glove.style.opacity=1-exit;
  const charge=(.35+.65*ready)*smooth((ms-430)/400)*(1-smooth((ms-1340)/640));
  hand.setTransform(2.5,0,0,2.5,0,0);hand.clearRect(0,0,300,380);
  hand.save();hand.imageSmoothingQuality='medium';
  const rig=restoring?red:gold;
  drawHand(rig,ms,ready,strike,charge);
  hand.restore();
  const flare=ms-1290,flash=el('flash');
  flash.style.left=(150+(rig.contact[0]-rig.center[0])*rig.scale)/3+'%';
  flash.style.top=(358+(rig.contact[1]-rig.center[1])*rig.scale)/3.8+'%';
  flash.style.opacity=clamp(flare/60)*(1-smooth((flare-55)/360));
  flash.style.transform='scale('+(.07+1.19*easeOut(flare/410))+') rotate('+easeOut(flare/400)*20+'deg)';
}
