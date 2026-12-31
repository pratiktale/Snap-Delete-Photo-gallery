import {readFileSync as read, writeFileSync} from 'node:fs';
const data=(file)=>'data:'+({png:'image/png',jpg:'image/jpeg',webp:'image/webp',woff2:'font/woff2'}[file.split('.').pop()])+';base64,'+read('assets/'+file).toString('base64');
const photos={};
for(let i=3;i<54;i++) if(i!==14) photos[i]=data('photos/'+i+'.jpg');
// Unit u in the layout source is one design point in the 402pt viewport.
const css=read('photos.css','utf8').replace(/(-?[0-9.]+)u\b/g,(_,v)=>Number((parseFloat(v)*100/402).toFixed(5))+'cqw');
const html=read('template.html','utf8')
.replace('/*STYLE*/',()=>css)
.replace(/asset:([a-zA-Z0-9.]+)/g,(_,f)=>data(f))
.replace('/*APP*/',()=>read('library.js','utf8')+'\n'+read('motion.js','utf8')+'\n'+read('hands.js','utf8')+'\n'+read('frost.js','utf8'))
.replace('/*DATA*/',()=>JSON.stringify(photos))
.replace('<!--LICENSE-->',()=>'<!--'+read('assets/LICENSE.txt','utf8')+'-->');
writeFileSync('index.html',html);
