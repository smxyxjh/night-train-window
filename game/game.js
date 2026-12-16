'use strict';
/* The Night Train Window — an original spot-the-difference game.
   Five painted stops; each is drawn twice by the same painter, and the
   right-hand window quietly alters a handful of details. No assets, no
   network: every scene is canvas shapes, every sound is WebAudio. */
const W = 596, H = 448;
const cvA = document.getElementById('cvA'), cvB = document.getElementById('cvB');
const $ = id => document.getElementById(id);

/* ---------- tiny drawing helpers ---------- */
function rr(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r);}
function circ(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill();}
function ell(c,x,y,rx,ry,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fill();}
function poly(c,pts,col){c.fillStyle=col;c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);c.closePath();c.fill();}
function line(c,x1,y1,x2,y2,col,w){c.strokeStyle=col;c.lineWidth=w||2;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();}
function sky(c,stops){const g=c.createLinearGradient(0,0,0,H);stops.forEach(s=>g.addColorStop(s[0],s[1]));c.fillStyle=g;c.fillRect(0,0,W,H);}
function cloud(c,x,y,s,col){c.fillStyle=col;[[0,0,34],[30,4,26],[-30,6,24],[8,-12,24]].forEach(p=>{c.beginPath();c.ellipse(x+p[0]*s,y+p[1]*s,p[2]*s,p[2]*.55*s,0,0,7);c.fill();});}
function tree(c,x,y,s,leaf,trunk){c.fillStyle=trunk||'#5a3d28';c.fillRect(x-4*s,y-46*s,8*s,46*s);
  circ(c,x,y-66*s,30*s,leaf);circ(c,x-24*s,y-48*s,21*s,leaf);circ(c,x+24*s,y-48*s,21*s,leaf);}
function pine(c,x,y,s,col){c.fillStyle='#4a3320';c.fillRect(x-3*s,y-18*s,6*s,18*s);
  for(let i=0;i<3;i++)poly(c,[[x-(30-i*7)*s,y-(14+i*26)*s],[x+(30-i*7)*s,y-(14+i*26)*s],[x,y-(58+i*26)*s]],col);}
function person(c,x,y,s,coat,hat){circ(c,x,y-52*s,10*s,'#e8b98d');c.fillStyle=hat;c.fillRect(x-13*s,y-64*s,26*s,5*s);c.fillRect(x-8*s,y-74*s,16*s,11*s);
  c.fillStyle=coat;rr(c,x-11*s,y-42*s,22*s,34*s,7*s);c.fill();c.fillStyle='#2c2c38';c.fillRect(x-10*s,y-9*s,7*s,10*s);c.fillRect(x+3*s,y-9*s,7*s,10*s);}
function lamp(c,x,y,s,lit){line(c,x,y,x,y-72*s,'#26304a',4*s);circ(c,x,y-80*s,9*s,lit?'#ffd97a':'#5b6478');
  if(lit){const g=c.createRadialGradient(x,y-80*s,2,x,y-80*s,34*s);g.addColorStop(0,'rgba(255,217,122,.55)');g.addColorStop(1,'rgba(255,217,122,0)');c.fillStyle=g;c.beginPath();c.arc(x,y-80*s,34*s,0,7);c.fill();}}
function house(c,x,y,w,h,wall,roof,win){c.fillStyle=wall;c.fillRect(x,y-h,w,h);poly(c,[[x-8,y-h],[x+w+8,y-h],[x+w/2,y-h-34]],roof);
  c.fillStyle=win;const n=Math.max(1,Math.floor(w/34));for(let i=0;i<n;i++)c.fillRect(x+12+i*34,y-h+18,16,20);
  c.fillStyle='#4a3320';c.fillRect(x+w/2-9,y-34,18,34);}
function stars(c,seed,n){let s=seed;const rnd=()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648;};
  c.fillStyle='#fff6d8';for(let i=0;i<n;i++){const x=rnd()*W,y=rnd()*250,r=rnd()*1.8+.6;c.globalAlpha=.45+rnd()*.55;c.beginPath();c.arc(x,y,r,0,7);c.fill();}c.globalAlpha=1;}
function birds(c,x,y,col){c.strokeStyle=col;c.lineWidth=2.4;[[0,0],[38,10],[74,-4]].forEach(p=>{c.beginPath();c.arc(x+p[0]-8,y+p[1],8,3.4,5.9);c.stroke();c.beginPath();c.arc(x+p[0]+8,y+p[1],8,3.5,6);c.stroke();});}

/* ---------- the five stops ----------
   paint(c, alt): alt(id) is true only in the right window, for each
   changed detail. diffs[] gives the click target for that detail. */
