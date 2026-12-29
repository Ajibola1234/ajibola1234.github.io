(() => {
  'use strict';
  const root = document.querySelector('[data-flood-explorer]');
  if (!root) return;
  const $ = (selector) => root.querySelector(selector);
  const $$ = (selector) => Array.from(root.querySelectorAll(selector));
  const canvas = $('[data-flood-canvas]');
  const stage = canvas.parentElement;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    $('[data-flood-loading]').textContent = 'Interactive map unavailable. View the original map layouts below.';
    return;
  }
  const layerDir = '../assets/flood-explorer/';
  const state = {mode:'single',pol:'vv',product:'extent',split:50,zoom:1,dx:0,dy:0,w:1,h:1};
  const products = {pre:'Pre-Flood Backscatter',post:'Post-Flood Backscatter',ratio:'Change Ratio',extent:'Candidate Flood Extent'};
  const commonImageSize = [412,438];
  const contextImageSize = [592,425];
  const images = new Map();
  let rect = {x:0,y:0,w:1,h:1}, splitX = 0, scheduled = false;
  const center = (val,min,max) => Math.min(max,Math.max(min,val));
  const currentKeys = () => state.mode === 'context' ? ['study-area'] :
    state.mode === 'time' ? [state.pol+'-pre',state.pol+'-post'] :
    state.mode === 'pol' ? ['vv-'+state.product,'vh-'+state.product] :
    [state.pol+'-'+state.product];
  const getImage = (key) => {
    if (!images.has(key)) {
      const img = new Image();
      const entry = {img,loaded:false,failed:false};
      img.onload = () => {entry.loaded=true;requestDraw();};
      img.onerror = () => {entry.failed=true;requestDraw();};
      images.set(key,entry);
      img.src = layerDir+key+'.png';
    }
    return images.get(key);
  };
  function getRect() {
    const [iw,ih] = state.mode==='context' ? contextImageSize : commonImageSize;
    const inset = Math.min(20,state.w*.035);
    const fit = Math.min((state.w-2*inset)/iw,(state.h-2*inset)/ih);
    const w=iw*fit*state.zoom, h=ih*fit*state.zoom;
    const mx = Math.max(0,(w-state.w)/2);
    const my = Math.max(0,(h-state.h)/2);
    state.dx=center(state.dx,-mx,mx);
    state.dy=center(state.dy,-my,my);
    return {x:(state.w-w)/2+state.dx,y:(state.h-h)/2+state.dy,w,h};
  }
  function splitBounds() {
    const start=Math.max(0,rect.x), end=Math.min(state.w,rect.x+rect.w);
    return [start,Math.max(start+1,end)];
  }
  function requestDraw() {
    if (!scheduled) {
      scheduled=true;
      requestAnimationFrame(() => {scheduled=false;draw();});
    }
  }
  function draw() {
    const {w,h}=state;
    if(w<2||h<2)return;
    const dpr=Math.min(window.devicePixelRatio || 1,2);
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)) {
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.fillStyle='#1a3033';ctx.fillRect(0,0,w,h);
    rect=getRect();
    const [splitStart,splitEnd]=splitBounds();
    splitX=splitStart+(splitEnd-splitStart)*state.split/100;
    const keys=currentKeys(), entries=keys.map(getImage);
    ctx.imageSmoothingEnabled=true;
    if(entries.every(e=>e.loaded)){
      if(keys.length===1){
        ctx.drawImage(entries[0].img,rect.x,rect.y,rect.w,rect.h);
      }else{
        ctx.drawImage(entries[1].img,rect.x,rect.y,rect.w,rect.h);
        ctx.save();ctx.beginPath();ctx.rect(0,0,splitX,h);ctx.clip();
        ctx.drawImage(entries[0].img,rect.x,rect.y,rect.w,rect.h);ctx.restore();
      }
      $('[data-flood-loading]').hidden=true;
    }else{
      const message=$('[data-flood-loading]');
      message.textContent=entries.some(e=>e.failed)?'This layer could not load. The original map layouts are available below.':'Loading map layers…';
      message.hidden=false;
      // Preserve the currently available layer during other layer downloads.
      if(entries[0].loaded)ctx.drawImage(entries[0].img,rect.x,rect.y,rect.w,rect.h);
    }
    const handle=$('[data-flood-swipe-handle]');
    handle.style.left=splitX+'px';
    $('[data-flood-zoom-level]').textContent=Math.round(state.zoom*100)+'%';
    $('[data-flood-zoom="out"]').disabled=state.zoom<=1;
    $('[data-flood-zoom="in"]').disabled=state.zoom>=5;
  }
  const swatch = (colour,label) => '<div class="flood-legend-item"><span class="flood-swatch" style="--swatch:'+colour+'"></span><span>'+label+'</span></div>';
  function update() {
    const comparison=state.mode==='time'||state.mode==='pol';
    const pol=state.pol.toUpperCase();
    const key=currentKeys()[0];
    const isContext=state.mode==='context';
    const product=state.mode==='time'?'pre':state.product;
    let active=pol+' '+products[product], left='',right='',legend='',method='',insight='';
    if(isContext){
      active='Study Area Reference';
      legend=swatch('#45574a','Land and settlements')+swatch('#164251','Caribbean Sea')+swatch('linear-gradient(180deg,transparent 38%,#101010 38%,#101010 62%,transparent 62%)','Black boundary: selected study area');
      method='<b>Montería and Cereté</b>Department of Córdoba, northern Colombia.';
      insight='I selected the low-lying Sinú River corridor to examine flooding across rural and urban areas. This satellite reference is from the study-area delineation in my ArcGIS Pro workflow (Esri World Imagery and Hybrid Reference).';
    }else{
      if(state.mode==='time'){
        active=pol+' Backscatter Comparison';
        left='21 Jan 2026 · Before';right='14 Feb 2026 · After';
        insight='I observed more extensive dark areas in the post-flood image along the Sinú River. Lower radar return can indicate smooth water surfaces, although wet soil, shadow and vegetation may also affect the signal. Drag the divider to compare the same part of the study area.';
      } else if(state.mode==='pol'){
        active='VV vs VH · '+products[product];
        left='VV · Co-polarised';right='VH · Cross-polarised';
        insight='I observed broadly similar patterns in the VV and VH results, particularly along the western and central floodplain. Differences reflect the distinct response of each polarisation to surface properties and the separate classification thresholds.';
      } else if(product==='pre') {
        insight='I used the 21 January acquisition as the reference for my change detection workflow. Dark regions in the baseline are not automatically floodwater.';
      } else if(product==='post') {
        insight='I observed an expansion of low-backscatter areas after the flood event, especially along the main river corridor and its adjacent low-lying areas.';
      } else if(product==='ratio') {
        insight='I calculated the ratio of post-flood to pre-flood Sigma0 backscatter. Blue marks decreases, white indicates near-stable returns and warm colours show increases in backscatter.';
      } else {
        insight='I identified candidate inundation mainly along the Sinú River and its surrounding floodplain. The blue patches represent areas meeting the selected backscatter-ratio threshold';
      }
      if(product==='ratio'){
        legend=swatch('#0877a6','Very strong decrease (0)')+swatch('#8ec8db','Decrease (0.5)')+swatch('#f5f5f4','Near-stable (1)')+swatch('#f4a580','Increase (1.5)')+swatch('#cb0028','Strong increase (2)');
      }else if(product==='extent'){
        legend=swatch('#0673f9','Candidate flooded area')+swatch('linear-gradient(90deg,#181818,#b8b8b8)','Radar backscatter background')+swatch('#fff','Outside mapped image / blank');
      }else{
        legend=swatch('#222','Low backscatter')+swatch('#aaa','Higher backscatter')+swatch('#fff','Outside mapped image / blank');
      }
      if(product==='extent'){
        method=state.mode==='pol'?'<b>Flood Detection Thresholds</b>VV ratio &lt; 0.6<br>VH ratio &lt; 0.5':'<b>Detection Threshold · '+pol+'</b>Post-flood / pre-flood ratio &lt; '+(state.pol==='vv'?'0.6':'0.5');
      }else if(product==='ratio'){
        method='<b>Backscatter Change</b>Ratio = Sigma0 (post) / Sigma0 (pre).';
      }else{
        method='<b>Acquisition Interval</b>21 January to 14 February 2026 · 24 days.';
      }
    }
    $$('[data-flood-mode]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.floodMode===state.mode)));
    $$('[data-flood-pol]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.floodPol===state.pol)));
    $('[data-flood-channel]').hidden=isContext||state.mode==='pol';
    $('[data-flood-products]').hidden=isContext||state.mode==='time';
    $('[data-flood-active]').textContent=active;
    $('[data-flood-left-label]').textContent=left;
    $('[data-flood-right-label]').textContent=right;
    $('[data-flood-left-label]').hidden=!comparison;
    $('[data-flood-right-label]').hidden=!comparison;
    $('[data-flood-swipe-bar]').hidden=!comparison;
    $('[data-flood-swipe-handle]').hidden=!comparison;
    $('[data-flood-legend]').innerHTML=legend;
    $('[data-flood-method]').innerHTML=method;
    $('[data-flood-insight]').textContent=insight;
    const link=$('[data-flood-download]');link.href=layerDir+key+'.png';
    link.download=(isContext?'Study-Area-Reference':key.toUpperCase())+'.png';
    link.innerHTML=(comparison?'Download Left Layer':'Download Layer')+' <span aria-hidden="true">↓</span>';
    canvas.setAttribute('aria-label',active+'. Drag to pan, use plus and minus keys to zoom, and arrow keys to pan.');
    // Update immediately and again at the new size after the control layout settles.
    currentKeys().forEach(getImage);requestDraw();
  }
  function resize() {
    const bounds=stage.getBoundingClientRect();
    state.w=bounds.width;state.h=bounds.height;
    requestDraw();
  }
  function reset() {state.zoom=1;state.dx=0;state.dy=0;requestDraw();}
  function zoom(mult,x=state.w/2,y=state.h/2) {
    const before=getRect(), next=center(state.zoom*mult,1,5);
    if(next===state.zoom)return;
    const u=(x-before.x)/before.w,v=(y-before.y)/before.h, factor=next/state.zoom;
    state.zoom=next;
    const nw=before.w*factor,nh=before.h*factor;
    state.dx=x-u*nw-(state.w-nw)/2;
    state.dy=y-v*nh-(state.h-nh)/2;
    requestDraw();
  }
  function setSplit(p){
    state.split=center(Math.round(p),0,100);
    $('#flood-swipe-input').value=String(state.split);
    $('[data-flood-swipe-output]').value=state.split+'%';
    $('[data-flood-swipe-output]').textContent=state.split+'%';
    requestDraw();
  }
  $$('[data-flood-mode]').forEach(btn=>btn.addEventListener('click',()=>{
    const old=state.mode;state.mode=btn.dataset.floodMode;
    if(state.mode==='context'||old==='context')reset();
    setSplit(50);update();
  }));
  $$('[data-flood-pol]').forEach(btn=>btn.addEventListener('click',()=>{state.pol=btn.dataset.floodPol;update();}));
  $$('input[name="flood-layer"]').forEach(radio=>radio.addEventListener('change',()=>{if(radio.checked){state.product=radio.value;update();}}));
  $('#flood-swipe-input').addEventListener('input',e=>setSplit(Number(e.target.value)));
  $('[data-flood-reset]').addEventListener('click',reset);
  $('[data-flood-zoom="in"]').addEventListener('click',()=>zoom(1.35));
  $('[data-flood-zoom="out"]').addEventListener('click',()=>zoom(1/1.35));
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();const bounds=stage.getBoundingClientRect();
    zoom(Math.exp(-e.deltaY*.0018),e.clientX-bounds.left,e.clientY-bounds.top);
  },{passive:false});
  canvas.addEventListener('keydown',e=>{
    if(['+','=','-','_','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))e.preventDefault();
    switch(e.key){
      case '+':case '=':zoom(1.35);break;
      case '-':case '_':zoom(1/1.35);break;
      case 'ArrowLeft':state.dx+=35;break;
      case 'ArrowRight':state.dx-=35;break;
      case 'ArrowUp':state.dy+=35;break;
      case 'ArrowDown':state.dy-=35;break;
      case 'Home':reset();break;
    }
    requestDraw();
  });
  const points=new Map();
  const gesture=()=> {
    const list=Array.from(points.values());
    if(list.length===1)return {x:list[0].x,y:list[0].y,d:0};
    const [a,b]=list;
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)};
  };
  canvas.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'&&e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    points.set(e.pointerId,{x:e.clientX,y:e.clientY});
    canvas.classList.add('is-dragging');
  });
  canvas.addEventListener('pointermove',e=>{
    if(!points.has(e.pointerId))return;
    const before=gesture();points.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const after=gesture();
    state.dx+=after.x-before.x;state.dy+=after.y-before.y;
    if(before.d>0&&after.d>0){
      const b=stage.getBoundingClientRect();zoom(after.d/before.d,after.x-b.left,after.y-b.top);
    }
    requestDraw();
  });
  function endPan(e){points.delete(e.pointerId);if(!points.size)canvas.classList.remove('is-dragging');}
  ['pointerup','pointercancel','lostpointercapture'].forEach(event=>canvas.addEventListener(event,endPan));
  const handle=$('[data-flood-swipe-handle]');
  function moveSplit(e){
    const bounds=stage.getBoundingClientRect(),[start,end]=splitBounds();
    setSplit((e.clientX-bounds.left-start)/(end-start)*100);
  }
  handle.addEventListener('pointerdown',e=>{handle.setPointerCapture(e.pointerId);moveSplit(e);});
  handle.addEventListener('pointermove',e=>{if(handle.hasPointerCapture(e.pointerId))moveSplit(e);});
  const full=$('[data-flood-fullscreen]');
  function fullState(){
    const active=document.fullscreenElement===root||root.classList.contains('flood-expanded');
    full.setAttribute('aria-label',active?'Exit full screen':'Enter full screen');
    full.innerHTML=active?'⛶ <span>Exit Full Screen</span>':'⛶ <span>Full Screen</span>';
    resize();
  }
  function expanded(on){
    root.classList.toggle('flood-expanded',on);
    document.body.style.overflow=on?'hidden':'';
    fullState();
  }
  full.addEventListener('click',async()=>{
    if(document.fullscreenElement===root){await document.exitFullscreen();return;}
    if(root.classList.contains('flood-expanded')){expanded(false);return;}
    try {if(root.requestFullscreen){await root.requestFullscreen();}else expanded(true);}
    catch{expanded(true);}
  });
  document.addEventListener('fullscreenchange',fullState);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&root.classList.contains('flood-expanded'))expanded(false);});
  if('ResizeObserver' in window)new ResizeObserver(resize).observe(stage);
  else window.addEventListener('resize',resize);
  update();resize();
  // Prefetch the remaining map images after the first visible layer is requested.
  window.addEventListener('load',()=>{
    const keys=['study-area'];for(const pol of ['vv','vh'])for(const p of Object.keys(products))keys.push(pol+'-'+p);
    keys.forEach(getImage);
  },{once:true});
})();
