const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const gameHud = document.getElementById("gameHud");
const menuScreen = document.getElementById("menuScreen");
const shopScreen = document.getElementById("shopScreen");

const playBtn = document.getElementById("playBtn");
const shopBtn = document.getElementById("shopBtn");
const resetBtn = document.getElementById("resetBtn");
const menuBtn = document.getElementById("menuBtn");
const soundBtn = document.getElementById("soundBtn");
const joystick = document.getElementById("joystick");
const joystickKnob = document.getElementById("joystickKnob");
const shopBackBtn = document.getElementById("shopBackBtn");

const menuDiamonds = document.getElementById("menuDiamonds");
const shopDiamonds = document.getElementById("shopDiamonds");
const menuProgress = document.getElementById("menuProgress");
const completeTag = document.getElementById("completeTag");
const menuNotice = document.getElementById("menuNotice");
const vehicleGrid = document.getElementById("vehicleGrid");

let saveData = loadMagnetYardSave();
MagnetYardAudio.setEnabled(saveData.soundEnabled !== false);
let screenMode = "menu";

let W = innerWidth;
let H = innerHeight;
let DPR = 1;

function resize(){
  DPR = Math.min(devicePixelRatio || 1,2);
  W = innerWidth;
  H = innerHeight;

  canvas.width = Math.floor(W*DPR);
  canvas.height = Math.floor(H*DPR);
  canvas.style.width = W+"px";
  canvas.style.height = H+"px";

  ctx.setTransform(DPR,0,0,DPR,0,0);

  if(screenMode === "shop"){
    requestAnimationFrame(renderShopPreviews);
  }
}

resize();
addEventListener("resize",resize);


// =====================================================
// WORLD / PLAYER
// =====================================================

const world = {
  width:1900,
  height:1120
};

const camera = {
  x:0,
  y:0
};

const BASE_STATS = {
  speed:4.45,
  magnetRadius:205,
  magnetPower:.039,
  capacity:28,
  maxBattery:100,
  valueMultiplier:1
};

const player = {
  x:950,
  y:560,
  radius:28,
  angle:0,
  moving:false,

  speed:BASE_STATS.speed,
  magnetRadius:BASE_STATS.magnetRadius,
  magnetPower:BASE_STATS.magnetPower,

  load:0,
  capacity:BASE_STATS.capacity,

  money:saveData.money,
  pendingValue:0,
  valueMultiplier:BASE_STATS.valueMultiplier,

  battery:100,
  maxBattery:BASE_STATS.maxBattery,

  combo:1,
  comboTimer:0,
  comboMaxTimer:115,
  comboChain:0
};

function syncPlayerFromSave(){
  const u = saveData.upgrades;

  player.speed =
    BASE_STATS.speed +
    (u.speed-1)*.40;

  player.magnetRadius =
    BASE_STATS.magnetRadius +
    (u.magnet-1)*16;

  player.magnetPower =
    BASE_STATS.magnetPower +
    (u.magnet-1)*.0065;

  player.capacity =
    BASE_STATS.capacity +
    (u.load-1)*10;

  player.maxBattery =
    BASE_STATS.maxBattery +
    (u.power-1)*20;

  player.valueMultiplier =
    BASE_STATS.valueMultiplier +
    (u.value-1)*.20;

  player.money = saveData.money;
  player.battery = Math.min(player.battery,player.maxBattery);
}

syncPlayerFromSave();


// =====================================================
// INPUT
// =====================================================

const keys = {};

addEventListener("keydown",e=>{
  keys[e.key.toLowerCase()] = true;

  if(screenMode === "game" && e.key === "Escape"){
    showMenu();
  }
});

addEventListener("keyup",e=>{
  keys[e.key.toLowerCase()] = false;
});

let pointerActive = false;
let pointerX = 0;
let pointerY = 0;

let joystickActive = false;
let joystickPointerId = null;
let joystickX = 0;
let joystickY = 0;

const prefersTouchJoystick =
  (navigator.maxTouchPoints || 0) > 0 ||
  (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);

function resetJoystick(){
  joystickActive = false;
  joystickPointerId = null;
  joystickX = 0;
  joystickY = 0;

  if(joystickKnob){
    joystickKnob.style.transform = "translate(0px,0px)";
  }

  if(joystick){
    joystick.classList.remove("active");
  }
}

function updateJoystickFromPointer(e){
  const rect = joystick.getBoundingClientRect();
  const cx = rect.left + rect.width/2;
  const cy = rect.top + rect.height/2;
  const maxRadius = rect.width * .30;

  let dx = e.clientX - cx;
  let dy = e.clientY - cy;
  const len = Math.hypot(dx,dy);

  if(len > maxRadius && len > 0){
    dx = dx/len*maxRadius;
    dy = dy/len*maxRadius;
  }

  joystickX = clamp(dx/maxRadius,-1,1);
  joystickY = clamp(dy/maxRadius,-1,1);

  joystickKnob.style.transform =
    `translate(${dx}px,${dy}px)`;
}

canvas.addEventListener("pointerdown",e=>{
  if(screenMode !== "game" || prefersTouchJoystick) return;
  pointerActive = true;
  pointerX = e.clientX;
  pointerY = e.clientY;
});

canvas.addEventListener("pointermove",e=>{
  if(pointerActive){
    pointerX = e.clientX;
    pointerY = e.clientY;
  }
});

canvas.addEventListener("pointerup",()=>{
  pointerActive = false;
});

canvas.addEventListener("pointercancel",()=>{
  pointerActive = false;
});