const LEVELS = [
{ name:'1 · Harbor Dawn', diffs:[
  {x:492,y:74,r:34,label:'the sun grew a halo ring'},{x:118,y:120,r:30,label:'a cloud drifted away'},
  {x:300,y:196,r:26,label:'the lighthouse stripes changed colour'},{x:176,y:318,r:34,label:'the red boat lost its sail'},
  {x:428,y:330,r:30,label:'the blue boat gained a flag'},{x:74,y:382,r:26,label:'a barrel vanished from the dock'},
  {x:520,y:392,r:26,label:'the cat changed colour'},{x:352,y:404,r:24,label:'a crate appeared'},
  {x:238,y:96,r:26,label:'one gull flew off'}],
  paint(c,alt){
    sky(c,[[0,'#2e4a7a'],[.45,'#e88a5a'],[.72,'#f7c873'],[1,'#f7c873']]);
    circ(c,492,74,30,'#ffe3a1'); if(alt(0)){c.strokeStyle='#fff3cf';c.lineWidth=5;c.beginPath();c.arc(492,74,44,0,7);c.stroke();}
    if(!alt(1))cloud(c,118,120,1,'rgba(255,220,190,.9)'); cloud(c,360,66,.8,'rgba(255,214,178,.85)'); cloud(c,60,52,.65,'rgba(255,226,200,.8)');
    birds(c,alt(8)?238:214,96,'#33415e'); if(!alt(8))birds(c,300,116,'#33415e');
    poly(c,[[0,250],[150,196],[320,250]],'#5a5f86'); poly(c,[[300,250],[470,206],[596,250]],'#4c527a');
    c.fillStyle='#2f6d8f';c.fillRect(0,250,W,198);
    c.strokeStyle='rgba(255,227,161,.5)';c.lineWidth=3;for(let i=0;i<9;i++){const y=272+i*20;c.beginPath();c.moveTo(30+((i*67)%180),y);c.lineTo(150+((i*67)%180),y);c.stroke();}
    // lighthouse
    c.fillStyle='#e8e2d2';poly(c,[[282,262],[318,262],[310,150],[290,150]],'#e8e2d2');
    c.fillStyle=alt(2)?'#2f7d6d':'#c74b3f';c.fillRect(287,196,26,20);c.fillRect(284,232,32,20);
    c.fillStyle='#26304a';c.fillRect(288,132,24,20);circ(c,300,142,7,'#ffd97a');poly(c,[[284,132],[316,132],[300,114]],'#26304a');
    ell(c,300,268,44,12,'#3d4468');
    // boats
    const boat=(x,y,hull,sail,flag)=>{poly(c,[[x-42,y],[x+42,y],[x+28,y+20],[x-28,y+20]],hull);line(c,x,y,x,y-64,'#4a3320',4);
      if(sail)poly(c,[[x+3,y-62],[x+3,y-6],[x+38,y-6]],'#f4ead5');
      if(flag)poly(c,[[x,y-64],[x+22,y-56],[x,y-48]],'#f2b84b');};
    boat(176,318,'#c74b3f',!alt(3),false); boat(428,330,'#2f5d8f',true,alt(4)); boat(84,286,'#2f7d6d',true,false);
    // dock
    c.fillStyle='#6d4c2f';c.fillRect(0,392,W,56);c.fillStyle='#7d5a38';for(let x=8;x<W;x+=46)c.fillRect(x,392,38,8);
    if(!alt(5)){c.fillStyle='#8a5a34';rr(c,58,356,32,38,6);c.fill();c.fillStyle='#6d4525';c.fillRect(58,368,32,5);c.fillRect(58,382,32,5);}
    c.fillStyle='#8a5a34';rr(c,120,362,34,32,4);c.fill();
    if(alt(7)){c.fillStyle='#a06a3a';rr(c,336,378,34,28,4);c.fill();}
    person(c,262,394,1,'#2f5d8f','#f2b84b'); lamp(c,548,394,1,true);
    // cat on the dock
    const cat=alt(6)?'#e8e2d2':'#2c2c38';ell(c,520,398,17,11,cat);circ(c,536,388,9,cat);
    poly(c,[[530,382],[533,372],[537,381]],cat);poly(c,[[539,381],[543,372],[545,382]],cat);
    c.strokeStyle=cat;c.lineWidth=5;c.beginPath();c.arc(502,392,10,2.6,5.4);c.stroke();
  }},
{ name:'2 · Market at Noon', diffs:[
  {x:96,y:88,r:30,label:'the clock lost its hands'},{x:300,y:128,r:34,label:'the middle awning changed colour'},
  {x:470,y:150,r:28,label:'a bunting flag vanished'},{x:150,y:268,r:30,label:'the oranges became apples'},
  {x:330,y:282,r:30,label:'a cheese wheel appeared'},{x:492,y:286,r:30,label:'the flower stall swapped its blooms'},
  {x:210,y:384,r:28,label:'the shopper changed coat'},{x:404,y:392,r:26,label:'the dog lost its spot'},
  {x:70,y:330,r:24,label:'a basket moved'},{x:552,y:84,r:28,label:'a pigeon joined the roof'}],
  paint(c,alt){
    sky(c,[[0,'#7ec8e8'],[.6,'#cfeef7'],[1,'#fdf3d8']]);
    circ(c,540,58,26,'#fff3b0'); cloud(c,210,60,.9,'#ffffff'); cloud(c,420,44,.7,'#ffffff');
    house(c,20,250,130,150,'#f2d8a7','#c74b3f','#7ec8e8'); house(c,440,250,136,160,'#f7e3c0','#2f7d6d','#7ec8e8');
    house(c,238,238,124,128,'#fbeed2','#8a5aa0','#a8d8ea');
    // clock tower
    c.fillStyle='#e8dcc0';c.fillRect(74,84,46,166);poly(c,[[66,84],[128,84],[97,44]],'#c74b3f');
    circ(c,97,112,20,'#fffdf2');c.strokeStyle='#26304a';c.lineWidth=3;c.beginPath();c.arc(97,112,20,0,7);c.stroke();
    if(!alt(0)){line(c,97,112,97,98,'#26304a',3);line(c,97,112,108,117,'#26304a',3);}
    // bunting
    c.strokeStyle='#8a6a45';c.lineWidth=2;c.beginPath();c.moveTo(120,140);c.quadraticCurveTo(300,196,480,140);c.stroke();
    const cols=['#c74b3f','#f2b84b','#2f7d6d','#2f5d8f','#e88ab0'];
    for(let i=0;i<11;i++){if(alt(2)&&i===8)continue;const t=i/10,x=120+360*t,y=140+2*56*t*(1-t)+8;
      poly(c,[[x-11,y],[x+11,y],[x,y+24]],cols[i%5]);}
    // stalls
    const stall=(x,awn)=>{c.fillStyle='#8a5a34';c.fillRect(x,300,128,14);c.fillRect(x+6,314,10,66);c.fillRect(x+112,314,10,66);
      for(let i=0;i<6;i++){c.fillStyle=i%2?awn:'#fff6e0';poly(c,[[x-6+i*23,262],[x+17+i*23,262],[x+11+i*23,300],[x-12+i*23,300]],c.fillStyle);}};
    stall(86,'#c74b3f'); stall(238,alt(1)?'#2f5d8f':'#f2b84b'); stall(428,'#2f7d6d');
    // goods
    const fruit=alt(3)?'#c73e3e':'#f08a2e';for(let i=0;i<7;i++)circ(c,104+(i%4)*22,282-Math.floor(i/4)*18,11,fruit);
    for(let i=0;i<6;i++)circ(c,168+(i%3)*20,286-Math.floor(i/3)*17,10,'#7dbb4a');
    c.fillStyle='#e8b84b';rr(c,256,272,44,26,6);c.fill();c.fillStyle='#c78f2e';rr(c,310,278,40,20,6);c.fill();
    if(alt(4)){circ(c,330,258,19,'#f7d774');circ(c,324,252,4,'#e0b84e');circ(c,338,264,4,'#e0b84e');}
    const bloom=alt(5)?'#8a5aa0':'#e86a8a';for(let i=0;i<8;i++){const x=448+(i%4)*26,y=284-Math.floor(i/4)*20;
      line(c,x,y+14,x,y,'#2f7d4a',3);circ(c,x,y,9,bloom);circ(c,x,y,3.5,'#fff3b0');}
    c.fillStyle='#d8c49a';c.fillRect(0,380,W,68);c.fillStyle='#c9b183';for(let x=0;x<W;x+=64)c.fillRect(x,404,52,5);
    person(c,210,428,1.05,alt(6)?'#2f7d6d':'#c74b3f','#26304a'); person(c,372,424,.95,'#2f5d8f','#f2b84b'); person(c,530,430,1,'#8a5aa0','#fff6e0');
    // dog
    ell(c,404,414,24,13,'#e8dcc8');circ(c,428,402,11,'#e8dcc8');ell(c,432,394,5,9,'#8a5a34');
    if(!alt(7))circ(c,398,410,8,'#8a5a34'); line(c,382,406,368,392,'#e8dcc8',6);
    c.fillStyle='#a06a3a';const bx=alt(8)?86:56;poly(c,[[bx,352],[bx+36,352],[bx+29,380],[bx+7,380]],'#a06a3a');
    if(alt(9)){ell(c,552,84,13,9,'#9aa3b8');circ(c,564,76,7,'#7d869c');poly(c,[[540,84],[528,78],[540,92]],'#7d869c');}
    else{ell(c,520,92,13,9,'#9aa3b8');circ(c,532,84,7,'#7d869c');}
  }},
{ name:'3 · Alpine Dusk', diffs:[
  {x:110,y:80,r:30,label:'the moon changed phase'},{x:330,y:150,r:34,label:'snow appeared on the middle peak'},
  {x:492,y:210,r:30,label:'the cable car moved'},{x:170,y:300,r:30,label:'the cabin chimney stopped smoking'},
  {x:420,y:330,r:28,label:'a pine lost its top'},{x:90,y:372,r:26,label:'the sled changed colour'},
  {x:286,y:396,r:26,label:'a snowman gained a scarf'},{x:520,y:400,r:26,label:'the lantern went out'},
  {x:228,y:214,r:26,label:'a window lit up'},{x:392,y:96,r:26,label:'a star appeared'}],
  paint(c,alt){
    sky(c,[[0,'#26355e'],[.5,'#7a5a8f'],[.78,'#e88a6a'],[1,'#f7c873']]);
    stars(c,7,60);
    if(alt(9)){c.fillStyle='#fff6d8';poly(c,[[392,80],[396,92],[408,92],[398,100],[402,112],[392,104],[382,112],[386,100],[376,92],[388,92]],'#fff6d8');}
    circ(c,110,80,26,'#fdf3d8'); if(alt(0))circ(c,122,72,22,'#2c3a63');
    poly(c,[[0,300],[150,140],[300,300]],'#4c527a'); poly(c,[[150,300],[330,120],[500,300]],'#5a5f8f');
    poly(c,[[380,300],[510,170],[596,300]],'#454b73');
    poly(c,[[128,168],[150,140],[172,168],[158,160],[150,172],[140,160]],'#fdf6e8');
    if(alt(1))poly(c,[[304,152],[330,120],[356,152],[342,143],[330,156],[317,143]],'#fdf6e8');
    poly(c,[[492,192],[510,170],[528,192],[517,185],[509,196],[501,185]],'#fdf6e8');
    // cable car line
    line(c,60,190,560,120,'rgba(20,24,40,.8)',2.5);
    const carX=alt(2)?492:430,carY=alt(2)?128:137;
    line(c,carX,carY,carX,carY+22,'#26304a',3);c.fillStyle='#c74b3f';rr(c,carX-24,carY+22,48,38,7);c.fill();
    c.fillStyle='#ffe9b8';c.fillRect(carX-18,carY+30,14,16);c.fillRect(carX+4,carY+30,14,16);
    c.fillStyle='#eef2f7';c.fillRect(0,300,W,148);
    ell(c,120,330,180,34,'#e2eaf2');ell(c,480,356,200,40,'#e8eff6');
    // cabin
    house(c,120,392,110,84,'#8a5a3a','#5a3d28','#ffd97a');
    c.fillStyle='#6d4525';c.fillRect(196,272,16,34);
    if(!alt(3)){c.fillStyle='rgba(240,240,245,.85)';circ(c,206,258,9,'rgba(240,240,245,.85)');circ(c,216,240,12,'rgba(240,240,245,.7)');circ(c,230,218,15,'rgba(240,240,245,.5)');}
    c.fillStyle=alt(8)?'#ffd97a':'#3a4460';c.fillRect(216,318,18,22);
    pine(c,66,398,1.15,'#2f5d4a'); pine(c,272,404,.95,'#356a52'); pine(c,330,396,1.25,'#2f5d4a');
    if(alt(4)){pine(c,420,392,.62,'#356a52');}else pine(c,420,392,1.1,'#356a52');
    pine(c,486,402,.9,'#2f5d4a'); pine(c,560,394,1.2,'#2a5342');
    // sled
    c.strokeStyle=alt(5)?'#2f5d8f':'#c74b3f';c.lineWidth=6;c.beginPath();c.moveTo(56,386);c.lineTo(112,386);c.quadraticCurveTo(126,386,124,372);c.stroke();
    line(c,66,386,66,368,'#8a5a34',5);line(c,102,386,102,368,'#8a5a34',5);c.fillStyle='#a06a3a';c.fillRect(58,362,56,8);
    // snowman
    circ(c,286,410,24,'#ffffff');circ(c,286,372,17,'#ffffff');circ(c,280,368,2.6,'#26304a');circ(c,292,368,2.6,'#26304a');
    poly(c,[[286,372],[302,376],[286,379]],'#f08a2e');
    if(alt(6)){c.fillStyle='#c74b3f';rr(c,268,384,36,10,5);c.fill();c.fillRect(294,390,10,24);}
    person(c,372,430,1,'#7a3a5e','#f2b84b');
    lamp(c,520,436,1.05,!alt(7));
  }},
{ name:'4 · Observatory Night', diffs:[
  {x:470,y:76,r:32,label:'Saturn lost its ring'},{x:150,y:96,r:30,label:'a constellation gained a star'},
  {x:308,y:190,r:32,label:'the telescope tilted'},{x:96,y:300,r:28,label:'a window went dark'},
  {x:452,y:318,r:28,label:'the owl turned its head'},{x:210,y:396,r:26,label:'a book changed colour'},
  {x:372,y:404,r:26,label:'the globe spun to another ocean'},{x:540,y:392,r:24,label:'a mug appeared'},
  {x:60,y:150,r:26,label:'the comet grew a longer tail'},{x:250,y:70,r:26,label:'the moon gained a crater'},
  {x:500,y:210,r:26,label:'a bat flew in'}],
  paint(c,alt){
    sky(c,[[0,'#0d1330'],[.65,'#1d2a52'],[1,'#33477a']]);
    stars(c,21,130);
    circ(c,250,70,24,'#fdf3d8'); if(alt(9)){circ(c,242,62,6,'#d8cba8');circ(c,258,80,4.5,'#d8cba8');}
    // comet
    circ(c,86,150,8,'#dff2ff');const tl=alt(8)?120:64;
    const g=c.createLinearGradient(86,150,86-tl,150-tl*.45);g.addColorStop(0,'rgba(190,230,255,.9)');g.addColorStop(1,'rgba(190,230,255,0)');
    c.fillStyle=g;poly(c,[[86,143],[86-tl,150-tl*.45],[86,157]],g);
    // constellation
    const pts=[[110,130],[140,104],[168,122],[192,88],[150,72]];
    c.strokeStyle='rgba(255,246,216,.55)';c.lineWidth=1.6;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();
    pts.forEach(p=>circ(c,p[0],p[1],3.6,'#fff6d8'));
    if(alt(1)){line(c,192,88,216,108,'rgba(255,246,216,.55)',1.6);circ(c,216,108,4.4,'#ffd97a');}
    // Saturn
    circ(c,470,76,24,'#e8c48a');c.fillStyle='#d8a86a';c.fillRect(448,70,44,7);
    if(!alt(0)){c.strokeStyle='#f2dcb0';c.lineWidth=6;c.beginPath();c.ellipse(470,80,46,13,-.28,0,7);c.stroke();}
    if(alt(10)){const bat=(x,y)=>{poly(c,[[x,y],[x-20,y-10],[x-14,y+2],[x-6,y-3],[x,y+4],[x+6,y-3],[x+14,y+2],[x+20,y-10]],'#141a2e');};bat(500,210);}
    poly(c,[[0,330],[180,272],[380,330],[596,286],[596,448],[0,448]],'#1a2340');
    pine(c,44,372,1.1,'#16283c');pine(c,556,380,1.25,'#16283c');pine(c,506,368,.9,'#1c3049');
    // observatory
    c.fillStyle='#c9cede';c.fillRect(196,300,190,112);
    c.beginPath();c.arc(291,300,98,Math.PI,0);c.fillStyle='#e6eaf2';c.fill();
    c.save();c.translate(291,300);c.rotate(alt(2)?-.52:-.3);
    c.fillStyle='#8a94ad';rr(c,-14,-168,28,120,8);c.fill();c.fillStyle='#5a647e';rr(c,-18,-176,36,20,6);c.fill();c.restore();
    c.fillStyle='#26304a';rr(c,272,352,38,60,6);c.fill();
    c.fillStyle=alt(3)?'#33405e':'#ffd97a';c.fillRect(84,286,26,32);
    c.fillStyle='#aab4c9';c.fillRect(74,268,46,150);poly(c,[[68,268],[126,268],[97,232]],'#8a94ad');
    c.fillStyle='#ffd97a';c.fillRect(88,330,18,22);
    // owl on a post
    line(c,452,412,452,348,'#4a3a28',7);ell(c,452,326,19,24,'#8a6a45');circ(c,452,304,15,'#a07a4e');
    const ex=alt(4)?7:0;circ(c,446+ex,302,5.5,'#fff6e0');circ(c,458+ex,302,5.5,'#fff6e0');
    circ(c,446+ex,302,2.6,'#141a2e');circ(c,458+ex,302,2.6,'#141a2e');
    poly(c,[[448+ex,308],[456+ex,308],[452+ex,314]],'#f2b84b');
    // foreground desk of charts
    c.fillStyle='#3a2e22';c.fillRect(120,404,360,44);
    c.fillStyle=alt(5)?'#2f7d6d':'#c74b3f';rr(c,186,382,46,26,3);c.fill();c.fillStyle='#f4ead5';c.fillRect(192,388,34,4);c.fillRect(192,396,26,4);
    circ(c,372,386,24,'#2f6d9f');ell(c,372,386,24,9,'#3f8ab5');
    c.fillStyle='#7dbb6a';if(alt(6)){ell(c,384,378,10,7,'#7dbb6a');ell(c,360,394,8,6,'#7dbb6a');}
    else{ell(c,360,378,11,8,'#7dbb6a');ell(c,386,396,7,5,'#7dbb6a');}
    line(c,372,410,372,424,'#8a6a45',5);
    if(alt(7)){c.fillStyle='#e86a8a';rr(c,528,380,24,26,4);c.fill();c.strokeStyle='#e86a8a';c.lineWidth=4;c.beginPath();c.arc(556,393,8,-1.2,1.2);c.stroke();}
    lamp(c,150,448,.95,true);
  }},
{ name:'5 · The Glasshouse', diffs:[
  {x:120,y:110,r:30,label:'a hanging fern vanished'},{x:320,y:86,r:30,label:'the glass dome gained a pane line'},
  {x:486,y:140,r:28,label:'a butterfly changed colour'},{x:150,y:280,r:32,label:'the big leaf plant grew a flower'},
  {x:330,y:300,r:30,label:'a terracotta pot cracked'},{x:488,y:300,r:30,label:'the fountain jet rose higher'},
  {x:220,y:398,r:26,label:'a watering can appeared'},{x:420,y:404,r:26,label:'the tortoise moved'},
  {x:70,y:392,r:24,label:'a mushroom sprouted'},{x:540,y:404,r:24,label:'a seed packet changed colour'},
  {x:262,y:190,r:26,label:'a bird nest appeared'}],
  paint(c,alt){
    sky(c,[[0,'#bfe6d8'],[.6,'#e6f4da'],[1,'#fdf6dc']]);
    // glass dome arcs
    c.strokeStyle='rgba(90,140,130,.55)';c.lineWidth=4;
    for(let i=0;i<5;i++){c.beginPath();c.arc(298,430,120+i*72,Math.PI,0);c.stroke();}
    for(let i=0;i<7;i++){const a=Math.PI+i*Math.PI/6;line(c,298,430,298+Math.cos(a)*408,430+Math.sin(a)*408,'rgba(90,140,130,.4)',3);}
    circ(c,86,64,24,'#fff3b0');
    c.fillStyle='#8fbf7a';c.fillRect(0,386,W,62);ell(c,150,404,220,30,'#7db369');ell(c,470,412,210,28,'#86ba72');
    // hanging ferns
    const fern=(x,y)=>{line(c,x,0,x,y,'#7a8a6a',2.5);c.fillStyle='#a06a3a';poly(c,[[x-18,y],[x+18,y],[x+11,y+24],[x-11,y+24]],'#a06a3a');
      c.strokeStyle='#3f7d4a';c.lineWidth=3.4;for(let i=-3;i<=3;i++){c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+i*16,y+22,x+i*22,y+44-Math.abs(i)*4);c.stroke();}};
    if(!alt(0))fern(120,86); fern(470,64); fern(298,44);
    if(alt(1))line(c,320,30,320,150,'rgba(70,120,115,.85)',5);
    // butterfly
    const bf=alt(2)?'#8a5aa0':'#f08a2e';ell(c,476,132,14,9,bf);ell(c,500,132,14,9,bf);ell(c,478,148,11,7,bf);ell(c,498,148,11,7,bf);
    ell(c,488,140,4,13,'#33402e');
    // nest
    tree(c,262,330,1.25,'#4a8a52');
    if(alt(10)){ell(c,262,196,24,11,'#8a6a45');circ(c,254,190,7,'#cfe6f2');circ(c,270,190,7,'#cfe6f2');}
    // big leaf plant
    const leaf=(x,y,a,s,col)=>{c.save();c.translate(x,y);c.rotate(a);ell(c,0,-34*s,17*s,38*s,col);c.restore();};
    leaf(150,330,-.7,1.2,'#2f7d4a');leaf(150,330,-.25,1.4,'#37935a');leaf(150,330,.25,1.35,'#2f7d4a');leaf(150,330,.7,1.15,'#43a065');
    if(alt(3)){for(let i=0;i<6;i++){const a=i*Math.PI/3;ell(c,150+Math.cos(a)*15,258+Math.sin(a)*15,11,7,'#e86a8a');}circ(c,150,258,8,'#ffd97a');}
    c.fillStyle='#b5653a';poly(c,[[122,330],[178,330],[168,386],[132,386]],'#b5653a');
    // pots row
    const pot=(x,y,s,col)=>{c.fillStyle=col;poly(c,[[x-26*s,y],[x+26*s,y],[x+19*s,y+42*s],[x-19*s,y+42*s]],col);c.fillRect(x-29*s,y-8*s,58*s,10*s);};
    pot(330,344,1,'#b5653a'); leaf(330,344,-.4,.8,'#37935a');leaf(330,344,.35,.85,'#2f7d4a');
    if(alt(4)){c.strokeStyle='#5a3320';c.lineWidth=3;c.beginPath();c.moveTo(318,352);c.lineTo(330,366);c.lineTo(322,380);c.stroke();}
    pot(84,362,.8,'#a85732');leaf(84,362,0,.7,'#43a065');
    // fountain
    ell(c,488,378,58,16,'#9fc6d8');c.fillStyle='#b8cdd8';rr(c,478,318,20,52,6);c.fill();ell(c,488,318,30,9,'#cfe0ea');
    const jet=alt(5)?86:48;c.strokeStyle='rgba(90,170,215,.9)';c.lineWidth=4;
    c.beginPath();c.moveTo(488,312);c.quadraticCurveTo(488,312-jet,488,312-jet+8);c.stroke();
    c.beginPath();c.moveTo(488,312);c.quadraticCurveTo(458,312-jet*.72,446,366);c.stroke();
    c.beginPath();c.moveTo(488,312);c.quadraticCurveTo(518,312-jet*.72,530,366);c.stroke();
    if(alt(6)){c.fillStyle='#2f7d8f';rr(c,202,386,38,26,6);c.fill();poly(c,[[240,392],[262,380],[264,388],[242,400]],'#2f7d8f');
      c.strokeStyle='#2f7d8f';c.lineWidth=5;c.beginPath();c.arc(202,398,11,1.4,4.6);c.stroke();}
    // tortoise
    const tx=alt(7)?448:420;ell(c,tx,416,26,15,'#5a7d4a');ell(c,tx,412,19,11,'#6d9459');
    circ(c,tx+30,412,8,'#8aa874');circ(c,tx+32,410,2,'#26304a');
    if(alt(8)){c.fillStyle='#f2e4c8';c.fillRect(66,398,9,18);ell(c,70,396,18,11,'#c74b3f');circ(c,62,392,3.4,'#fff6e0');circ(c,78,394,3,'#fff6e0');}
    c.fillStyle=alt(9)?'#2f5d8f':'#e8b84b';rr(c,524,386,32,42,3);c.fill();circ(c,540,402,9,'#e86a8a');c.fillStyle='#fff6e0';c.fillRect(530,416,20,4);
    person(c,368,442,.92,'#e8e2d2','#3f7d4a');
  }},
];

