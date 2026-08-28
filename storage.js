const MAGNET_YARD_SAVE_KEY = "magnetYardSaveV11";

const MAGNET_YARD_DEFAULT_SAVE = Object.freeze({
  version: 11,
  level: 1,
  complete: false,
  money: 0,
  diamonds: 0,
  ownedVehicles: ["starter"],
  equippedVehicle: "starter",
  soundEnabled: true,
  upgrades: {
    magnet: 1,
    load: 1,
    speed: 1,
    power: 1,
    value: 1
  }
});

function cloneDefaultSave(){
  return {
    version: MAGNET_YARD_DEFAULT_SAVE.version,
    level: MAGNET_YARD_DEFAULT_SAVE.level,
    complete: MAGNET_YARD_DEFAULT_SAVE.complete,
    money: MAGNET_YARD_DEFAULT_SAVE.money,
    diamonds: MAGNET_YARD_DEFAULT_SAVE.diamonds,
    ownedVehicles: [...MAGNET_YARD_DEFAULT_SAVE.ownedVehicles],
    equippedVehicle: MAGNET_YARD_DEFAULT_SAVE.equippedVehicle,
    soundEnabled: MAGNET_YARD_DEFAULT_SAVE.soundEnabled,
    upgrades: {...MAGNET_YARD_DEFAULT_SAVE.upgrades}
  };
}

function loadMagnetYardSave(){
  const fallback = cloneDefaultSave();

  try{
    const raw = localStorage.getItem(MAGNET_YARD_SAVE_KEY);
    if(!raw) return fallback;

    const parsed = JSON.parse(raw);

    const data = {
      ...fallback,
      ...parsed,
      upgrades: {
        ...fallback.upgrades,
        ...(parsed.upgrades || {})
      }
    };

    if(!Array.isArray(data.ownedVehicles)){
      data.ownedVehicles = ["starter"];
    }

    if(!data.ownedVehicles.includes("starter")){
      data.ownedVehicles.unshift("starter");
    }

    data.level = Math.max(1,Math.min(10,Number(data.level)||1));
    data.money = Math.max(0,Number(data.money)||0);
    data.diamonds = Math.max(0,Math.floor(Number(data.diamonds)||0));
    data.complete = data.complete === true;
    data.soundEnabled = data.soundEnabled !== false;

    data.ownedVehicles = [...new Set(
      data.ownedVehicles.filter(id => typeof id === "string" && id.length > 0)
    )];

    if(!data.ownedVehicles.includes("starter")){
      data.ownedVehicles.unshift("starter");
    }

    if(!data.ownedVehicles.includes(data.equippedVehicle)){
      data.equippedVehicle = "starter";
    }

    for(const key of Object.keys(data.upgrades)){
      data.upgrades[key] = Math.max(1,Math.floor(Number(data.upgrades[key])||1));
    }

    return data;
  }catch(err){
    return fallback;
  }
}

function saveMagnetYard(data){
  try{
    localStorage.setItem(
      MAGNET_YARD_SAVE_KEY,
      JSON.stringify(data)
    );
  }catch(err){
    // The game remains playable even if storage is unavailable.
  }
}

function resetMagnetYardRun(data){
  data.level = 1;
  data.complete = false;
  data.money = 0;

  data.upgrades = {
    magnet: 1,
    load: 1,
    speed: 1,
    power: 1,
    value: 1
  };

  return data;
}