if(joystick && joystickKnob){
joystick.addEventListener("pointerdown",e=>{
  if(screenMode !== "game") return;

  e.preventDefault();
  MagnetYardAudio.prime();

  joystickActive = true;
  joystickPointerId = e.pointerId;
  joystick.classList.add("active");

  try{
    joystick.setPointerCapture(e.pointerId);
  }catch(err){}

  updateJoystickFromPointer(e);
});

joystick.addEventListener("pointermove",e=>{
  if(!joystickActive || e.pointerId !== joystickPointerId) return;
  e.preventDefault();
  updateJoystickFromPointer(e);
});

function finishJoystickPointer(e){
  if(
    joystickPointerId !== null &&
    e.pointerId !== joystickPointerId
  ) return;

  resetJoystick();
}

joystick.addEventListener("pointerup",finishJoystickPointer);
joystick.addEventListener("pointercancel",finishJoystickPointer);
joystick.addEventListener("lostpointercapture",resetJoystick);
}


// =====================================================
// SCRAP
// =====================================================

const scrapTypes = [
  {name:"bolt",weight:1,value:2,size:7},
  {name:"washer",weight:1,value:2,size:7},
  {name:"chip",weight:1,value:2,size:8},
  {name:"can",weight:1,value:3,size:9},
  {name:"pipe",weight:2,value:5,size:13},
  {name:"gear",weight:2,value:6,size:12},
  {name:"plate",weight:3,value:8,size:16},
  {name:"beam",weight:4,value:11,size:19},
  {name:"wheel",weight:5,value:15,size:20},
  {name:"engine",weight:8,value:26,size:25}
];

const levelDefs = [
  {count:560,maxType:5},
  {count:630,maxType:5},
  {count:700,maxType:6},
  {count:770,maxType:6},
  {count:840,maxType:7},
  {count:910,maxType:7},
  {count:980,maxType:8},
  {count:1050,maxType:8},
  {count:1120,maxType:9},
  {count:1200,maxType:9}
];

let level = saveData.level;
let totalLevelWeight = 0;
let cleanedLevelWeight = 0;
let levelQueued = false;
let gameInitialized = false;
let loadedLevel = 0;

const scrap = [];
const particles = [];
const ambientDots = [];

for(let i=0;i<180;i++){
  ambientDots.push({
    x:Math.random()*world.width,
    y:Math.random()*world.height,
    a:.015+Math.random()*.025
  });
}


// =====================================================
// DOCK / UPGRADES
// =====================================================

const dock = {
  x:18,
  y:795,
  w:430,
  h:295
};

const crusher = {
  x:38,
  y:848,
  w:132,
  h:116,

  roller:0,
  activeTimer:0,
  shake:0,
  sparkTimer:0,

  pressY:0,
  gateY:0,
  ejectX:0,
  blockVisible:false
};

const pads = [
  {key:"magnet",label:"MAGNET",x:192,y:830,w:106,h:62,baseCost:55,hold:0},
  {key:"load",label:"LOAD",x:314,y:830,w:106,h:62,baseCost:65,hold:0},
  {key:"speed",label:"SPEED",x:192,y:910,w:106,h:62,baseCost:75,hold:0},
  {key:"power",label:"POWER",x:314,y:910,w:106,h:62,baseCost:90,hold:0},
  {key:"value",label:"VALUE",x:253,y:990,w:106,h:62,baseCost:105,hold:0}
];

function getPadLevel(p){
  return saveData.upgrades[p.key];
}

function padCost(p){
  return Math.floor(
    p.baseCost *
    Math.pow(1.52,getPadLevel(p)-1)
  );
}


// =====================================================
// HELPERS
// =====================================================

function clamp(v,a,b){
  return Math.max(a,Math.min(b,v));
}

function rand(a,b){
  return a+Math.random()*(b-a);
}

function distance(ax,ay,bx,by){
  return Math.hypot(ax-bx,ay-by);
}

function roundRect(x,y,w,h,r){
  ctx.beginPath();

  if(ctx.roundRect){
    ctx.roundRect(x,y,w,h,r);
  }else{
    ctx.moveTo(x+r,y);
    ctx.lineTo(x+w-r,y);
    ctx.quadraticCurveTo(x+w,y,x+w,y+r);
    ctx.lineTo(x+w,y+h-r);
    ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    ctx.lineTo(x+r,y+h);
    ctx.quadraticCurveTo(x,y+h,x,y+h-r);
    ctx.lineTo(x,y+r);
    ctx.quadraticCurveTo(x,y,x+r,y);
  }
}

function polygon(x,y,r,sides){
  ctx.beginPath();

  for(let i=0;i<sides;i++){
    const a=i/sides*Math.PI*2;
    const px=x+Math.cos(a)*r;
    const py=y+Math.sin(a)*r;

    if(i===0) ctx.moveTo(px,py);
    else ctx.lineTo(px,py);
  }

  ctx.closePath();
}


// =====================================================
// LEVEL SPAWN
// =====================================================

function spawnLevel(index){
  scrap.length = 0;
  particles.length = 0;

  level = index;
  totalLevelWeight = 0;
  cleanedLevelWeight = 0;
  levelQueued = false;

  player.x = world.width*.52;
  player.y = world.height*.50;

  player.load = 0;
  player.pendingValue = 0;
  player.battery = player.maxBattery;

  player.combo = 1;
  player.comboTimer = 0;
  player.comboChain = 0;

  const def = levelDefs[index-1];

  let placed = 0;
  let attempts = 0;

  while(placed < def.count && attempts < def.count*14){
    attempts++;

    const x = rand(20,world.width-20);
    const y = rand(20,world.height-20);

    if(distance(x,y,player.x,player.y) < player.magnetRadius*.82){
      continue;
    }

    if(x < 490 && y > 750){
      continue;
    }

    const type =
      scrapTypes[
        Math.floor(
          Math.random()*(def.maxType+1)
        )
      ];

    scrap.push({
      x,
      y,
      vx:0,
      vy:0,
      angle:Math.random()*Math.PI*2,
      spin:(Math.random()-.5)*.05,
      type,
      collected:false,
      active:false,
      shakePhase:Math.random()*Math.PI*2
    });

    totalLevelWeight += type.weight;
    placed++;
  }

  loadedLevel = index;
  gameInitialized = true;

  updateGameUI();
}


// =====================================================
// PARTICLES
// =====================================================

