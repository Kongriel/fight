// Animerede lag fra Fightz Knockout HD. Ingen kampregler i denne fil.
const drawKnockoutLayer = (() => {
const curves=new Map();
function drawStage(c,sprite,n,t,w,h,events){
 const tau=Math.PI*2,{sin,cos,PI}=Math, a=t*tau/8;
 c.save(); c.scale(w/832,h/468);
 c.beginPath();c.rect(0,0,832,468);c.clip();

 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.lineJoin='round';c.lineCap='round';
 const ink=['#092035','#100e27','#230e26','#1a1025'][n];
 function at(x,y,r=0,s=1,sy=s){c.save();c.translate(x,y);c.rotate(r);c.scale(s,sy)}
 const end=()=>c.restore();
 function path(d,f,b=null,z=1.6){
  let p=d;if(typeof d==='string'){p=curves.get(d);if(!p){p=new Path2D(d);if(curves.size<600)curves.set(d,p)}}
  if(f){c.fillStyle=f;c.fill(p)}
  if(b){c.lineWidth=z;c.strokeStyle=b;c.stroke(p)}
 }
 function poly(coords,f,b=null,z=1.4){let p=new Path2D();for(let i=0;i<coords.length;i+=2)i?p.lineTo(coords[i],coords[i+1]):p.moveTo(coords[0],coords[1]);p.closePath();path(p,f,b,z)}
 const edge=(d,b=ink,z=1.6)=>path(d,null,b,z);
 const shape=(d,f,z=1.8)=>path(d,f,ink,z);
 function oval(x,y,rx,ry,f,b=null,z=1.4,r=0){let p=new Path2D();p.ellipse(x,y,rx,ry,r,0,tau);path(p,f,b,z)}
 function glow(x,y,r,color){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
 function flare(x,y,s,k){at(x,y,0,s);glow(0,0,12,k);path('M-8 0L-1-1L0-7L1-1L8 0L1 1L0 7L-1 1Z','#fffeda');end()}
 function band(x,y,x2,y2,...colors){let g=c.createLinearGradient(x,y,x2,y2);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
 function star(x,y,r,f){let q=[];for(let i=0;i<10;i++){let b=i*PI/5,m=i%2?.42*r:r;q.push(x+sin(b)*m,y-cos(b)*m)}poly(q,f)}

 function arc(x,y,r,b,span,line,color){c.beginPath();c.arc(x,y,r,b,b+span);c.strokeStyle=color;c.lineWidth=line;c.stroke()}
 function mist(x,y,rx,ry,col){at(x,y,0,rx,ry);glow(0,0,1,col);end()}
 if(n===0){
  at(170+9*sin(a),87+5*sin(2*a),.031*cos(2*a));
  function orb(i,b){
   if(i===3 && events.orb) return;
   let s=1+sin(b)*.16;
   at(157*cos(b),69*sin(b),0,s);
   glow(0,0,17,'#ffb028a5');
   let g=c.createRadialGradient(-3,-4,0,0,0,8.5);
   ['#fff992','#ffbd00','#ff7b00','#e04a08','#ffbc1c'].forEach((col,j)=>g.addColorStop(j*.25,col));
   oval(0,0,8.5,8.5,g,'#9b4106',.82);
   for(let j=0;j<=i;j++)star(i===0?0:3.85*sin(j*tau/(i+1)),i===0?0:3.85*cos(j*tau/(i+1)),i>3?1.5:2.35,'#c92604');
   arc(0,0,7.8,2.52,2.5,1.3,'#fff6a6');oval(-3.6,-4.8,2.6,1.15,'#fffff8',null,0,-.55);arc(0,0,6.6,.25,1.1,.7,'#ffdd72');
   if(cos(4*a+i)>.88)flare(5,-6,.62,'#ffc237af');end()
  }
  for(let i=0;i<7;i++){let b=a-.55+i*tau/7;if(sin(b)<0 || cos(b)>.94)orb(i,b)}
  mist(-16,55,135,21,'#c4ebff7a');
  c.drawImage(sprite,-153,-76.5,306,153);
  glow(108,-16,6+sin(a*4),'#ff3a1780');
  for(let i=0;i<7;i++){let b=a-.55+i*tau/7;if(sin(b)>=0 && cos(b)<=.94)orb(i,b)}
  for(let i=0;i<18;i++){
   let f=(a/tau*2+i*.378)%1;
   let x=135-f*291,y=40*sin(i*93+f*4)+19;
   if(i%4===0)flare(x,y,.42*sin(f*PI),'#ffda32aa');
   else oval(x,y,.8,.65,'#fff8bcaf')
  }
  end()
 }
 if(n===1){
  for(let i=0;i<34;i++){let b=cos(i*13+3*a);if(b>.72)flare(13+(i*241)%790,4+(i*147)%200,(b-.72)*2,'#90cbff')}
  for(let x of [348,486]){glow(x,197,17+5*sin(18*a),'#97fdffcf');mist(x,205,5,21+6*sin(20*a),'#73ddffcc')}
  const u=t%4;if(u<1.6){
    const x=370-246*u,y=132*u-30;
    at(x,y);let g=band(0,0,78,-42,'#fff','#85ffff8e','#a47bff00');poly([0,-1,78,-42,0,1],g);glow(0,0,9,'#f7ffff');end()
  }
  const x=416-4*cos(2*a);
  mist(x,154,122,8,'#080619f5');
  at(x,154,.008*cos(2*a));
  c.drawImage(sprite,-121,-121,242,121);
  glow(-71,-52,8+3*cos(3*a),'#1fe9ff9d');
  glow(45,-104,17+4*cos(3*a),'#ca27ff91');
  for(let i=0;i<8;i++){let b=(2*t/8+i*.221)%1;glow(38+i*2+4*sin(5*b+i),-85-45*b,2.5*sin(b*PI),'#ed86ff')}
  end()
 }
 if(n===2){
  const dark='#1b1024',line='#4c091e',silver='#c5d6ec',hot='#ffedbe',blue='#6be9ff';
  const red=(r=10,x=0)=>band(x,-r,x+1,r,'#ff994d','#f83d2d','#ff8170','#d81021','#96001e','#460622','#220d2a','#a7294b');
  const au=(r=9)=>band(-3,-r,1,r,'#ffa725','#fff6ae','#fff6dd','#ffc34b','#ce6507','#762710','#f2a444');
  const steel=band(0,-10,0,11,'#101324','#323647','#8097b4','#182037','#0a1020');
  const armor=(d,f,z=1.15)=>path(d,f,dark,z);
  const gleam=(d,col=hot,z=.85)=>edge(d,col,z);
  const seam=(d,col=line,z=.75)=>edge(d,col,z);
  function engine(x,y,s,L){
   at(x,y,0,s);let l=L*(1+.07*sin(29*a+x)+.03*cos(14*a));
   mist(-22,0,47,19,'#31d7ffaf');mist(-55,0,93,13,'#316dff78');
   poly([2,-7,-l*.34,-4,-l,0,-l*.37,5,0,7],band(0,0,-l,0,'#e3ffff','#8bfbff','#22a6ffe0','#575bff00'));
   poly([1,-3,-l*.82,0,1,3],band(0,0,-l,0,'#fff','#e8feff','#bdfdff00'));
   for(let j=0;j<7;j++){
    const q=(j*.327+t*.5)%1,d=-q*l,r=sin(j*3)*6*(1+q);
    mist(d,r,8,1,'#c7fcff88');
   }
   oval(-1,0,3,7,'white');glow(-1,0,15,'#99ffffdc');end()
  }
  at(173+28*sin(a)+7*cos(2*a),76+7*sin(2*a),-.235+.052*cos(2*a),.94);
  function leg(x,y,r,k,b){
   at(x,y,r,k);
   armor('M7-11L-13-13Q-27-12-43-7L-51-6L-52 6L-28 11L-16 13L7 9Z',red(13));
   armor('M-16-9L-34-8L-45-4L-44 5L-28 9L-16 7L-7-3Z',au());
   path('M-10-2L-15 6L-32 8L-40 5L-24 5Z','#b85b19');
   gleam('M-15-8L-29-8L-42-4M-32 1L-14-2','#fffac8',1.2);
   seam('M-16-9L-20-4L-23 6L-33 9M-40-5L-37-1L-40 5');
   armor('M-6-12L0-10L4-3L-2 6L-15 10L-8-3Z',red());
   seam('M-16 9L-28 11L-41 8',silver);
   at(-45,0,b);
   armor('M-2-8L-16-10Q-25-10-33-6L-45-7L-50 0L-41 6L-20 9L-8 9L2 6Z',red());
   armor('M-7-6L-16-7L-33-3L-36 1L-24 3L-13 0Z',red(7));
   path('M-13 2L-23 5L-38 4L-31 6L-18 7Z','#641236');
   gleam('M-12-7L-22-7L-32-4M-30-2L-14-5','#ffc797');
   armor('M-38-6L-50-12L-55-8L-56 4L-49 10L-41 7L-35 3Z',red(9));
   seam('M-47-10L-44-4L-45 4L-49 9M-37-4L-40 2L-39 6');
   gleam('M-52-8L-48-8L-45-5M-34 5L-22 8',silver);
   armor('M-9-5L-4-9L4-8L8-2L5 6L-4 8L-10 4Z',steel);
   armor('M-7-5L-1-8L6-5L4 3L-3 6L-7 2Z',red(7));gleam('M-6-4L-2-6L4-5');engine(-56,-1,.86,103);
   end();end()
  }
  leg(-19,-8,.09+.05*sin(2*a),.89,.34+.04*cos(3*a));
  leg(-25,7,-.13+.045*sin(2*a+.8),1,-.04);
  at(20,-12,.05*cos(2*a));
  armor('M6-9L24-11L45-8L47 4L23 10L8 9Z',au(11));
  armor('M23-10L34-8L40-1L38 6L31 8L32 0Z',red());
  seam('M28-8L34-2L34 5M40-7L42 0L41 6M44-7L46-1L45 4',dark,1);
  armor('M40-9L50-12Q58-14 68-10L79-8L80 6L65 7L49 10L43 7L46-2Z',red(12));
  armor('M48-8L60-10L75-6L67-3L49-3Z',red(9));
  gleam('M48-9L58-11L71-8M50-5L59-6M44-7L47-3',hot);
  seam('M51 4L65 1L76 2M52 6L67 5L76 3',silver,.6);
  armor('M72-9L79-8L82-1L79 6L73 6L76-1Z',au(8));
  armor('M79-8L89-12L99-11L105-6L104 3L98 8L86 8L78 3Z',red());
  for(let i=0;i<4;i++){at(92+2*sin(PI*i/3),-10+i*4.45,0,1-i*.04);armor('M-2 1L2-1L9 0L12 3L10 5L-1 4Z',band(0,0,0,5,'#ff8968','#c50e16','#550525'),.85);gleam('M2 0L8 1');seam('M5 1L6 4');end()}
  armor('M79-3L84-6L91-5L94 2L88 6L81 3Z',red(7));gleam('M81-3L86-5L90-4');end();
  armor('M-43-6L-35-14L-12-15L10-24L31-20L39-10L32 11L15 21L-4 18L-21 12L-36 12L-43 4Z',steel,1.8);
  for(let i=0;i<4;i++){at(-34+i*8,0,0,1+i*.12);armor('M-5-9L4-12L10-8L8 2L3 11L-3 10L1 3L2-4Z',red(12));
   path('M-2-6L6-8L8-5L5-4Z','#ffa377');seam('M-1 8L5 6L8 0');gleam('M1 3L4 0M-2 9L3 10',silver,.8);end()}
  armor('M-10-11Q3-23 20-20L28-13L34 6L22 17L14 22L2 20L-8 11L-12 0Z',red(20),1.6);
  armor('M-10-8L5-16L16-13L22-6L14 4L4 9L-6 4Z',band(-2,-13,7,9,'#861024','#ff4837','#ec1322','#8e0a1c','#400826'));
  path('M-6-6L1-11L12-9L1-8L-2-4Z','#ffb085');
  armor('M-11 0L-1 4L6 17L-3 12Z',au(13));seam('M-4 1L2 4L9 15L18 17L25 12L31 7',dark,1.5);
  gleam('M3 8L9 17L15 19M23 13L31 6','#fe8053');
  oval(15,2,7.8,8.7,steel,ink,1.3);oval(15,2,6.1,7.1,'#ecffff',blue,.9);
  glow(15,2,18,'#3edfffaf');flare(15,2,1.2,'#acffff');
  at(-3,-17,.085*sin(2*a)+.11);
  armor('M7-8L-11-11L-30-7L-32 8L-15 10L7 5Z',au());
  armor('M-18-9L-25-8L-30-3L-29 6L-21 9L-16 6L-20 2Z',steel);
  gleam('M-12-7L-19-6M-12-1L-17 1',hot);
  armor('M-25-8L-37-10L-53-5L-56 7L-35 10L-25 7L-28 3Z',red(10));
  seam('M-28 3L-41 4L-52 2M-36 7L-48 5');gleam('M-27-6L-38-8L-51-4M-32-4L-45-4','#ffb990');
  armor('M-52-5L-58-9L-65-6L-67 9L-59 8L-53 11L-48 3Z',red());
  engine(-66,1,.77,65);
  armor('M-13 1Q-13-14 0-16Q14-19 22-6L19 4L9 9L-6 9Z',red(15),1.6);
  path('M-12-2Q-8-16 4-15L13-12L5-12L-7-7Z','#ff6854');
  gleam('M-10-7Q-2-16 9-13M-7-6L1-9L10-8',hot,1.2);
  armor('M-10 1L-4 5L6 6L17 2L22-5L20 4L8 10L-6 9Z',red(6));
  seam('M-5 1L8 2L17-3M5-11L13-9L16-6');gleam('M-4 6L6 8L14 5',silver,.72);end();
  at(33,-8,.52+.04*sin(2*a),1.05);
  armor('M-16 0Q-18-15-6-18Q6-22 14-13L17-6L15 9L10 17L0 18L-12 11Z',band(-14,-16,11,15,hot,'#ff4537','#bd0b16','#780821','#280823'),1.8);
  armor('M-10-10L-6-14L-2-14L0-7L8-7L10-14L13-12L15-8L14 0L11 5L12 10L9 15L1 15L-3 9L-8 5L-10-2Z',band(-7,-8,8,12,'#ffc347','#fff69c','#ffbe32','#bd5b0d','#faca51'),1.05);
  path('M-9-9L-5-13L-3-13L-2-6L-7-3Z M9-6L11-12L13-10L13-5L7-2Z','#fff6af');
  path('M-6 4L1 5L4 11L2 13L-1 8Z M12 4L8 5L9 12L11 11Z','#93431a');
  path('M1 4L5 1L8 4L9 9L4 8Z','#ffe786');seam('M-8-4L3-1L7-1L14-4M-2-16L7-16L6-9L1-9');
  edge('M-7 0L2 2.8M8 3L14 0',ink,3.8);edge('M-6 0L2 2.6M8 3L14 0','#eaffff',1.9);
  seam('M1 12L3 10L9 10L10 11M-8 6L-4 12L0 14',dark,1.2);
  oval(-13,1,3.1,5.2,steel,ink,1);oval(-13,1,2.1,4,red(5));gleam('M-12-10Q-9-18 2-18M-9-10L-6-13',hot,1);
  glow(-2,1,8,'#00cbff9a');glow(11,1,7,'#00deff9e');end();end()
 }

 end()
}
return drawStage;
})();