/* ---------- game state ---------- */
let level=0, found=new Set(), mistakes=0, hints=3, score=0, totalScore=0;
let seconds=0, timer=null, paused=false, over=false, combo=0, lastFindAt=0;
let ring={x:W/2,y:H/2,panel:0}, hintMark=null, flashes=[];
const params=new URLSearchParams(location.search);

function draw(){
  [[cvA,0],[cvB,1]].forEach(([cv,side])=>{
    const c=cv.getContext('2d'); c.clearRect(0,0,W,H);
    LEVELS[level].paint(c,id=>side===1);
    // window frame vignette
    c.strokeStyle='rgba(20,16,8,.35)';c.lineWidth=10;c.strokeRect(0,0,W,H);
    LEVELS[level].diffs.forEach((d,i)=>{
      if(found.has(i)){
        c.strokeStyle='#ffd94b';c.lineWidth=4.5;c.beginPath();c.arc(d.x,d.y,d.r*.82,0,7);c.stroke();
        c.strokeStyle='rgba(255,217,75,.45)';c.lineWidth=9;c.beginPath();c.arc(d.x,d.y,d.r*.82,0,7);c.stroke();
        circ(c,d.x+d.r*.58,d.y-d.r*.58,11,'#ffd94b');
        c.fillStyle='#221a08';c.font='bold 13px system-ui';c.textAlign='center';c.fillText('✓',d.x+d.r*.58,d.y-d.r*.58+4.5);
      }
    });
    if(hintMark && Date.now()<hintMark.until){
      const d=LEVELS[level].diffs[hintMark.id],p=1+Math.sin(Date.now()/130)*.12;
      c.strokeStyle='#7ee2ff';c.lineWidth=4;c.setLineDash([9,7]);
      c.beginPath();c.arc(d.x,d.y,d.r*1.25*p,0,7);c.stroke();c.setLineDash([]);
    }
    flashes=flashes.filter(f=>Date.now()-f.at<650);
    flashes.filter(f=>f.panel===side).forEach(f=>{
      const k=(Date.now()-f.at)/650;c.strokeStyle=f.ok?'rgba(140,255,170,'+(1-k)+')':'rgba(255,110,110,'+(1-k)+')';
      c.lineWidth=4;c.beginPath();c.arc(f.x,f.y,12+k*30,0,7);c.stroke();
      if(!f.ok){line(c,f.x-11,f.y-11,f.x+11,f.y+11,c.strokeStyle,4);line(c,f.x+11,f.y-11,f.x-11,f.y+11,c.strokeStyle,4);}
    });
    if(ring.panel===side && !over){
      c.strokeStyle='rgba(242,184,75,.95)';c.lineWidth=3;c.beginPath();c.arc(ring.x,ring.y,17,0,7);c.stroke();
      line(c,ring.x-25,ring.y,ring.x-10,ring.y,'rgba(242,184,75,.95)',3);line(c,ring.x+10,ring.y,ring.x+25,ring.y,'rgba(242,184,75,.95)',3);
      line(c,ring.x,ring.y-25,ring.x,ring.y-10,'rgba(242,184,75,.95)',3);line(c,ring.x,ring.y+10,ring.x,ring.y+25,'rgba(242,184,75,.95)',3);
    }
    if(paused){c.fillStyle='rgba(10,12,24,.72)';c.fillRect(0,0,W,H);
      c.fillStyle='#ffd97a';c.font='44px Georgia';c.textAlign='center';c.fillText('Paused',W/2,H/2);}
  });
  const total=LEVELS[level].diffs.length;
  $('remain').textContent=total-found.size;
  $('found').textContent=found.size+' / '+total;
  $('score').textContent=totalScore+score;
  $('time').textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
  $('dots').textContent=LEVELS[level].diffs.map((_,i)=>found.has(i)?'●':'○').join('');
  $('hintBtn').textContent='Hint ('+hints+')'; $('hintBtn').disabled=hints<=0||over;
  document.querySelectorAll('#tabs button').forEach((b,i)=>b.classList.toggle('on',i===level));
}