function particle(x,y,kind="spark",count=1){
  for(let i=0;i<count;i++){
    particles.push({
      x,
      y,
      vx:(Math.random()-.5)*(kind==="metal"?4:3),
      vy:(Math.random()-.5)*(kind==="metal"?4:3),
      life:18+Math.random()*20,
      size:kind==="metal"?2+Math.random()*3:1+Math.random()*2,
      kind
    });
  }
}


// =====================================================
// GAME UPDATE
// =====================================================

let sellCooldown = 0;
let magnetHumActive = false;

function updateGame(){
  let dx = 0;
  let dy = 0;

  if(keys["w"]||keys["arrowup"]) dy--;
  if(keys["s"]||keys["arrowdown"]) dy++;
  if(keys["a"]||keys["arrowleft"]) dx--;
  if(keys["d"]||keys["arrowright"]) dx++;

  let movementScale = 1;

  if(joystickActive){
    dx = joystickX;
    dy = joystickY;
    movementScale = Math.min(1,Math.hypot(dx,dy));
  }else if(pointerActive){
    const tx=pointerX-W/2;
    const ty=pointerY-H/2;
    const len=Math.hypot(tx,ty);

    if(len>20){
      dx=tx/len;
      dy=ty/len;
    }
  }

  player.moving = Math.hypot(dx,dy) > .08;

  if(player.moving && player.battery>0){
    const len=Math.hypot(dx,dy)||1;

    dx/=len;
    dy/=len;

    player.x += dx*player.speed*movementScale;
    player.y += dy*player.speed*movementScale;
    player.angle = Math.atan2(dy,dx);

    player.battery = Math.max(
      0,
      player.battery-.0058
    );
  }

  player.x=clamp(player.x,32,world.width-32);
  player.y=clamp(player.y,32,world.height-32);

  let pulling=false;

  for(const s of scrap){
    if(s.collected) continue;

    const dxp=player.x-s.x;
    const dyp=player.y-s.y;
    const d=Math.hypot(dxp,dyp);

    const canCarry =
      player.load+s.type.weight <= player.capacity;

    if(
      player.battery>0 &&
      canCarry &&
      d<player.magnetRadius
    ){
      pulling=true;

      const normalized =
        1-d/player.magnetRadius;

      if(normalized<.18){
        const shake=normalized*1.3;

        s.x +=
          Math.sin(
            performance.now()*.022+s.shakePhase
          )*shake*.12;

        s.y +=
          Math.cos(
            performance.now()*.025+s.shakePhase
          )*shake*.12;
      }else{
        s.active=true;

        const weightFactor =
          clamp(
            1.08-s.type.weight*.065,
            .30,
            1
          );

        const comboPullBonus =
          1+(player.combo-1)*.045;

        const strength =
          Math.pow(normalized,1.82) *
          player.magnetPower *
          weightFactor *
          comboPullBonus;

        s.vx += dxp*strength;
        s.vy += dyp*strength;

        if(Math.random()<.008){
          particle(s.x,s.y,"spark",1);
        }
      }
    }

    if(s.active){
      s.vx*=.89;
      s.vy*=.89;

      const sp=Math.hypot(s.vx,s.vy);

      const maxSpeed =
        clamp(
          8.6-s.type.weight*.34,
          3.1,
          8.1
        );

      if(sp>maxSpeed){
        s.vx=s.vx/sp*maxSpeed;
        s.vy=s.vy/sp*maxSpeed;
      }

      if(sp>.02){
        s.x+=s.vx;
        s.y+=s.vy;
        s.angle+=s.spin*(.6+sp*.05);
      }else{
        s.vx=0;
        s.vy=0;
        s.active=false;
      }
    }

    if(
      canCarry &&
      distance(
        player.x,
        player.y,
        s.x,
        s.y
      ) < player.radius+10
    ){
      s.collected=true;
      player.load += s.type.weight;

      player.comboChain++;
      player.comboTimer=player.comboMaxTimer;

      if(player.comboChain>=18){
        player.combo=5;
      }else if(player.comboChain>=11){
        player.combo=4;
      }else if(player.comboChain>=6){
        player.combo=3;
      }else if(player.comboChain>=3){
        player.combo=2;
      }else{
        player.combo=1;
      }

      const comboValueBonus =
        1+(player.combo-1)*.12;

      player.pendingValue +=
        Math.round(
          s.type.value *
          player.valueMultiplier *
          comboValueBonus
        );

      cleanedLevelWeight += s.type.weight;

      if(s.type.weight >= 5){
        MagnetYardAudio.heavyCollect(s.type.weight);
      }else{
        MagnetYardAudio.collect(
          s.type.weight,
          player.combo
        );
      }

      particle(
        player.x,
        player.y,
        player.combo>=3 ? "spark":"metal",
        player.combo>=4 ? 5:3
      );
    }
  }

  if(pulling){
    player.battery=Math.max(
      0,
      player.battery-.0095
    );

    if(!magnetHumActive){
      magnetHumActive = true;
      MagnetYardAudio.startHum();
    }
  }else if(magnetHumActive){
    magnetHumActive = false;
    MagnetYardAudio.stopHum();
  }

  if(player.battery<=0){
    showMessageOnce(
      "POWER EMPTY - GO TO DOCK"
    );
  }

  if(sellCooldown>0){
    sellCooldown--;
  }

  const inCrusher =
    player.x>crusher.x &&
    player.x<crusher.x+crusher.w &&
    player.y>crusher.y &&
    player.y<crusher.y+crusher.h;

  if(inCrusher){
    player.battery=Math.min(
      player.maxBattery,
      player.battery+1.15
    );

    if(player.load>0 && sellCooldown<=0){
      const earned=player.pendingValue;

      player.money += earned;
      player.pendingValue=0;
      player.load=0;

      player.combo=1;
      player.comboTimer=0;
      player.comboChain=0;

      saveData.money=player.money;
      saveMagnetYard(saveData);

      sellCooldown=28;

      crusher.activeTimer=52;
      crusher.shake=5;
      crusher.sparkTimer=0;

      MagnetYardAudio.crusherStart();

      showMessage(
        "PROCESSED +$"+earned
      );

      for(let i=0;i<18;i++){
        particle(
          crusher.x+40+Math.random()*50,
          crusher.y+35+Math.random()*45,
          i%3===0 ? "spark":"metal",
          1
        );
      }

      checkLevelComplete();
    }
  }

  updateCrusher();
  updatePads();
  updateParticles();

  camera.x +=
    (
      player.x-W/2-camera.x
    )*.08;

  camera.y +=
    (
      player.y-H/2-camera.y
    )*.08;

  camera.x=clamp(
    camera.x,
    0,
    Math.max(0,world.width-W)
  );

  camera.y=clamp(
    camera.y,
    0,
    Math.max(0,world.height-H)
  );

  if(player.comboTimer>0){
    player.comboTimer--;
  }else if(player.comboChain>0){
    player.comboChain=0;
    player.combo=1;
  }

  updateGameUI();
}


