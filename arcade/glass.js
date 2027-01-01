(() => {
  const id=new URLSearchParams(location.search).get('game');
  const routes=new Map([['castle','../castle/'],['classic','../classic/'],['v2','../']]);
  const url=routes.get(id)||'../';
  if(!glassDevice()) return location.replace(url);
  const frame=document.querySelector('iframe'), pads=document.querySelector('#pads');
  const modes=[...document.querySelectorAll('nav button')];
  const held=new Map(), active=new Map();
  const defaults=[
    {left:'KeyA',right:'KeyD',up:'KeyW',down:'KeyS',l:'KeyF',h:'KeyG'},
    {left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown',l:'Numpad1',h:'Numpad2'}
  ];
  function binding(p,action){
    let map;
    try{
      if(id!=='castle') map=JSON.parse(localStorage.getItem('sfg_keys_v2'))?.b;
      if(!map && id!=='v2') map=JSON.parse(localStorage.getItem('sfg_keys_v1'));
    }catch{}
    return map?.[p]?.[action]||defaults[p][action];
  }
  function key(code,down){
    const w=frame.contentWindow;
    w.dispatchEvent(new w.KeyboardEvent(down?'keydown':'keyup',{code,key:code.replace(/^Key/,'').toLowerCase(),bubbles:true,cancelable:true}));
  }
  function change(state,actions){
    const next=new Set(actions.map(a=>binding(state.p,a)));
    for(const code of state.keys) if(!next.has(code)){
      const count=held.get(code)-1;
      if(count) held.set(code,count);
      else {held.delete(code);key(code,false)}
    }
    for(const code of next) if(!state.keys.has(code)){
      const count=held.get(code)||0;
      held.set(code,count+1);
      if(!count) key(code,true);
    }
    state.keys=next;
  }
  function move(e){
    const s=active.get(e.pointerId);
    if(!s?.knob)return;
    const r=s.el.getBoundingClientRect(), radius=r.width*.275;
    let x=(e.clientX-r.left-r.width/2)/radius,y=(e.clientY-r.top-r.height/2)/radius;
    const norm=Math.max(1,Math.hypot(x,y));
    x/=norm;y/=norm;
    s.knob.style.transform='translate('+x*radius+'px,'+y*radius+'px)';
    const dirs=[];
    if(Math.abs(x)>.38)dirs.push(x<0?'left':'right');
    if(Math.abs(y)>.38)dirs.push(y<0?'up':'down');
    change(s,dirs);
  }
  function end(e){
    const s=active.get(e.pointerId);
    if(!s)return;
    active.delete(e.pointerId);
    change(s,[]);
    s.el.classList.remove('on');
    if(s.knob)s.knob.style.transform='';
  }
  function clear(){for(const pointerId of active.keys())end({pointerId})}
  function layout(n){
    clear();
    document.body.classList.toggle('duo',n===2);
    modes.forEach((b,i)=>b.setAttribute('aria-pressed',String(i+1===n)));
    pads.replaceChildren();
    for(let p=0;p<n;p++){
      const section=document.createElement('section');
      for(const [cls,label,action] of [['stick','이동',''],['b','B','h'],['a','A','l']]){
        const el=document.createElement('button');
        el.className=cls;
        el.setAttribute('aria-label',(p+1)+'P '+label);
        if(action)el.textContent=label;
        else el.append(document.createElement('i'));
        el.onpointerdown=e=>{
          e.preventDefault();
          if(el.classList.contains('on'))return;
          el.setPointerCapture(e.pointerId);
          el.classList.add('on');
          const s={p,el,knob:el.firstElementChild,keys:new Set()};
          active.set(e.pointerId,s);
          if(action)change(s,[action]);else move(e);
        };
        el.onpointermove=move;
        el.onpointerup=el.onpointercancel=el.onlostpointercapture=end;
        section.append(el);
      }
      pads.append(section);
    }
  }
  modes.forEach((b,i)=>b.onclick=()=>layout(i+1));
  document.querySelector('#pause').onclick=()=>{clear();key('Escape',true);key('Escape',false)};
  for(const event of ['blur','pagehide','resize'])window.addEventListener(event,clear);
  document.addEventListener('visibilitychange',clear);
  frame.onload=()=>{clear();layout(document.body.classList.contains('duo')?2:1)};
  frame.src=url;
})();