/* ---------- sound ---------- */
let AC=null;
function tone(f,t0,dur,type,vol){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain();
  o.type=type||'sine';o.frequency.value=f;g.gain.setValueAtTime(vol||.12,AC.currentTime+t0);
  g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+t0+dur);
  o.connect(g).connect(AC.destination);o.start(AC.currentTime+t0);o.stop(AC.currentTime+t0+dur);}
function sfx(kind){
  try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();}catch(e){return;}
  if(kind==='find'){tone(880,0,.16);tone(1318,.09,.22);}
  else if(kind==='miss'){tone(196,0,.2,'triangle',.1);}
  else if(kind==='win'){[523,659,784,1046].forEach((f,i)=>tone(f,i*.13,.3));}
  else if(kind==='hint'){tone(1568,0,.14,'sine',.07);}
}

/* ---------- play ---------- */
function say(t){$('msg').textContent=t;}
function startLevel(i,keepScore){
  level=i;found=new Set();mistakes=0;hints=3;score=0;seconds=0;paused=false;over=false;combo=0;hintMark=null;flashes=[];
  if(!keepScore)totalScore=0;
  $('overlay').style.display='none';$('pauseBtn').textContent='Pause';
  say('Stop '+(i+1)+' of 5 — '+LEVELS[i].diffs.length+' details changed between the windows.');
  clearInterval(timer);timer=setInterval(()=>{if(!paused&&!over){seconds++;draw();}},1000);
  draw();
}
function mark(x,y,panel){
  if(paused||over)return;
  const d=LEVELS[level].diffs.findIndex((dd,i)=>!found.has(i)&&Math.hypot(dd.x-x,dd.y-y)<=dd.r+8);
  if(d>=0){
    found.add(d);
    const now=Date.now();combo=(now-lastFindAt<9000)?combo+1:0;lastFindAt=now;
    const pts=100+combo*25;score+=pts;
    flashes.push({x,y,panel,ok:true,at:now});sfx('find');
    const left=LEVELS[level].diffs.length-found.size;
    say('Found it — '+LEVELS[level].diffs[d].label+'. +'+pts+(combo?'  (combo ×'+(combo+1)+')':'')
      +(left?'  '+left+' still hiding.':''));
    if(left===0)finish();
  }else{
    const already=LEVELS[level].diffs.some((dd,i)=>found.has(i)&&Math.hypot(dd.x-x,dd.y-y)<=dd.r+8);
    if(already){say('That one is already circled — keep looking.');return;}
    mistakes++;combo=0;score=Math.max(0,score-25);seconds+=5;
    flashes.push({x,y,panel,ok:false,at:Date.now()});sfx('miss');
    say('Nothing changed there. −25 points, +5 seconds.');
  }
  draw();
}
function finish(){
  over=true;const bonus=Math.max(0,600-seconds*2-mistakes*30);score+=bonus;totalScore+=score;
  sfx('win');draw();
  const last=level===LEVELS.length-1;
  $('ovTitle').textContent=last?'Journey complete!':'Stop complete!';
  $('ovText').innerHTML=(last?'All five stops, every changed detail found.<br>':'Every difference at '+LEVELS[level].name.split('· ')[1]+' is circled.<br>')
    +'Time '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')+' · mistakes '+mistakes+' · time bonus +'+bonus
    +'<br><b>Total score: '+totalScore+'</b>';
  $('ovBtn').textContent=last?'Ride again from Harbor Dawn':'Next stop →';
  $('overlay').style.display='flex';
  $('ovBtn').onclick=()=>startLevel(last?0:level+1,!last);
}
function useHint(){
  if(hints<=0||over||paused)return;
  const left=LEVELS[level].diffs.map((_,i)=>i).filter(i=>!found.has(i));
  if(!left.length)return;
  hints--;score=Math.max(0,score-40);
  hintMark={id:left[Math.floor(Math.random()*left.length)],until:Date.now()+2600};
  sfx('hint');say('The conductor taps the glass… watch for the blue ring. (−40)');
  const iv=setInterval(()=>{draw();if(Date.now()>hintMark.until)clearInterval(iv);},90);
  draw();
}
[[cvA,0],[cvB,1]].forEach(([cv,side])=>{
  cv.addEventListener('click',e=>{
    const r=cv.getBoundingClientRect();
    const x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;
    ring={x,y,panel:side};mark(x,y,side);
  });
  cv.parentElement.addEventListener('focus',()=>{ring.panel=side;draw();});
});
document.addEventListener('keydown',e=>{
  const step=e.shiftKey?26:12;let used=true;
  if(e.key==='ArrowLeft')ring.x=Math.max(8,ring.x-step);
  else if(e.key==='ArrowRight')ring.x=Math.min(W-8,ring.x+step);
  else if(e.key==='ArrowUp')ring.y=Math.max(8,ring.y-step);
  else if(e.key==='ArrowDown')ring.y=Math.min(H-8,ring.y+step);
  else if(e.key==='Enter'||e.key===' ')mark(ring.x,ring.y,ring.panel);
  else if(e.key==='Tab'){ring.panel=1-ring.panel;}
  else if(e.key==='h'||e.key==='H')useHint();
  else if(e.key==='p'||e.key==='P')togglePause();
  else used=false;
  if(used){e.preventDefault();draw();}
});
function togglePause(){if(over)return;paused=!paused;$('pauseBtn').textContent=paused?'Resume':'Pause';draw();}
$('hintBtn').onclick=useHint;
$('pauseBtn').onclick=togglePause;
$('restartBtn').onclick=()=>startLevel(level,true);
LEVELS.forEach((L,i)=>{const b=document.createElement('button');b.textContent=L.name;
  b.onclick=()=>startLevel(i,true);$('tabs').appendChild(b);});

/* screenshot staging: real game state, pre-found markers, several unfound */
const shot=params.get('shot');
if(shot==='start'){startLevel(0);[0,3,6].forEach(i=>found.add(i));score=325;seconds=74;
  say('Found it — the cat changed colour. 6 details still hiding.');}
else if(shot==='play'){startLevel(1);[1,3,5,7].forEach(i=>found.add(i));score=450;seconds=128;
  say('Found it — the flower stall swapped its blooms. 6 details still hiding.');}
else if(shot==='play2'){startLevel(3);[0,2,4,6,9].forEach(i=>found.add(i));score=575;seconds=186;
  say('Found it — Saturn lost its ring. 6 details still hiding.');}
else if(shot==='end'){startLevel(4);LEVELS[4].diffs.forEach((_,i)=>found.add(i));
  seconds=243;mistakes=2;score=1100;totalScore=0;finish();}
else startLevel(0);
clearInterval(timer); /* screenshots and first paint stay still; play restarts it below */
if(!shot)timer=setInterval(()=>{if(!paused&&!over){seconds++;draw();}},1000);
draw();