// =====================================================
// CRUSHER UPDATE
// =====================================================

function updateCrusher(){
  if(crusher.activeTimer>0){
    crusher.activeTimer--;

    const t=52-crusher.activeTimer;

    if(t<8){
      crusher.roller+=.26+t*.045;
      crusher.gateY=Math.min(8,t);
      crusher.pressY*=.75;
      crusher.ejectX=0;
      crusher.blockVisible=false;
    }else if(t<25){
      if(t===8){
        MagnetYardAudio.crusherGrind();
      }

      crusher.roller+=.72;
      crusher.shake=2.8;
      crusher.gateY=8;

      crusher.sparkTimer--;

      if(crusher.sparkTimer<=0){
        crusher.sparkTimer=3;

        particle(
          crusher.x+55+Math.random()*44,
          crusher.y+58+Math.random()*20,
          "spark",
          5
        );
      }
    }else if(t<36){
      crusher.roller+=.34;

      const p=(t-25)/11;

      crusher.pressY =
        Math.sin(p*Math.PI)*22;

      crusher.shake =
        p>.30 ? 4.5:1.5;

      if(t===30){
        MagnetYardAudio.crusherSlam();

        particle(
          crusher.x+68,
          crusher.y+66,
          "spark",
          14
        );
      }
    }else if(t<43){
      crusher.roller+=.12;
      crusher.pressY*=.62;
      crusher.gateY=Math.max(
        0,
        8-(t-36)*1.15
      );
      crusher.blockVisible=true;
      crusher.ejectX=0;
      crusher.shake*=.72;
    }else{
      if(t===43){
        MagnetYardAudio.crusherEject();
      }

      crusher.roller+=.04;
      crusher.pressY*=.62;
      crusher.gateY=0;
      crusher.blockVisible=true;
      crusher.ejectX=Math.min(
        44,
        (t-43)*5
      );
      crusher.shake*=.7;
    }
  }else{
    crusher.roller+=.018;
    crusher.shake*=.78;
    crusher.pressY*=.65;
    crusher.gateY*=.65;
    crusher.ejectX*=.65;

    if(crusher.ejectX<1){
      crusher.blockVisible=false;
    }
  }
}


// =====================================================
// UPGRADE UPDATE
// =====================================================

function updatePads(){
  for(const p of pads){
    const inside =
      player.x>p.x &&
      player.x<p.x+p.w &&
      player.y>p.y &&
      player.y<p.y+p.h;

    if(inside && !player.moving){
      p.hold=Math.min(40,p.hold+1);

      if(p.hold>=30){
        const cost=padCost(p);

        if(player.money>=cost){
          player.money-=cost;
          saveData.money=player.money;

          saveData.upgrades[p.key]++;
          syncPlayerFromSave();

          p.hold=0;

          saveMagnetYard(saveData);

          MagnetYardAudio.upgrade();

          particle(
            p.x+p.w/2,
            p.y+p.h/2,
            "spark",
            12
          );

          showMessage(
            p.label+" UPGRADED"
          );
        }else{
          p.hold=0;

          showMessage(
            "NEED $"+cost
          );
        }
      }
    }else{
      p.hold=Math.max(0,p.hold-3);
    }
  }
}

function updateParticles(){
  for(let i=particles.length-1;i>=0;i--){
    const p=particles[i];

    p.x+=p.vx;
    p.y+=p.vy;

    p.vx*=.94;
    p.vy*=.94;

    if(p.kind==="metal"){
      p.vy+=.06;
    }

    p.life--;

    if(p.life<=0){
      particles.splice(i,1);
    }
  }
}


// =====================================================
// LEVEL COMPLETION
// =====================================================

function checkLevelComplete(){
  if(levelQueued) return;

  let remaining=false;

  for(const s of scrap){
    if(!s.collected){
      remaining=true;
      break;
    }
  }

  if(!remaining && player.load===0){
    levelQueued=true;

    if(level<10){
      MagnetYardAudio.levelComplete();

      showMessage(
        "AREA CLEAN - NEXT LEVEL"
      );

      setTimeout(()=>{
        level++;

        saveData.level=level;
        saveData.money=player.money;
        saveMagnetYard(saveData);

        spawnLevel(level);
      },650);
    }else{
      saveData.level=10;
      saveData.complete=true;
      saveData.money=player.money;
      saveMagnetYard(saveData);

      MagnetYardAudio.yardComplete();

      showMessage(
        "ALL 10 LEVELS CLEANED!"
      );

      setTimeout(()=>{
        gameInitialized=false;
        scrap.length=0;
        showMenu(
          "Yard complete. Reset the run to earn 1 diamond."
        );
      },900);
    }
  }
}


// =====================================================
// DRAW
// =====================================================

