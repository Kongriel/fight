// The bot moves and attacks through the same abilities and cooldowns as the player.
function fightballBot(){
  const f=bot,b=Fightball.ball;
  const rank=difficulty.value==="Hard"?2:difficulty.value==="Easy"?0:1;
  const x=mid(f), dx=b.x-x, d=Math.abs(dx), height=Knockout.foot(f)-b.y;
  const ground=grounded(f);
  f.facing=dx<8?-1:1;
  f.guard.active=false;
  if(frame>=ai.think){
    ai.think=frame+[19,9,4][rank];
    const ahead=Math.min([4,10,16][rank],d/10);
    const predicted=b.x+b.vx*ahead;
    const err=(Math.random()-.5)*[98,43,16][rank];
    ai.target=clamp(predicted+(dx>25?85:27)+err,170,1110);
    if(x<b.x-65 && b.vx>0)ai.target=1110;
  }
  const speed=[3.05,4.35,5][rank];
  f.velocity.x=clamp(ai.target-x,-speed,speed);
  if(dx<0 && b.vx>9 && d<105 && height<156 && ground && canBlock(f) && rank){
    f.velocity.x=0;f.guard.since=frame;f.guard.active=true;return;
  }
  // Get around a loose ball before attempting a clearance towards the left.
  if(dx>0 && dx<155 && height<145 && b.vx<speed && ground && frame>=ai.jump){
    ai.jump=frame+28;jump(f);return;
  }
  if(frame>=ai.jump && Knockout.data(f).jumps && dx<=0 && d<175 && height>152 && height<370 &&
      (ground || f.velocity.y>=0) && b.vy>-8){
    ai.jump=frame+[48,30,22][rank];jump(f);return;
  }
  if(frame<ai.wait)return;
  const urgent=dx<0 && d<165 && height<155;
  if(urgent && (b.vx>=-2 || d<90)){
    ai.wait=frame+[56,32,21][rank];
    if(rank===0 && Math.random()<.42)return;
    strike(f);return;
  }
  if(dx< -165 && d<490 && ground && mid(human)>b.x-205 && height<166 && rank>0 && Math.random()<.035){
    ai.wait=frame+65;
    if(f===anton && frame>=nextBeam && beamImage.naturalWidth)return fireBeam();
    if(f===kruger && canSummon())return summonDuck();
    if(f===bathan)return bathan.special(d<360?"attack3":"attack2");
  }
  if(Math.abs(mid(human)-x)<85 && d>160 && b.x<930){
    f.facing=facing(f,human);strike(f);ai.wait=frame+75;
  }
}
