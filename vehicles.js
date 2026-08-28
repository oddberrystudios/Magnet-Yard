const VEHICLES = [
  {
    id:"starter",
    name:"Starter Magnet",
    description:"The original compact yellow yard collector.",
    cost:0
  },
  {
    id:"loader",
    name:"Mini Loader",
    description:"A short orange utility machine with a heavy front.",
    cost:1
  },
  {
    id:"buggy",
    name:"Scrap Buggy",
    description:"Low, wide and green with a lighter racing-style body.",
    cost:1
  },
  {
    id:"hauler",
    name:"Iron Hauler",
    description:"A red six-wheel industrial hauler with a big chassis.",
    cost:1
  },
  {
    id:"rover",
    name:"Yard Rover",
    description:"A silver six-wheel rover built for rough scrapyards.",
    cost:1
  },
  {
    id:"gold",
    name:"Gold Collector",
    description:"A black and gold premium collector for repeat runs.",
    cost:1
  },
  {
    id:"runner",
    name:"Steel Runner",
    description:"A blue twin-body collector with a sharp industrial profile.",
    cost:1
  }
];

function getVehicleById(id){
  return VEHICLES.find(v => v.id === id) || VEHICLES[0];
}

function vehicleRoundRect(ctx,x,y,w,h,r){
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

function drawVehicleArt(ctx,x,y,angle,vehicleId,scale=1,powered=true){
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  ctx.scale(scale,scale);

  const magnetColor = powered ? "#5fd1ff" : "#718189";

  if(vehicleId === "loader"){
    drawLoader();
  }else if(vehicleId === "buggy"){
    drawBuggy();
  }else if(vehicleId === "hauler"){
    drawHauler();
  }else if(vehicleId === "rover"){
    drawRover();
  }else if(vehicleId === "gold"){
    drawGold();
  }else if(vehicleId === "runner"){
    drawRunner();
  }else{
    drawStarter();
  }

  ctx.restore();

  function commonMagnet(armX=19,armW=25,headX=46){
    ctx.fillStyle="#566269";
    vehicleRoundRect(ctx,armX,-7,armW,14,4);
    ctx.fill();

    ctx.strokeStyle=magnetColor;
    ctx.lineWidth=8;
    ctx.lineCap="round";
    ctx.beginPath();
    ctx.arc(headX,0,11,-.82,.82);
    ctx.stroke();
  }

  function shadow(w=34,h=23){
    ctx.fillStyle="rgba(0,0,0,.30)";
    ctx.beginPath();
    ctx.ellipse(5,8,w,h,0,0,Math.PI*2);
    ctx.fill();
  }

  function drawStarter(){
    shadow();

    ctx.fillStyle="#23292b";
    ctx.fillRect(-21,-25,15,9);
    ctx.fillRect(-21,16,15,9);
    ctx.fillRect(8,-25,15,9);
    ctx.fillRect(8,16,15,9);

    ctx.fillStyle="#d7a126";
    vehicleRoundRect(ctx,-26,-19,52,38,9);
    ctx.fill();

    ctx.fillStyle="#efbd3f";
    vehicleRoundRect(ctx,-19,-14,30,10,5);
    ctx.fill();

    ctx.fillStyle="#343c3e";
    vehicleRoundRect(ctx,-25,-12,13,24,5);
    ctx.fill();

    commonMagnet();

    ctx.fillStyle="#2b3133";
    ctx.beginPath();
    ctx.arc(-7,0,7,0,Math.PI*2);
    ctx.fill();

    ctx.fillStyle="#7d651e";
    ctx.fillRect(-3,-15,11,4);
  }

  function drawLoader(){
    shadow(36,25);

    ctx.fillStyle="#272d2f";
    ctx.fillRect(-24,-26,18,10);
    ctx.fillRect(-24,16,18,10);
    ctx.fillRect(9,-26,15,10);
    ctx.fillRect(9,16,15,10);

    ctx.fillStyle="#db7f24";
    vehicleRoundRect(ctx,-28,-20,56,40,8);
    ctx.fill();

    ctx.fillStyle="#f0a447";
    vehicleRoundRect(ctx,-20,-14,24,11,4);
    ctx.fill();

    ctx.fillStyle="#354147";
    vehicleRoundRect(ctx,-27,-11,18,22,4);
    ctx.fill();

    ctx.fillStyle="#a85115";
    ctx.fillRect(5,-15,15,30);

    commonMagnet(20,27,48);
  }

  function drawBuggy(){
    shadow(38,20);

    ctx.fillStyle="#20282a";
    ctx.fillRect(-28,-22,14,8);
    ctx.fillRect(-28,14,14,8);
    ctx.fillRect(15,-22,14,8);
    ctx.fillRect(15,14,14,8);

    ctx.fillStyle="#4c9e67";
    vehicleRoundRect(ctx,-31,-15,62,30,12);
    ctx.fill();

    ctx.fillStyle="#72c889";
    vehicleRoundRect(ctx,-15,-11,24,7,4);
    ctx.fill();

    ctx.fillStyle="#1e3630";
    ctx.beginPath();
    ctx.moveTo(-20,-13);
    ctx.lineTo(-4,-13);
    ctx.lineTo(6,0);
    ctx.lineTo(-4,13);
    ctx.lineTo(-20,13);
    ctx.closePath();
    ctx.fill();

    commonMagnet(23,25,51);
  }

  function drawHauler(){
    shadow(43,27);

    ctx.fillStyle="#1e2528";
    const wheels=[[-30,-28],[-5,-28],[18,-28],[-30,18],[-5,18],[18,18]];
    for(const [wx,wy] of wheels){
      ctx.fillRect(wx,wy,14,10);
    }

    ctx.fillStyle="#a83e37";
    vehicleRoundRect(ctx,-35,-21,70,42,7);
    ctx.fill();

    ctx.fillStyle="#d65d54";
    vehicleRoundRect(ctx,-27,-15,24,10,4);
    ctx.fill();

    ctx.fillStyle="#3a2c2d";
    vehicleRoundRect(ctx,-34,-14,18,28,4);
    ctx.fill();

    ctx.fillStyle="#762a27";
    ctx.fillRect(2,-17,20,34);

    commonMagnet(27,26,55);
  }

  function drawRover(){
    shadow(42,26);

    ctx.fillStyle="#20272a";
    const wheels=[[-30,-27],[-4,-27],[20,-27],[-30,17],[-4,17],[20,17]];
    for(const [wx,wy] of wheels){
      ctx.fillRect(wx,wy,13,10);
    }

    ctx.fillStyle="#7f8e96";
    vehicleRoundRect(ctx,-34,-20,68,40,10);
    ctx.fill();

    ctx.fillStyle="#aab7bd";
    vehicleRoundRect(ctx,-24,-14,29,10,5);
    ctx.fill();

    ctx.fillStyle="#38454b";
    vehicleRoundRect(ctx,-33,-12,17,24,5);
    ctx.fill();

    ctx.fillStyle="#5d6c73";
    ctx.fillRect(7,-15,17,30);

    commonMagnet(26,26,54);
  }

  function drawGold(){
    shadow(39,24);

    ctx.fillStyle="#171b1d";
    ctx.fillRect(-26,-25,16,9);
    ctx.fillRect(-26,16,16,9);
    ctx.fillRect(12,-25,16,9);
    ctx.fillRect(12,16,16,9);

    ctx.fillStyle="#171a1d";
    vehicleRoundRect(ctx,-31,-19,62,38,8);
    ctx.fill();

    ctx.strokeStyle="#d8aa31";
    ctx.lineWidth=3;
    vehicleRoundRect(ctx,-28,-16,56,32,7);
    ctx.stroke();

    ctx.fillStyle="#d8aa31";
    ctx.beginPath();
    ctx.moveTo(-18,-13);
    ctx.lineTo(4,-13);
    ctx.lineTo(13,0);
    ctx.lineTo(4,13);
    ctx.lineTo(-18,13);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle="#2b3033";
    vehicleRoundRect(ctx,-29,-10,13,20,4);
    ctx.fill();

    commonMagnet(23,27,51);
  }

  function drawRunner(){
    shadow(40,23);

    ctx.fillStyle="#1d262b";
    ctx.fillRect(-28,-24,15,9);
    ctx.fillRect(-28,15,15,9);
    ctx.fillRect(13,-24,15,9);
    ctx.fillRect(13,15,15,9);

    ctx.fillStyle="#286f9d";
    vehicleRoundRect(ctx,-31,-18,62,36,9);
    ctx.fill();

    ctx.fillStyle="#53a7d4";
    vehicleRoundRect(ctx,-22,-13,20,9,4);
    ctx.fill();

    ctx.fillStyle="#173b50";
    vehicleRoundRect(ctx,-29,-11,13,22,4);
    ctx.fill();

    ctx.fillStyle="#1d516e";
    ctx.beginPath();
    ctx.moveTo(2,-15);
    ctx.lineTo(24,-10);
    ctx.lineTo(24,10);
    ctx.lineTo(2,15);
    ctx.closePath();
    ctx.fill();

    commonMagnet(23,27,51);
  }
}

function renderVehiclePreview(canvas,vehicleId){
  if(!canvas) return;

  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1,2);

  const cssW = Math.max(220,rect.width || canvas.width || 320);
  const cssH = Math.max(130,rect.height || canvas.height || 180);

  canvas.width = Math.round(cssW*dpr);
  canvas.height = Math.round(cssH*dpr);

  const pctx = canvas.getContext("2d");
  pctx.setTransform(dpr,0,0,dpr,0,0);
  pctx.clearRect(0,0,cssW,cssH);

  const groundY = cssH*.67;

  pctx.fillStyle="rgba(0,0,0,.12)";
  pctx.beginPath();
  pctx.ellipse(cssW/2,groundY+24,112,24,0,0,Math.PI*2);
  pctx.fill();

  drawVehicleArt(
    pctx,
    cssW/2,
    groundY,
    0,
    vehicleId,
    Math.min(cssW/320,cssH/180)*1.55,
    true
  );
}