function draw(){
  ctx.clearRect(0,0,W,H);

  if(screenMode !== "game"){
    drawMenuBackdrop();
    return;
  }

  ctx.save();
  ctx.translate(-camera.x,-camera.y);

  drawArena();
  drawDock();
  drawMagnetHaze();

  for(const s of scrap){
    if(!s.collected){
      drawScrap(s);
    }
  }

  drawVehicleArt(
    ctx,
    player.x,
    player.y,
    player.angle,
    saveData.equippedVehicle,
    1,
    player.battery>0
  );

  for(const p of particles){
    ctx.globalAlpha=
      Math.max(
        0,
        p.life/30
      );

    ctx.fillStyle=
      p.kind==="spark"
      ? "#ffd96a"
      : "#7e8b91";

    ctx.fillRect(
      p.x,
      p.y,
      p.size,
      p.size
    );
  }

  ctx.globalAlpha=1;
  ctx.restore();
}

function drawMenuBackdrop(){
  const g=ctx.createLinearGradient(
    0,0,W,H
  );

  g.addColorStop(0,"#11202c");
  g.addColorStop(1,"#09151e");

  ctx.fillStyle=g;
  ctx.fillRect(0,0,W,H);

  ctx.strokeStyle=
    "rgba(120,170,200,.035)";

  ctx.lineWidth=1;

  for(let x=0;x<W;x+=58){
    ctx.beginPath();
    ctx.moveTo(x,0);
    ctx.lineTo(x,H);
    ctx.stroke();
  }

  for(let y=0;y<H;y+=58){
    ctx.beginPath();
    ctx.moveTo(0,y);
    ctx.lineTo(W,y);
    ctx.stroke();
  }
}

function drawArena(){
  const g=ctx.createLinearGradient(
    0,0,world.width,world.height
  );

  g.addColorStop(0,"#142230");
  g.addColorStop(1,"#0d1823");

  ctx.fillStyle=g;
  ctx.fillRect(
    0,0,
    world.width,
    world.height
  );

  ctx.strokeStyle=
    "rgba(120,170,200,.055)";

  ctx.lineWidth=1;

  for(let x=0;x<world.width;x+=58){
    ctx.beginPath();
    ctx.moveTo(x,0);
    ctx.lineTo(x,world.height);
    ctx.stroke();
  }

  for(let y=0;y<world.height;y+=58){
    ctx.beginPath();
    ctx.moveTo(0,y);
    ctx.lineTo(world.width,y);
    ctx.stroke();
  }

  for(const d of ambientDots){
    ctx.fillStyle=
      `rgba(90,160,190,${d.a})`;

    ctx.beginPath();
    ctx.arc(
      d.x,d.y,2,
      0,Math.PI*2
    );
    ctx.fill();
  }
}

function drawMagnetHaze(){
  const x =
    player.x+
    Math.cos(player.angle)*42;

  const y =
    player.y+
    Math.sin(player.angle)*42;

  const grad=
    ctx.createRadialGradient(
      x,y,2,
      x,y,44
    );

  grad.addColorStop(
    0,
    "rgba(92,210,255,.12)"
  );

  grad.addColorStop(
    1,
    "rgba(92,210,255,0)"
  );

  ctx.fillStyle=grad;
  ctx.beginPath();
  ctx.arc(
    x,y,44,
    0,Math.PI*2
  );
  ctx.fill();
}


// =====================================================
// DOCK DRAW
// =====================================================

function drawDock(){
  ctx.save();

  ctx.fillStyle=
    "rgba(7,14,20,.86)";

  roundRect(
    dock.x,
    dock.y,
    dock.w,
    dock.h,
    18
  );

  ctx.fill();

  ctx.strokeStyle=
    "rgba(255,255,255,.10)";

  ctx.lineWidth=2;

  roundRect(
    dock.x,
    dock.y,
    dock.w,
    dock.h,
    18
  );

  ctx.stroke();

  ctx.fillStyle="#7be3ff";
  ctx.font="bold 12px Arial";
  ctx.textAlign="left";

  ctx.fillText(
    "PROCESSING DOCK",
    dock.x+15,
    dock.y+24
  );

  drawCrusher();
  drawPads();

  ctx.restore();
}

