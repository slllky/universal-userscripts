// Independent, deterministic fire layers. Origin is the foot anchor, +x faces
// forward. The painter mirrors both layers with the current sprite direction.
const PatrolFlames=(()=>{
  'use strict';
  const {sin,cos,PI}=Math;
  const clamp=t=>Math.max(0,Math.min(1,t));
  const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
  const colors=['#991c28','#ed3015','#ff7516','#ffca28','#fff9bb'];
  function fill(c,color){c.closePath();c.fillStyle=color;c.fill();}
  function poly(c,color,points){
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    fill(c,color);
  }
  function glow(c,x,y,r,alpha){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'#ffcb48');g.addColorStop(.48,'#ff6a19');g.addColorStop(1,'#ff301000');
    c.save();c.globalAlpha*=alpha;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
  }
  // A curling tongue with a split tip and a folded inner edge. Each hot
  // contour narrows toward its root to keep fine, bright streaks in motion.
  function tongue(c,x,y,angle,length,width,bend,small=false){
    if(length<.4||width<.2)return;
    c.save();c.translate(x,y);c.rotate(angle);c.scale(length/100,width/20);
    for(let k=0;k<5;k+=small?2:1){
      const long=1-k*.105,thick=1-k*.19,b=bend*long;
      c.save();c.scale(long,thick);c.beginPath();c.moveTo(-5,0);
      c.bezierCurveTo(0,-13,24,-24,59,b-9);
      c.quadraticCurveTo(48,b-6,45,b-2);
      c.bezierCurveTo(67,b-10,83,b+8,102,b*.34);
      c.bezierCurveTo(82,b+22,61,b+4,38,10);
      c.quadraticCurveTo(48,11,57,9);
      c.bezierCurveTo(35,17,7,23,-5,0);
      fill(c,colors[k]);c.restore();
    }
    c.restore();
  }
  function crescent(c,x,y,rx,ry,start,end,width,phase,small){
    if(Math.abs(end-start)<.01)return;
    c.save();c.translate(x,y);
    const n=small?32:66;
    for(let k=0;k<5;k+=small?2:1){
      c.beginPath();
      for(const side of [1,-1]){
        for(let i=0;i<=n;i++){
          const u=side===1?i/n:1-i/n;
          const a=start+(end-start)*(u+(1-u)*.034*k);
          const tooth=Math.pow(.5+.5*sin(a*9-phase*10),3);
          const radius=width*(1-.205*k)*Math.pow(sin(PI*u),.55);
          const r=side*radius*(side===1?.76+tooth*.58:1.04)+k*.5;
          const X=(rx+r)*cos(a),Y=(ry+r)*sin(a);
          if(!i&&side===1)c.moveTo(X,Y);else c.lineTo(X,Y);
        }
      }
      fill(c,colors[k]);
    }
    c.restore();
  }
  function wheel(c,t,small){
    const head=-3.5+ease((t-.02)/.72)*6.6;
    const tail=-3.6+ease((t-.43)/.62)*6.6;
    const r=41+16*ease(t*2)+9*t;
    for(let i=0;i<(small?4:10);i++){
      const a=head-i*.55;
      if(a<tail)break;
      tongue(c,6+r*cos(a),-50+.82*r*sin(a),a-.88,
        27+20*sin(4*i+11*t)**2,10+3*sin(9*t+i),-12,small);
    }
    crescent(c,6,-50,r,.82*r,tail,head,15,t,small);
    if(!small)crescent(c,6,-50,r-15,r*.82-12,tail+.08,head-.1,3,t,false);
  }
  function comet(c,t,small){
    const x=7+ease((t-.12)/.66)*97, y=-36-7*sin(t*PI);
    for(let i=-2;i<=2;i++){
      if(small && Math.abs(i)===2)continue;
      const len=100+x*.50+(2-Math.abs(i))*17+18*sin(14*t+i*3);
      tongue(c,x-6,y+i*4,PI+i*.115,len,17-i*i,12*sin(t*15+i),small);
    }
    if(!small){
      for(let i=0;i<5;i++){
        const k=(t*1.35+i*.26)%1;
        tongue(c,x-74-k*92,y-2-i*4,PI+.45-.15*sin(t*18+i),28+k*37,7*(1-k),14*cos(t*16+i));
      }
    }
    const tip=34+11*sin(t*PI);
    for(let i=0;i<5;i+=small?2:1){
      const w=20-4*i;
      poly(c,colors[i],[x-63,y,x-8,y-w,x+tip-3*i,y-4,x-4,y+w*.68]);
    }
    if(!small)crescent(c,x-5,y,24,31,-1.75,1.32,5,t,false);
  }
  function wings(c,t,small){
    const spread=ease(t*2.55),lift=ease((t-.2)*1.45);
    for(const sign of [-1,1]){
      c.save();c.scale(sign,1);
      for(let i=0;i<6;i+=small?2:1){
        const p=i/5;
        const angle=-1.48+spread*(.65+p*.87)-lift*.55+.07*sin(t*14+i);
        const len=(123-p*55)*(.32+.68*spread);
        tongue(c,sign*2+9,-38+p*23,angle,len,15-p*6,17-9*lift,small);
      }
      if(!small){
        crescent(c,11,-78,60+lift*20,50,1.72,-.32-lift,6,t,false);
        tongue(c,15,-33,-.93-lift*.63,70,6,-9);
      }
      c.restore();
    }
  }
  function cascade(c,t,small){
    for(let i=0;i<5;i++){
      const p=clamp((t-.066*i)/.7);
      const swell=Math.pow(sin(PI*p),.75);
      const x=7+i*25;
      if(swell<.01)continue;
      const h=(60+65*sin(PI*i/4))*swell;
      tongue(c,x,-3,-1.23-.16*sin(t*17+i),h,17*swell,16*sin(t*20+i*2),small);
      if(!small)tongue(c,x+4,-4,-1.83,h*.57,8*swell,12*cos(t*19+i));
    }
    tongue(c,-17,-6,-.045,161*ease(t*2.8),6,5*sin(t*12),small);
  }
  function wolf(c,t,small){
    const x=12+ease((t-.03)/.83)*103;
    const y=-42-21*sin(PI*t);
    crescent(c,x*.49,-71,x*.54,43,PI-.42,.45,11,t,small);
    tongue(c,x-14,y+2,PI-.24,x+53,14,9*sin(t*17),small);
    c.save();c.translate(x,y);c.rotate(-.22+.35*t);
    // The mane trails independently from the upper and lower jaws.
    for(let i=-2;i<=2;i++){
      tongue(c,0,4+i*8,PI+i*.19,85+x*.45-10*Math.abs(i)+18*sin(14*t+i),19,10*cos(t*18+i),small);
    }
    poly(c,colors[0],[-40,-17,-18,-18,-30,-48,-3,-32,0,-41,11,-26,24,-17,45,-13,39,1,8,8,-17,28,-43,16,-29,6,-48,1]);
    poly(c,colors[1],[-42,-8,-17,-15,-26,-43,4,-23,2,-35,15,-20,27,-13,43,-11,38,-2,8,5,-19,23,-10,8,-33,14,-21,0]);
    poly(c,colors[3],[-27,-4,-10,-13,-20,-33,7,-18,21,-15,14,-11,41,-9,31,-4,4,3,-18,17,-6,4,-34,9,-14,-2]);
    poly(c,colors[4],[-7,0,11,-6,33,-6,28,-3,27,5,23,0,16,2,13,9,9,3,-12,13]);
    poly(c,'#6d1822',[-10,-20,17,-10,9,-6,3,-8]);
    poly(c,'#fffbd3',[0,-15,12,-10,6,-10]);
    poly(c,'#69202b',[32,-13,44,-12,39,-6]);
    c.translate(1,7);c.rotate(.2+.35*sin(PI*t));
    poly(c,colors[0],[-24,10,2,1,36,-1,29,10,4,14,-31,26]);
    poly(c,colors[2],[-23,13,2,3,33,0,21,8,-20,20]);
    poly(c,colors[4],[3,4,23,-1,26,-6,28,3,-4,8]);
    c.restore();
  }
  const tracks={sunwheel:wheel,comet,phoenix:wings,pyre:cascade,wolf};
  function draw(c,{id,progress:t},level,front,fit=1,contact){
    const small=level==='subtle';
    if(!Object.hasOwn(tracks,id)||!(t>0&&t<1)||level==='off')return;
    const power=ease(t/.24)*(1-ease((t-.66)/.34));
    c.globalAlpha*=power*(small?.72:1);
    // The flare lands at the opponent's height even during an airborne strike.
    if(front && !small && Math.abs(t-.54)<1/6){
      const x=contact?.x??42,y=contact?.y??(id==='phoenix'?-62:-34);
      const r=(contact?13:19)*(1-Math.abs(t-.54)*6);
      glow(c,x,y,r*1.7,.72);
      poly(c,'#fffbd7',[x-r,y,x-3,y-2,x+4,y-r*1.55,x+3,y-2,x+r,y,x+3,y+2,x-4,y+r*1.5,x-3,y+2]);
    }
    c.translate(0,-35);c.scale(fit,fit);c.translate(0,35);
    if(!front){
      if(!small)glow(c,26,-44,105,.37);
      c.save();
      const scale=(.62+.38*ease(t/.33))*(small?.77:1);
      c.translate(0,-35);c.scale(scale,scale);c.translate(0,35);
      tracks[id](c,t,small);c.restore();
      return;
    }
    if(id==='sunwheel')crescent(c,6,-53,57,49,.08+t*.74,.4+t*2.2,6,t,small);
    if(id==='comet')tongue(c,45,-29,PI-.09,104,4,7,small);
    for(let i=0;i<(small?5:30);i++){
      const age=(t*1.25+i*.618)%1, a=i*2.39996;
      const x=19+cos(a)*(29+age*89)+t*24;
      const y=-23-Math.abs(sin(a))*age*125-2*age;
      const w=(1-age)*(i%3+1);
      poly(c,colors[1+i%4],[x-w,y,x+cos(a)*w*2,y-w*3,x+w,y,x,y+w]);
    }
  }
  return {draw};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=PatrolFlames;
