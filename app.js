(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const map = $('map'), tiles = $('tiles'), overlay = $('overlay');
  const home = {lat:25.9223, lng:68.6210};
  const storageKey = 'shahdadpur-plots-v1';
  let center = {...home}, zoom = 15, mode = '', draft = [], editing = null, selected = null;
  let plots = [], drag = null, messageTimer, installPrompt;
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const wrap = (n,m) => ((n % m) + m) % m;
  function project(p,z=zoom) {
    const size = 256 * 2**z, s = Math.sin(clamp(p.lat,-85.0511,85.0511)*Math.PI/180);
    return {x:(p.lng+180)/360*size,y:(0.5-Math.log((1+s)/(1-s))/(4*Math.PI))*size};
  }
  function unproject(x,y,z=zoom) {
    const size=256*2**z;
    return {lng:wrap(x/size*360,360)-180,lat:Math.atan(Math.sinh(Math.PI*(1-2*clamp(y,0,size)/size)))*180/Math.PI};
  }
  function screen(p) {
    const a=project(p), c=project(center), size=256*2**zoom;
    let dx=a.x-c.x; dx-=Math.round(dx/size)*size;
    return {x:map.clientWidth/2+dx,y:map.clientHeight/2+a.y-c.y};
  }
  function at(x,y) {
    const c=project(center);
    return unproject(c.x+x-map.clientWidth/2,c.y+y-map.clientHeight/2);
  }
  function message(s) {
    $('map-message').textContent=s; $('map-message').hidden=false;
    clearTimeout(messageTimer); messageTimer=setTimeout(()=>$('map-message').hidden=true,3500);
  }
  const tileCache = new Map();
  function renderMap() {
    const w=map.clientWidth,h=map.clientHeight;
    if(!w||!h)return;
    const c=project(center), left=c.x-w/2, top=c.y-h/2, n=2**zoom;
    const keep=new Set();
    for(let x=Math.floor(left/256);x<=Math.floor((left+w)/256);x++){
      for(let y=Math.floor(top/256);y<=Math.floor((top+h)/256);y++){
        if(y<0||y>=n)continue;
        const key=zoom+'/'+x+'/'+y; keep.add(key);
        let img=tileCache.get(key);
        if(!img){
          img=document.createElement('img');img.alt='';img.draggable=false;
          img.src='https://tile.openstreetmap.org/'+zoom+'/'+wrap(x,n)+'/'+y+'.png';
          tileCache.set(key,img);tiles.append(img);
        }
        img.style.left=(x*256-left)+'px';img.style.top=(y*256-top)+'px';
      }
    }
    for(const [key,img] of tileCache)if(!keep.has(key)){img.remove();tileCache.delete(key);}
    const meters=156543.03392*Math.cos(center.lat*Math.PI/180)/2**zoom;
    const raw=meters*100, power=10**Math.floor(Math.log10(raw));
    const dist=[5,2,1].map(v=>v*power).find(v=>v<=raw)||power/2;
    $('scale').style.width=(dist/meters)+'px';$('scale').textContent=dist>=1000?(dist/1000)+' km':dist+' m';
    renderShapes();
  }
  const ns='http://www.w3.org/2000/svg';
  function svg(tag,attrs) {
    const el=document.createElementNS(ns,tag);
    for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
    return el;
  }
  function renderShapes() {
    overlay.replaceChildren();
    function shape(points,kind,color,id) {
      const pts=points.map(screen);
      if(!pts.length)return;
      const g=svg('g',{class:id?'saved':'','data-id':id||''});
      if(kind==='polygon'&&pts.length>1){
        g.append(svg(pts.length>=3?'polygon':'polyline',{
          points:pts.map(p=>p.x+','+p.y).join(' '),fill:pts.length>=3?color+'33':'none',
          stroke:color,'stroke-width':3,'stroke-linejoin':'round'
        }));
      }
      for(const p of pts)g.append(svg('circle',{cx:p.x,cy:p.y,r:kind==='pin'?9:5,fill:color,stroke:'#fff','stroke-width':2}));
      if(id)g.addEventListener('click',e=>{if(mode)return;e.stopPropagation();focusPlot(id,false);});
      overlay.append(g);
    }
    for(const p of plots){
      if(p.id===editing)continue;
      const color=p.id===selected?'#b46a18':({Available:'#28745d',Reserved:'#b46a18',Sold:'#a24c40',Other:'#596b81'}[p.status]||'#28745d');
      shape(p.points,p.kind,color,p.id);
    }
    if(draft.length)shape(draft,mode==='pin'?'pin':(editing&&plots.find(p=>p.id===editing)?.kind==='pin'?'pin':'polygon'),'#b46a18',null);
  }
  function setZoom(z,x=map.clientWidth/2,y=map.clientHeight/2) {
    z=clamp(z,3,19);if(z===zoom)return;
    const anchor=at(x,y);zoom=z;
    const p=project(anchor);
    center=unproject(p.x-x+map.clientWidth/2,p.y-y+map.clientHeight/2);
    renderMap();
  }
  function setMode(m) {
    mode=m;draft=[];editing=null;$('editor').hidden=true;
    $('drawing').hidden=!m;
    $('pin-mode').classList.toggle('active',m==='pin');
    $('draw-mode').classList.toggle('active',m==='polygon');
    map.classList.toggle('marking',!!m);
    $('draw-help').textContent=m==='pin'?'Map par plot ki jagah tap karein.':'Boundary ke corners map par tap karein. Kam az kam 3 points chahiye.';
    $('undo').hidden=m!=='polygon';$('finish').hidden=m!=='polygon';
    renderShapes();updateDraw();
  }
  function updateDraw() {$('undo').disabled=!draft.length;$('finish').disabled=draft.length<3;}
  function openEditor(id=null) {
    const p=plots.find(p=>p.id===id);
    editing=id;
    if(p)draft=p.points.map(q=>({...q}));
    $('drawing').hidden=true;map.classList.remove('marking');
    $('editor-title').textContent=p?'Edit plot details':'New plot details';
    $('plot-name').value=p?.name||'';$('locality').value=p?.locality||'';
    $('status').value=p?.status||'Available';$('notes').value=p?.notes||'';
    $('measure').textContent=measure(draft,p?.kind||mode);
    $('editor').hidden=false;$('plot-name').focus();renderShapes();
  }
  function measure(points,kind) {
    if(kind!=='polygon'||points.length<3)return 'Location: '+(points[0]?.lat.toFixed(6)||'')+', '+(points[0]?.lng.toFixed(6)||'');
    const rad=Math.PI/180;let sum=0;
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length];
      sum+=(b.lng-a.lng)*rad*(2+Math.sin(a.lat*rad)+Math.sin(b.lat*rad));
    }
    const area=Math.abs(sum)*6371008.8**2/2;
    return 'Approx. '+Math.round(area).toLocaleString()+' m² · '+(area/40.4685642).toFixed(1)+' sq yd';
  }
  function persist() {
    try {localStorage.setItem(storageKey,JSON.stringify(plots));return true;}
    catch {message('Browser storage unavailable. Export a backup.');return false;}
  }
  function renderList() {
    $('count').textContent=plots.length+' '+(plots.length===1?'plot':'plots');
    const list=$('plot-list');list.replaceChildren();
    if(!plots.length){const e=document.createElement('div');e.className='empty';e.textContent='Abhi koi plot save nahi hua.';list.append(e);return;}
    for(const p of [...plots].reverse()){
      const card=document.createElement('div');card.className='card'+(selected===p.id?' selected':'');
      const head=document.createElement('div');head.className='card-top';
      const name=document.createElement('strong');name.textContent=p.name;
      const status=document.createElement('span');status.className='status '+p.status;status.textContent=p.status;
      head.append(name,status);card.append(head);
      const detail=document.createElement('p');detail.textContent=(p.locality||'Shahdadpur')+' · '+(p.kind==='pin'?'Pin':'Boundary');card.append(detail);
      if(p.notes){const n=document.createElement('p');n.textContent=p.notes;card.append(n);}
      const actions=document.createElement('div');actions.className='actions';
      for(const [label,fn] of [['View',()=>focusPlot(p.id,true)],['Edit',()=>{focusPlot(p.id,true);setMode('');selected=p.id;openEditor(p.id);}],['Delete',()=>{
        if(confirm('Delete '+p.name+'?')){plots=plots.filter(q=>q.id!==p.id);if(editing===p.id)setMode('');selected=null;persist();renderList();renderShapes();}
      }]]){
        const b=document.createElement('button');b.textContent=label;b.onclick=fn;actions.append(b);
      }
      card.append(actions);list.append(card);
    }
  }
  function focusPlot(id,recenter) {
    const p=plots.find(q=>q.id===id);if(!p)return;
    selected=id;
    if(recenter){
      const avg=p.points.reduce((a,b)=>({lat:a.lat+b.lat/p.points.length,lng:a.lng+b.lng/p.points.length}),{lat:0,lng:0});
      center=avg;zoom=17;
    }
    renderMap();renderList();
  }
  function valid(p) {
    return p&&typeof p.id==='string'&&typeof p.name==='string'&&['pin','polygon'].includes(p.kind)
      &&['Available','Reserved','Sold','Other'].includes(p.status)&&Array.isArray(p.points)
      &&p.points.length>=(p.kind==='pin'?1:3)&&p.points.length<=500
      &&p.points.every(q=>q&&Number.isFinite(q.lat)&&Number.isFinite(q.lng)&&Math.abs(q.lat)<=85&&Math.abs(q.lng)<=180);
  }
  try {const data=JSON.parse(localStorage.getItem(storageKey)||'[]');if(Array.isArray(data))plots=data.filter(valid);}catch{}
  $('pin-mode').onclick=()=>setMode(mode==='pin'?'':'pin');
  $('draw-mode').onclick=()=>setMode(mode==='polygon'?'':'polygon');
  $('cancel').onclick=()=>setMode('');
  $('undo').onclick=()=>{draft.pop();renderShapes();updateDraw();};
  $('finish').onclick=()=>{if(draft.length>=3)openEditor();};
  $('close-editor').onclick=()=>setMode('');
  $('editor').onsubmit=e=>{
    e.preventDefault();const name=$('plot-name').value.trim();if(!name||!draft.length)return;
    const old=plots.find(p=>p.id===editing);
    const p={id:editing||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9),
      name,locality:$('locality').value.trim(),status:$('status').value,notes:$('notes').value.trim(),
      kind:old?.kind||mode,points:draft.map(q=>({...q}))};
    if(old)plots=plots.map(q=>q.id===editing?p:q);else plots.push(p);
    selected=p.id;const ok=persist();setMode('');renderList();renderShapes();if(ok)message('Plot saved');
  };
  function position(e) {const r=map.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};}
  map.addEventListener('pointerdown',e=>{
    if(e.button!==0||drag)return;
    const hit=e.target.closest('.saved');
    if(hit&&!mode){focusPlot(hit.getAttribute('data-id'),false);return;}
    const p=position(e);drag={id:e.pointerId,start:p,c:project(center),moved:false};
    map.setPointerCapture(e.pointerId);
  });
  map.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const p=position(e),dx=p.x-drag.start.x,dy=p.y-drag.start.y;
    if(Math.hypot(dx,dy)>5)drag.moved=true;
    if(drag.moved){map.classList.add('dragging');center=unproject(drag.c.x-dx,drag.c.y-dy);renderMap();}
  });
  map.addEventListener('pointerup',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const moved=drag.moved;drag=null;map.classList.remove('dragging');
    if(!moved&&mode&&$('editor').hidden){
      const p=position(e);
      if(mode==='pin'){draft=[at(p.x,p.y)];openEditor();}
      else if(draft.length<500){draft.push(at(p.x,p.y));renderShapes();updateDraw();}
    }
  });
  map.addEventListener('pointercancel',()=>{drag=null;map.classList.remove('dragging');});
  map.addEventListener('wheel',e=>{e.preventDefault();const p=position(e);setZoom(zoom+(e.deltaY<0?1:-1),p.x,p.y);},{passive:false});
  map.addEventListener('keydown',e=>{
    if(['+','=','-'].includes(e.key)){e.preventDefault();setZoom(zoom+(e.key==='-'?-1:1));}
    const d={ArrowLeft:[-80,0],ArrowRight:[80,0],ArrowUp:[0,-80],ArrowDown:[0,80]}[e.key];
    if(d){e.preventDefault();const c=project(center);center=unproject(c.x+d[0],c.y+d[1]);renderMap();}
  });
  $('zoom-in').onclick=()=>setZoom(zoom+1);$('zoom-out').onclick=()=>setZoom(zoom-1);
  $('home').onclick=()=>{center={...home};zoom=15;renderMap();};
  $('locate').onclick=()=>{
    if(!navigator.geolocation){message('Location is unavailable');return;}
    navigator.geolocation.getCurrentPosition(p=>{center={lat:p.coords.latitude,lng:p.coords.longitude};zoom=17;renderMap();message('Location found');},
      ()=>message('Location permission denied or unavailable'),{timeout:12000});
  };
  $('export').onclick=()=>{
    const blob=new Blob([JSON.stringify(plots,null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='shahdadpur-plots.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  $('import').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    try {
      const data=JSON.parse(await file.text());
      if(!Array.isArray(data)||!data.every(valid))throw Error();
      const ids=new Set(plots.map(p=>p.id));
      for(const p of data)if(!ids.has(p.id)){plots.push(p);ids.add(p.id);}
      persist();renderList();renderShapes();message('Import complete');
    }catch{message('Invalid plot backup file');}
    e.target.value='';
  };
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('install').hidden=false;});
  $('install').onclick=async()=>{if(installPrompt){await installPrompt.prompt();installPrompt=null;$('install').hidden=true;}};
  if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
  new ResizeObserver(renderMap).observe(map);
  renderMap();renderList();
})();