function drawCrusher(){
  const sx=
    crusher.activeTimer>0
    ? (Math.random()-.5)*crusher.shake
    : 0;

  const sy=
    crusher.activeTimer>0
    ? (Math.random()-.5)*crusher.shake
    : 0;

  const x=crusher.x;
  const y=crusher.y;

  ctx.save();
  ctx.translate(sx,sy);

  ctx.fillStyle=
    "rgba(0,0,0,.34)";

  ctx.beginPath();
  ctx.ellipse(
    x+crusher.w/2+7,
    y+crusher.h-2,
    crusher.w*.50,
    16,
    0,0,Math.PI*2
  );
  ctx.fill();

  ctx.fillStyle="#172229";
  roundRect(
    x+8,
    y+13,
    crusher.w,
    crusher.h-2,
    10
  );
  ctx.fill();

  const bodyGrad=
    ctx.createLinearGradient(
      x,y,
      x,y+crusher.h
    );

  bodyGrad.addColorStop(
    0,
    "#40515a"
  );

  bodyGrad.addColorStop(
    .55,
    "#2b3941"
  );

  bodyGrad.addColorStop(
    1,
    "#1e2a31"
  );

  ctx.fillStyle=bodyGrad;
  roundRect(
    x,y,
    crusher.w,
    crusher.h-10,
    10
  );
  ctx.fill();

  ctx.fillStyle=
    "rgba(255,255,255,.09)";

  roundRect(
    x+7,
    y+7,
    crusher.w-14,
    8,
    4
  );
  ctx.fill();

  ctx.fillStyle="#596a72";

  ctx.beginPath();
  ctx.moveTo(x+24,y+29);
  ctx.lineTo(x+crusher.w-24,y+29);
  ctx.lineTo(x+crusher.w-34,y+48);
  ctx.lineTo(x+34,y+48);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle="#081116";

  roundRect(
    x+26,
    y+45+crusher.gateY,
    crusher.w-52,
    51,
    7
  );
  ctx.fill();

  drawRoller(
    x+49,
    y+70+crusher.gateY*.35,
    16,
    crusher.roller
  );

  drawRoller(
    x+83,
    y+70+crusher.gateY*.35,
    16,
    -crusher.roller
  );

  ctx.fillStyle="#172229";
  ctx.fillRect(x+12,y+38,9,59);
  ctx.fillRect(x+crusher.w-21,y+38,9,59);

  ctx.fillStyle="#89979d";
  ctx.fillRect(x+15,y+43,3,46);
  ctx.fillRect(x+crusher.w-18,y+43,3,46);

  const py=
    y+31+crusher.pressY;

  ctx.fillStyle="#66767d";

  roundRect(
    x+33,
    py,
    crusher.w-66,
    13,
    4
  );
  ctx.fill();

  ctx.fillStyle="#a1abb0";

  for(let i=0;i<5;i++){
    const tx=x+38+i*14;

    ctx.beginPath();
    ctx.moveTo(tx,py+13);
    ctx.lineTo(tx+6,py+21);
    ctx.lineTo(tx+12,py+13);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle="#111b20";

  roundRect(
    x+29,
    y+99,
    crusher.w-58,
    12,
    4
  );
  ctx.fill();

  if(crusher.blockVisible){
    const bx=
      x+48+crusher.ejectX;

    const by=y+101;

    ctx.fillStyle="#6d787c";

    roundRect(
      bx,by,
      30,10,
      2
    );
    ctx.fill();
  }

  ctx.fillStyle="#ffd044";
  ctx.font="bold 10px Arial";
  ctx.textAlign="center";

  ctx.fillText(
    crusher.activeTimer>0
    ? "PROCESSING"
    : "IRON CRUSHER",
    x+crusher.w/2,
    y+17
  );

  ctx.restore();
}

function drawRoller(cx,cy,r,angle){
  ctx.save();

  ctx.translate(cx,cy);
  ctx.rotate(angle);

  ctx.fillStyle="#7b8b93";

  ctx.beginPath();
  ctx.arc(
    0,0,r,
    0,Math.PI*2
  );
  ctx.fill();

  ctx.strokeStyle="#1a272e";
  ctx.lineWidth=4;

  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;

    ctx.beginPath();
    ctx.moveTo(
      Math.cos(a)*4,
      Math.sin(a)*4
    );
    ctx.lineTo(
      Math.cos(a)*(r-1),
      Math.sin(a)*(r-1)
    );
    ctx.stroke();
  }

  ctx.restore();
}

function drawPads(){
  for(const p of pads){
    const cost=padCost(p);
    const levelValue=getPadLevel(p);
    const affordable=
      player.money>=cost;

    const progress=
      p.hold/30;

    ctx.fillStyle=
      affordable
      ? "#173b35"
      : "#24323a";

    roundRect(
      p.x,p.y,
      p.w,p.h,
      10
    );
    ctx.fill();

    ctx.strokeStyle=
      affordable
      ? "#4fe7a8"
      : "rgba(255,255,255,.14)";

    ctx.lineWidth=2;

    roundRect(
      p.x,p.y,
      p.w,p.h,
      10
    );
    ctx.stroke();

    if(progress>0){
      ctx.strokeStyle="#ffd25c";
      ctx.lineWidth=4;

      ctx.beginPath();
      ctx.arc(
        p.x+p.w/2,
        p.y+p.h/2,
        24,
        -Math.PI/2,
        -Math.PI/2+
        Math.PI*2*progress
      );
      ctx.stroke();
    }

    ctx.textAlign="center";
    ctx.fillStyle="#fff";
    ctx.font="bold 10px Arial";

    ctx.fillText(
      p.label,
      p.x+p.w/2,
      p.y+18
    );

    ctx.fillStyle="#9fb2bd";
    ctx.font="9px Arial";

    ctx.fillText(
      "LV."+levelValue,
      p.x+p.w/2,
      p.y+34
    );

    ctx.fillStyle=
      affordable
      ? "#72efbd"
      : "#c6d0d5";

    ctx.font="bold 10px Arial";

    ctx.fillText(
      "$"+cost,
      p.x+p.w/2,
      p.y+50
    );
  }
}


// =====================================================
// SCRAP ART
// =====================================================

