(() => {
  'use strict';
  const legacyKey = 'orbit-ink.practice-fleet.v1';
  const vesselPrefix = 'orbit-ink.practice-fleet.v2.vessel.';
  const selectedKey = 'orbit-ink.practice-fleet.v2.selected';
  const rules = window.OrbitRules, hangar = window.Hangar;

  function open(legacy) {
    const vessels = new Map(), dirty = new Set(), initialCopies = new Set();
    const storedRows = new Map();
    let selected = 'player-1', selectionChanged = false, data;
    try { data = JSON.parse(localStorage.getItem(legacyKey)); } catch {}
    const now = Date.now();

    function fresh(id, ship, bonus = 0) {
      const state = rules.setup({tick:0}, [id]);
      state.rivals = [];
      rules.applyAction(state,id,{type:'design', ...hangar.stats(ship)},{tick:0});
      rules.applyStoredPulseBonus(state,bonus);
      return state;
    }
    function restore(row) {
      if (!row?.id || !row.ship) return;
      const {id,ship} = row;
      const state = row.state?.selfId === id && row.state?.design && Number.isFinite(row.state.legTravelKm)
        ? rules.migrateFlight(row.state,row.phase) : null;
      if (state) state.rivals = [];
      const receivedAt = Date.now();
      vessels.set(id,{id,ship,state:state || fresh(id,ship),phase:state ? row.phase : 'ready',
        at:Number.isFinite(row.at) ? Math.min(receivedAt,row.at) : receivedAt,startedAt:row.startedAt || 0});
    }
    if (Array.isArray(data?.vessels)) {
      for (const row of data.vessels) {
        restore(row);
        if (vessels.has(row?.id)) initialCopies.add(row.id);
      }
      if (vessels.has(data.selected)) selected = data.selected;
    }
    function importVessel(id) {
      if (dirty.has(id)) return;
      const bytes = localStorage.getItem(vesselPrefix+id);
      if (!bytes || storedRows.get(id)===bytes) return;
      const row = JSON.parse(bytes);
      if (row.id!==id || !row.ship) return;
      const previousVersion=row.state?.physicsVersion;
      restore(row);
      storedRows.set(id,bytes);
      if(previousVersion!==rules.physicsVersion && vessels.get(id)?.state.physicsVersion===rules.physicsVersion)
        initialCopies.add(id);
      else initialCopies.delete(id);
    }
    try {
      for (let i=0;i<localStorage.length;i++) {
        const key=localStorage.key(i);
        if(key?.startsWith(vesselPrefix)){
          try {importVessel(key.slice(vesselPrefix.length));} catch {}
        }
      }
      const last=sessionStorage.getItem(selectedKey) || localStorage.getItem(selectedKey);
      if(vessels.has(last))selected=last;
    } catch {}
    if (!vessels.size) {
      const state = legacy.flight;
      restore({id:selected,ship:legacy.ship || hangar.defaultShip(),state,
        phase:state ? legacy.paused === false ? 'playing' : 'paused' : 'ready',at:legacy.savedAt});
      initialCopies.add(selected);
    }
    if (!vessels.has(selected)) selected = vessels.keys().next().value;
    const current = () => vessels.get(selected);
    // Another tab can be flying or building while this one is open. Read the
    // latest stored record, since an older queued event can arrive after a write.
    window.addEventListener('storage',event=>{
      if(!event.key?.startsWith(vesselPrefix))return;
      try {importVessel(event.key.slice(vesselPrefix.length));} catch {}
    });
    function prepareCurrent() {
      try {importVessel(selected);} catch {}
      advance();
      return current();
    }
    function changed(id) {
      initialCopies.delete(id);
      dirty.add(id);
    }

    function advance(time=Date.now()) {
      for (const row of vessels.values()) {
        const seconds = Math.max(0,time-row.at)/1000;
        if (row.phase==='playing' && seconds) {
          rules.advanceRealSeconds(row.state,seconds);
          row.phase = row.state.phase;
        }
        row.at = Math.max(row.at,time);
      }
      const order = [...vessels.values()].sort((a,b)=>rules.compareTravel(a.state,b.state) || a.id.localeCompare(b.id));
      order.forEach((row,i)=>{row.state.rank = i+1;});
    }
    function save() {
      // Flight between commands is deterministic from the saved timestamp. A
      // background tick or pagehide must not write over a different tab's craft.
      for(const id of initialCopies) {
        importVessel(id);
        if(initialCopies.has(id))dirty.add(id);
      }
      for(const id of dirty) {
        const bytes=JSON.stringify(vessels.get(id));
        localStorage.setItem(vesselPrefix+id,bytes);
        storedRows.set(id,bytes);
        initialCopies.delete(id);
        dirty.delete(id);
      }
      if(selectionChanged || !localStorage.getItem(selectedKey))localStorage.setItem(selectedKey,selected);
      try {sessionStorage.setItem(selectedKey,selected);} catch {}
      selectionChanged=false;
      if(data) {
        // Each legacy hull now has its own durable record. Until every write
        // succeeds the old aggregate remains recoverable (including on quota error).
        localStorage.removeItem(legacyKey);
        data=null;
      }
    }
    function create(ship, launch) {
      const id = crypto.randomUUID?.() || 'craft-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
      const at = Date.now();
      vessels.set(id,{id,ship,state:fresh(id,ship),phase:launch?'playing':'ready',at,startedAt:launch?at:0});
      selected = id; selectionChanged=true; changed(id);
      advance(at);
      return id;
    }
    function select(id) {
      try {importVessel(id);} catch {}
      if (!vessels.has(id)) return false;
      advance(); selected=id; selectionChanged=true; return true;
    }
    function remove(id) {
      // Practice always needs one hull to fly; the last ship stays until another is built.
      if (!vessels.has(id) || vessels.size <= 1) return false;
      vessels.delete(id);
      dirty.delete(id); initialCopies.delete(id); storedRows.delete(id);
      try { localStorage.removeItem(vesselPrefix+id); } catch {}
      if (selected === id) {
        selected = vessels.keys().next().value;
        selectionChanged = true;
      }
      return true;
    }
    function equip(ship) {
      const row=prepareCurrent();
      if(row.phase==='playing'||row.phase==='paused'){
        // Swap the hull in place: the ship keeps every kilometre it has already flown.
        row.ship=ship;
        rules.applyAction(row.state,row.id,{type:'design',...hangar.stats(ship)},{tick:row.state.tick});
        row.at=Date.now();
      }else{
        row.state=fresh(row.id,ship,row.state.pulseBonusKmS);row.ship=ship;
        row.phase='ready';row.at=Date.now();row.startedAt=0;
      }
      changed(row.id);
    }
    function launch() {
      const row=prepareCurrent();
      row.state=fresh(row.id,row.ship,row.state.pulseBonusKmS);
      row.phase='playing';row.startedAt=row.at=Date.now();
      changed(row.id);
    }
    function pause(value) {
      const row=prepareCurrent();
      if (row.phase==='playing'||row.phase==='paused') {
        row.phase=value?'paused':'playing';
        changed(row.id);
      }
    }
    function pulse(count=1) {
      const row=prepareCurrent(),state=row.state,action={type:'boost',count};
      if(row.phase!=='playing'||!rules.validateAction(state,row.id,action))return null;
      const before=state.pulseCount;
      rules.applyAction(state,row.id,action,{tick:state.tick});
      changed(row.id);
      return {appliedCount:state.pulseCount-before,gainKmS:state.lastPulseGainKmS,pulseBonusKmS:state.pulseBonusKmS};
    }
    function pilots() {
      return Array.from(vessels.values(),row=>({
        ...row.state,id:row.id,ownerId:'practice',name:row.ship.name,ship:row.ship,phase:row.phase,
        speed:row.phase==='ready'?0:row.state.speed,online:true,startedAt:row.startedAt
      }));
    }
    advance(now);
    return {current,create,select,equip,launch,pause,pulse,advance,save,remove,pilots};
  }
  window.PracticeFleet={open};
})();
