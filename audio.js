const MagnetYardAudio = (() => {
  let ctx = null;
  let master = null;
  let enabled = true;

  let humOsc = null;
  let humGain = null;
  let humTarget = 0;

  function ensureContext(){
    if(!enabled) return null;

    if(!ctx){
      const AudioContextClass =
        window.AudioContext ||
        window.webkitAudioContext;

      if(!AudioContextClass){
        return null;
      }

      try{
        ctx = new AudioContextClass();

        master = ctx.createGain();
        master.gain.value = .72;
        master.connect(ctx.destination);
      }catch(err){
        ctx = null;
        master = null;
        return null;
      }
    }

    if(ctx.state === "suspended"){
      ctx.resume().catch(()=>{});
    }

    return ctx;
  }

  function setEnabled(value){
    enabled = !!value;

    if(!enabled){
      stopHum(true);
    }
    // AudioContext is intentionally created only after a user gesture
    // through prime() or an actual sound call. This avoids autoplay/
    // permissions-policy startup issues in portals and mobile browsers.
  }

  function isEnabled(){
    return enabled;
  }

  function now(){
    return ctx ? ctx.currentTime : 0;
  }

  function osc(type, freq, gainValue, duration, destination=master, startOffset=0){
    const ac = ensureContext();
    if(!ac || !destination) return;

    const t = ac.currentTime + startOffset;

    const o = ac.createOscillator();
    const g = ac.createGain();

    o.type = type;
    o.frequency.setValueAtTime(freq, t);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(
      Math.max(.0002, gainValue),
      t + .006
    );
    g.gain.exponentialRampToValueAtTime(
      .0001,
      t + duration
    );

    o.connect(g);
    g.connect(destination);

    o.start(t);
    o.stop(t + duration + .03);
  }

  function noiseBurst(duration=.08, gainValue=.06, filterFreq=1800, startOffset=0){
    const ac = ensureContext();
    if(!ac || !master) return;

    const sampleRate = ac.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * duration));

    const buffer = ac.createBuffer(
      1,
      length,
      sampleRate
    );

    const data = buffer.getChannelData(0);

    for(let i=0;i<length;i++){
      const env = 1 - i/length;
      data[i] = (Math.random()*2-1) * env;
    }

    const src = ac.createBufferSource();
    const filter = ac.createBiquadFilter();
    const gain = ac.createGain();

    filter.type = "bandpass";
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.3;

    gain.gain.value = gainValue;

    src.buffer = buffer;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);

    src.start(ac.currentTime + startOffset);
  }

  function collect(weight=1, combo=1){
    if(!enabled) return;

    const ac = ensureContext();
    if(!ac) return;

    const w = Math.max(1, Math.min(8, weight));
    const c = Math.max(1, Math.min(5, combo));

    // Slight randomization stops repeated pickups sounding identical.
    const jitter = (Math.random()-.5)*28;

    let base = 880 - w*58 + c*22 + jitter;
    base = Math.max(310, base);

    osc(
      "triangle",
      base,
      .042 + c*.004,
      .075
    );

    osc(
      "sine",
      base*1.52,
      .016,
      .05,
      master,
      .006
    );

    // Tiny metallic tick.
    noiseBurst(
      .035,
      .022 + w*.0015,
      2400 - w*105,
      0
    );

    if(w >= 5){
      osc(
        "square",
        115 + w*5,
        .012,
        .055
      );
    }
  }

  function heavyCollect(weight=8){
    if(!enabled) return;
    ensureContext();

    osc("triangle", 190-weight*5, .055, .12);
    osc("sine", 95, .035, .14, master, .008);
    noiseBurst(.065, .035, 680);
  }

  function startHum(){
    if(!enabled) return;

    const ac = ensureContext();
    if(!ac || humOsc) return;

    humOsc = ac.createOscillator();
    humGain = ac.createGain();

    humOsc.type = "sine";
    humOsc.frequency.value = 82;

    humGain.gain.value = 0.0001;

    humOsc.connect(humGain);
    humGain.connect(master);

    humOsc.start();

    humTarget = .018;
    humGain.gain.setTargetAtTime(
      humTarget,
      ac.currentTime,
      .05
    );
  }

  function stopHum(immediate=false){
    if(!ctx || !humOsc || !humGain) return;

    humTarget = 0;

    const t = ctx.currentTime;

    humGain.gain.cancelScheduledValues(t);
    humGain.gain.setTargetAtTime(
      .0001,
      t,
      immediate ? .01 : .08
    );

    if(immediate){
      try{ humOsc.stop(t + .03); }catch(e){}
      humOsc = null;
      humGain = null;
    }else{
      const oldOsc = humOsc;
      const oldGain = humGain;

      setTimeout(()=>{
        if(oldOsc === humOsc){
          try{ oldOsc.stop(); }catch(e){}
          humOsc = null;
          humGain = null;
        }
      },180);
    }
  }

  function upgrade(){
    if(!enabled) return;
    ensureContext();

    osc("sine", 520, .038, .09);
    osc("sine", 700, .032, .11, master, .055);
    osc("sine", 920, .027, .13, master, .11);
  }

  function crusherStart(){
    if(!enabled) return;
    ensureContext();

    osc("sawtooth", 92, .035, .14);
    osc("sawtooth", 118, .022, .16, master, .025);
    noiseBurst(.09,.032,560);
  }

  function crusherGrind(){
    if(!enabled) return;
    ensureContext();

    noiseBurst(.18,.055,420);
    osc("sawtooth", 74, .027, .18);
    osc("square", 126, .012, .16, master, .025);
  }

  function crusherSlam(){
    if(!enabled) return;
    ensureContext();

    osc("sine", 78, .095, .20);
    osc("triangle", 155, .052, .12);
    noiseBurst(.11,.09,900);
  }

  function crusherEject(){
    if(!enabled) return;
    ensureContext();

    osc("triangle", 145, .045, .12);
    noiseBurst(.055,.033,760,.01);
  }

  function levelComplete(){
    if(!enabled) return;
    ensureContext();

    osc("sine", 460, .032, .12);
    osc("sine", 620, .034, .14, master, .08);
    osc("sine", 820, .036, .17, master, .16);
  }

  function yardComplete(){
    if(!enabled) return;
    ensureContext();

    osc("sine", 390, .035, .12);
    osc("sine", 520, .038, .14, master, .08);
    osc("sine", 660, .041, .17, master, .16);
    osc("sine", 910, .045, .24, master, .26);
  }

  function diamond(){
    if(!enabled) return;
    ensureContext();

    osc("sine", 740, .038, .10);
    osc("sine", 1010, .036, .13, master, .055);
    osc("triangle", 1350, .024, .14, master, .11);
  }

  function button(){
    if(!enabled) return;
    ensureContext();

    osc("triangle", 330, .018, .05);
  }

  function unlock(){
    if(!enabled) return;
    ensureContext();

    osc("triangle", 420, .030, .08);
    osc("sine", 650, .028, .11, master, .05);
  }

  // Unlock Web Audio after the user's first interaction.
  function prime(){
    if(!enabled) return;
    ensureContext();
  }

  return {
    prime,
    setEnabled,
    isEnabled,
    collect,
    heavyCollect,
    startHum,
    stopHum,
    upgrade,
    crusherStart,
    crusherGrind,
    crusherSlam,
    crusherEject,
    levelComplete,
    yardComplete,
    diamond,
    button,
    unlock
  };
})();