function drawScrap(s){
  ctx.save();

  ctx.translate(
    s.x,
    s.y
  );

  ctx.rotate(
    s.angle
  );

  ctx.fillStyle=
    "rgba(0,0,0,.20)";

  ctx.beginPath();
  ctx.ellipse(
    2,3,
    s.type.size*.85,
    s.type.size*.45,
    0,0,Math.PI*2
  );
  ctx.fill();

  switch(s.type.name){
    case "bolt":
      ctx.fillStyle="#93a1a8";
      polygon(0,0,6,6);
      ctx.fill();

      ctx.fillStyle="#34434a";
      ctx.beginPath();
      ctx.arc(0,0,2,0,Math.PI*2);
      ctx.fill();
      break;

    case "washer":
      ctx.fillStyle="#8d9aa0";
      ctx.beginPath();
      ctx.arc(0,0,6,0,Math.PI*2);
      ctx.fill();

      ctx.fillStyle="#16232a";
      ctx.beginPath();
      ctx.arc(0,0,3,0,Math.PI*2);
      ctx.fill();
      break;

    case "chip":
      ctx.fillStyle="#6e7d85";
      ctx.beginPath();
      ctx.moveTo(-7,-4);
      ctx.lineTo(5,-6);
      ctx.lineTo(8,2);
      ctx.lineTo(1,7);
      ctx.lineTo(-6,4);
      ctx.closePath();
      ctx.fill();
      break;

    case "can":
      ctx.fillStyle="#8b999f";
      roundRect(-5,-8,10,16,3);
      ctx.fill();

      ctx.fillStyle="#bbc7cb";
      ctx.fillRect(-4,-6,8,2);
      break;

    case "pipe":
      ctx.fillStyle="#74838a";
      roundRect(-13,-5,26,10,5);
      ctx.fill();

      ctx.fillStyle="#24323a";
      ctx.beginPath();
      ctx.ellipse(
        12,0,4,5,
        0,0,Math.PI*2
      );
      ctx.fill();
      break;

    case "gear":
      ctx.fillStyle="#829096";

      for(let i=0;i<8;i++){
        ctx.save();
        ctx.rotate(i*Math.PI/4);
        ctx.fillRect(8,-3,6,6);
        ctx.restore();
      }

      ctx.beginPath();
      ctx.arc(
        0,0,10,
        0,Math.PI*2
      );
      ctx.fill();

      ctx.fillStyle="#26343b";
      ctx.beginPath();
      ctx.arc(
        0,0,4,
        0,Math.PI*2
      );
      ctx.fill();
      break;

    case "plate":
      ctx.fillStyle="#6d7b82";
      ctx.beginPath();
      ctx.moveTo(-14,-9);
      ctx.lineTo(12,-7);
      ctx.lineTo(15,8);
      ctx.lineTo(-12,10);
      ctx.closePath();
      ctx.fill();
      break;

    case "beam":
      ctx.fillStyle="#64747b";
      roundRect(
        -18,-6,
        36,12,
        3
      );
      ctx.fill();

      ctx.fillStyle="#34434a";
      ctx.fillRect(-15,-2,30,4);
      break;

    case "wheel":
      ctx.fillStyle="#1f2a30";
      ctx.beginPath();
      ctx.arc(
        0,0,13,
        0,Math.PI*2
      );
      ctx.fill();

      ctx.fillStyle="#829197";
      ctx.beginPath();
      ctx.arc(
        0,0,7,
        0,Math.PI*2
      );
      ctx.fill();
      break;

    case "engine":
      ctx.fillStyle="#4e5e66";
      roundRect(
        -18,-14,
        36,28,
        5
      );
      ctx.fill();

      ctx.fillStyle="#809097";
      roundRect(
        -12,-9,
        18,14,
        3
      );
      ctx.fill();

      ctx.fillStyle="#26353d";
      ctx.beginPath();
      ctx.arc(
        11,5,6,
        0,Math.PI*2
      );
      ctx.fill();
      break;
  }

  ctx.restore();
}


// =====================================================
// GAME UI
// =====================================================

function updateGameUI(){
  document.getElementById("money").textContent=
    Math.floor(player.money).toLocaleString();

  document.getElementById("load").textContent=
    player.load+" / "+player.capacity;

  document.getElementById("level").textContent=
    level+" / 10";

  const pct=
    totalLevelWeight>0
    ? Math.min(
        100,
        Math.floor(
          cleanedLevelWeight/
          totalLevelWeight*
          100
        )
      )
    : 100;

  document.getElementById("clean").textContent=
    pct+"%";

  const powerPct=
    Math.ceil(
      player.battery/
      player.maxBattery*
      100
    );

  document.getElementById("powerText").textContent=
    powerPct+"%";

  document.getElementById("powerBar").style.width=
    powerPct+"%";

  document.getElementById("value").textContent=
    player.valueMultiplier.toFixed(2)+"x";
}


// =====================================================
// MENU / SHOP
// =====================================================

function updateMenuScreen(){
  menuDiamonds.textContent=
    saveData.diamonds;

  menuProgress.textContent=
    saveData.complete
    ? "10 / 10 CLEARED"
    : "LEVEL "+saveData.level+" / 10";

  const steps=
    document.querySelectorAll(
      "#runSteps span"
    );

  steps.forEach((step,index)=>{
    step.classList.remove(
      "done",
      "current"
    );

    const stepNumber=index+1;

    if(saveData.complete){
      step.classList.add("done");
    }else if(stepNumber<saveData.level){
      step.classList.add("done");
    }else if(stepNumber===saveData.level){
      step.classList.add("current");
    }
  });

  if(saveData.complete){
    completeTag.classList.remove("hidden");
    resetBtn.classList.remove("hidden");

    playBtn.disabled=true;
    playBtn.textContent="YARD COMPLETE";
  }else{
    completeTag.classList.add("hidden");
    resetBtn.classList.add("hidden");

    playBtn.disabled=false;
    playBtn.textContent=
      saveData.level>1
      ? "CONTINUE"
      : "PLAY";
  }
}

function showMenu(notice=""){
  screenMode="menu";

  magnetHumActive=false;
  MagnetYardAudio.stopHum(true);

  pointerActive=false;
  resetJoystick();

  gameHud.classList.add("hidden");
  shopScreen.classList.add("hidden");
  menuScreen.classList.remove("hidden");

  menuNotice.textContent=notice;

  updateMenuScreen();
}

function showShop(){
  screenMode="shop";

  magnetHumActive=false;
  MagnetYardAudio.stopHum(true);
  resetJoystick();

  gameHud.classList.add("hidden");
  menuScreen.classList.add("hidden");
  shopScreen.classList.remove("hidden");

  buildShop();
}

function startGame(){
  try{
    MagnetYardAudio.prime();
  }catch(err){}

  if(saveData.complete){
    return;
  }

  screenMode="game";

  menuScreen.classList.add("hidden");
  shopScreen.classList.add("hidden");
  gameHud.classList.remove("hidden");

  menuNotice.textContent="";

  syncPlayerFromSave();

  if(
    !gameInitialized ||
    loadedLevel!==saveData.level
  ){
    spawnLevel(saveData.level);
  }

  updateGameUI();
}

