(() => {
  'use strict';
  const root=document.getElementById('body-search'),input=document.getElementById('body-search-input'),toggle=document.getElementById('body-search-toggle'),list=document.getElementById('body-search-results'),status=document.getElementById('body-search-status');
  if(!root||!input||!toggle||!list)return;
  const labels={star:'恒星',planet:'行星',moon:'卫星',dwarf:'矮行星',asteroid:'小行星',belt:'小行星带',comet:'彗星',probe:'探测器',galaxy:'星系',nebula:'星云',cluster:'星团',blackhole:'黑洞',neutronstar:'中子星',quasar:'类星体',region:'区域',exoplanet:'系外行星',body:'天体'};
  const t=value=>window.I18n?.t?window.I18n.t(value):value;
  let entries=[],results=[],active=-1,open=false,built=false;
  function build(){
    const route=window.Cosmos?.route||[];
    if(!route.length){built=false;return;}
    const routeNames=new Set(route.map(body=>body.name)),seen=new Set();
    entries=[];built=true;
    const add=(name,host,kind,keywords)=>{
      if(!name||seen.has(`${host||''}|${name}`)||host&&routeNames.has(name))return;
      if(!window.Cosmos?.objectTarget?.(name,host||undefined))return;
      seen.add(`${host||''}|${name}`);
      const terms=[name,...keywords.filter(Boolean)];
      entries.push({name,host,kind,text:name.toLowerCase(),keywords:terms.join(' ').toLowerCase(),compact:terms.join('').toLowerCase().replace(/[\s\-·/]+/g,'')});
    };
    route.forEach(body=>add(body.name,'',body.kind,[body.en]));
    for(const [host,system] of Object.entries(window.DeepData?.systems||{}))for(const planet of system.planets||[])add(`${host} ${planet.key}`,host,'exoplanet',[system.star?.name]);
    for(const [host,structure] of Object.entries(window.DeepData?.structures||{}))for(const member of structure.members||[])add(member.name,host,member.kind,[]);
    for(const body of route){
      const key=window.SolarBodies?.keyFor?.(body.name);
      if(key)for(const moon of window.SolarBodies.children(key))add(moon.name,body.name,'moon',[]);
    }
  }
  function find(){
    const query=input.value.trim().toLowerCase(),compact=query.replace(/[\s\-·/]+/g,'');
    if(!query)return entries;
    return entries.map(entry=>{
      const score=entry.text===query?0:entry.text.startsWith(query)?1:entry.text.includes(query)?2:entry.keywords.includes(query)?3:compact&&entry.compact.includes(compact)?4:-1;
      return score<0?null:{entry,score};
    }).filter(Boolean).sort((a,b)=>a.score-b.score||a.entry.name.length-b.entry.name.length).map(item=>item.entry);
  }
  function render(){
    results=find();active=-1;
    list.replaceChildren();list.scrollTop=0;
    for(const [index,entry] of results.entries()){
      const item=document.createElement('button');
      item.type='button';item.id=`body-search-option-${index}`;item.className='bs-item';item.setAttribute('role','option');item.setAttribute('aria-selected','false');
      const title=document.createElement('span'),meta=document.createElement('span'),category=t(labels[entry.kind]||'天体');
      const host=entry.host&&!entry.name.startsWith(entry.host+' ')?entry.host:'';
      title.className='bs-title';title.textContent=entry.name;
      meta.className='bs-meta';meta.textContent=[category===entry.name?null:category,host].filter(Boolean).join(' · ');
      item.append(title);if(meta.textContent)item.append(meta);
      item.addEventListener('pointerdown',event=>event.preventDefault());
      item.addEventListener('click',()=>choose(index));
      list.append(item);
    }
    if(!results.length){const empty=document.createElement('div');empty.className='bs-empty';empty.textContent=t('没有匹配的天体');list.append(empty);}
    status.textContent=results.length?'':t('没有匹配的天体');
    input.removeAttribute('aria-activedescendant');
  }
  function show(){
    if(!built)build();
    open=true;root.classList.add('open');list.hidden=false;
    input.setAttribute('aria-expanded','true');toggle.setAttribute('aria-expanded','true');
    render();
  }
  function hide(){
    open=false;root.classList.remove('open');list.hidden=true;
    input.setAttribute('aria-expanded','false');toggle.setAttribute('aria-expanded','false');
    input.removeAttribute('aria-activedescendant');active=-1;
  }
  function select(index){
    const options=[...list.querySelectorAll('.bs-item')];
    if(!options.length)return;
    active=(index+options.length)%options.length;
    options.forEach((item,position)=>item.setAttribute('aria-selected',String(position===active)));
    input.setAttribute('aria-activedescendant',options[active].id);
    options[active].scrollIntoView({block:'nearest'});
  }
  function choose(index){
    const entry=results[index];
    if(!entry)return;
    if(window.Cosmos?.focusObject?.(entry.name,entry.host||undefined)){
      hide();input.blur();
    }
  }
  toggle.addEventListener('click',()=>{
    if(open){hide();input.blur();}
    else{show();input.focus();}
  });
  input.addEventListener('focus',show);
  input.addEventListener('input',show);
  input.addEventListener('keydown',event=>{
    if(event.key==='ArrowDown'){event.preventDefault();if(!open)show();select(active+1);}
    else if(event.key==='ArrowUp'){event.preventDefault();if(!open)show();select(active<0?list.querySelectorAll('.bs-item').length-1:active-1);}
    else if(event.key==='Enter'){event.preventDefault();choose(active>=0?active:0);}
    else if(event.key==='Escape'){event.preventDefault();hide();}
    else if(event.key==='Tab')hide();
  });
  document.addEventListener('pointerdown',event=>{if(open&&!root.contains(event.target)){hide();input.blur();}});
  document.addEventListener('keydown',event=>{
    if(event.key!=='/'||event.metaKey||event.ctrlKey||event.altKey)return;
    const target=event.target;
    if(document.querySelector('dialog[open]')||target?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName||''))return;
    event.preventDefault();show();input.focus();
  });
  window.addEventListener('orbit-lang',()=>{if(open)render();});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',build);else build();
})();