function buildShop(){
  shopDiamonds.textContent=
    saveData.diamonds;

  vehicleGrid.innerHTML="";

  for(const vehicle of VEHICLES){
    const owned=
      saveData.ownedVehicles.includes(
        vehicle.id
      );

    const equipped=
      saveData.equippedVehicle===
      vehicle.id;

    const card=
      document.createElement("article");

    card.className=
      "vehicle-card"+
      (equipped ? " equipped":"");

    const previewWrap=
      document.createElement("div");

    previewWrap.className=
      "vehicle-preview-wrap";

    const preview=
      document.createElement("canvas");

    preview.className=
      "vehicle-preview";

    preview.dataset.vehicle=
      vehicle.id;

    previewWrap.appendChild(
      preview
    );

    const info=
      document.createElement("div");

    info.className=
      "vehicle-info";

    const nameLine=
      document.createElement("div");

    nameLine.className=
      "vehicle-name-line";

    const name=
      document.createElement("h3");

    name.textContent=
      vehicle.name;

    const cost=
      document.createElement("span");

    cost.className=
      "vehicle-cost";

    cost.textContent=
      vehicle.cost===0
      ? "STARTER"
      : "💎 1";

    nameLine.append(
      name,
      cost
    );

    const desc=
      document.createElement("p");

    desc.textContent=
      vehicle.description;

    const action=
      document.createElement("button");

    action.type="button";
    action.className=
      "vehicle-action";

    if(equipped){
      action.textContent=
        "EQUIPPED";

      action.disabled=true;
    }else if(owned){
      action.textContent=
        "EQUIP";

      action.addEventListener(
        "click",
        ()=>{
          saveData.equippedVehicle=
            vehicle.id;

          MagnetYardAudio.button();

          saveMagnetYard(saveData);
          buildShop();
          updateMenuScreen();
        }
      );
    }else{
      action.textContent=
        "BUY 1 💎";

      action.classList.add(
        "buy"
      );

      if(saveData.diamonds<vehicle.cost){
        action.disabled=true;
      }

      action.addEventListener(
        "click",
        ()=>{
          if(
            saveData.diamonds<
            vehicle.cost
          ){
            return;
          }

          saveData.diamonds -=
            vehicle.cost;

          saveData.ownedVehicles.push(
            vehicle.id
          );

          saveData.equippedVehicle=
            vehicle.id;

          MagnetYardAudio.unlock();

          saveMagnetYard(saveData);

          buildShop();
          updateMenuScreen();
        }
      );
    }

    info.append(
      nameLine,
      desc,
      action
    );

    card.append(
      previewWrap,
      info
    );

    vehicleGrid.appendChild(
      card
    );
  }

  requestAnimationFrame(
    renderShopPreviews
  );
}

function renderShopPreviews(){
  const canvases=
    document.querySelectorAll(
      ".vehicle-preview"
    );

  for(const preview of canvases){
    renderVehiclePreview(
      preview,
      preview.dataset.vehicle
    );
  }

  shopDiamonds.textContent=
    saveData.diamonds;
}

function resetRunForDiamond(){
  if(!saveData.complete){
    return;
  }

  saveData.diamonds++;

  MagnetYardAudio.diamond();

  resetMagnetYardRun(
    saveData
  );

  saveMagnetYard(
    saveData
  );

  level=1;
  player.money=0;
  player.load=0;
  player.pendingValue=0;

  scrap.length=0;
  particles.length=0;

  gameInitialized=false;
  loadedLevel=0;

  syncPlayerFromSave();

  showMenu(
    "Run reset. You earned 1 diamond."
  );
}


// =====================================================
// UI EVENTS
// =====================================================

playBtn.addEventListener(
  "click",
  ()=>{
    try{
      MagnetYardAudio.prime();
      MagnetYardAudio.button();
    }catch(err){}
    startGame();
  }
);

shopBtn.addEventListener(
  "click",
  ()=>{
    try{
      MagnetYardAudio.prime();
      MagnetYardAudio.button();
    }catch(err){}
    showShop();
  }
);

resetBtn.addEventListener(
  "click",
  ()=>{
    MagnetYardAudio.prime();
    resetRunForDiamond();
  }
);

menuBtn.addEventListener(
  "click",
  ()=>{
    MagnetYardAudio.button();
    saveData.money=
      player.money;

    saveMagnetYard(
      saveData
    );

    showMenu();
  }
);

shopBackBtn.addEventListener(
  "click",
  ()=>{
    MagnetYardAudio.button();
    showMenu();
  }
);

soundBtn.addEventListener(
  "click",
  ()=>{
    const next =
      !MagnetYardAudio.isEnabled();

    saveData.soundEnabled = next;
    MagnetYardAudio.setEnabled(next);
    saveMagnetYard(saveData);

    updateSoundButton();

    if(next){
      MagnetYardAudio.prime();
      MagnetYardAudio.button();
    }
  }
);

function updateSoundButton(){
  const on =
    MagnetYardAudio.isEnabled();

  soundBtn.textContent =
    on ? "🔊":"🔇";

  soundBtn.classList.toggle(
    "muted",
    !on
  );

  soundBtn.setAttribute(
    "aria-label",
    on
    ? "Mute sound"
    : "Turn sound on"
  );
}


// =====================================================
// MESSAGE
// =====================================================

let msgTimer;
let lastOneShot="";
let lastOneShotAt=0;

function showMessage(text){
  const el=
    document.getElementById(
      "message"
    );

  el.textContent=text;
  el.style.opacity=1;

  clearTimeout(
    msgTimer
  );

  msgTimer=setTimeout(
    ()=>{
      el.style.opacity=0;
    },
    1400
  );
}

function showMessageOnce(text){
  const now=
    performance.now();

  if(
    lastOneShot===text &&
    now-lastOneShotAt<1700
  ){
    return;
  }

  lastOneShot=text;
  lastOneShotAt=now;

  showMessage(text);
}


// =====================================================
// SAVE RELIABILITY
// =====================================================

function persistCurrentSave(){
  saveData.money = Math.max(0,Math.floor(player.money));
  saveData.level = Math.max(1,Math.min(10,level || saveData.level || 1));
  saveData.soundEnabled = MagnetYardAudio.isEnabled();
  saveMagnetYard(saveData);
}

// =====================================================
// MAIN LOOP
// =====================================================

function loop(){
  if(screenMode==="game"){
    updateGame();
  }

  draw();

  requestAnimationFrame(
    loop
  );
}

addEventListener("beforeunload",persistCurrentSave);
addEventListener("pagehide",persistCurrentSave);

document.addEventListener("visibilitychange",()=>{
  if(document.visibilityState === "hidden"){
    persistCurrentSave();
  }
});

updateSoundButton();
showMenu();
loop();
