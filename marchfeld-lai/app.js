'use strict';
(() => {
const D=window.ATLAS;
if(!D||!window.L){document.getElementById('map').textContent='The atlas data or map library did not load. Please refresh the page.';return;}
const $=id=>document.getElementById(id);
const fmt=(n,d=2)=>n==null?'—':Number(n).toFixed(d);
const whole=n=>Number(n).toLocaleString('en-GB');
const percent=n=>((n<1&&n>0)||(n>99.9&&n<100))?fmt(n,2)+'%':fmt(n,1)+'%';
const dateLabel=(iso,long=false)=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:long?'long':'short',year:'numeric',timeZone:'UTC'}).format(new Date(iso+'T00:00:00Z'));
const shortDate=iso=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(iso+'T00:00:00Z'));
const LAI=[[0,'#fff5ce'],[.5,'#f4e3a0'],[1,'#d3e6a4'],[1.5,'#9dce89'],[2,'#5fb87a'],[3,'#269465'],[4,'#096644'],[6.5,'#07382b']];
const RES=[[-2,'#053061'],[-1,'#4393c3'],[0,'#f7f7f7'],[1,'#d6604d'],[2,'#67001f']];
const PART=['#368365','#e3ad55','#785aa1','#c4c6bc'];
const FLAG=['#81b5a0','#d15b3c'];
const layerNames={ann:'ANN-estimated LAI',ref:'MODIS reference LAI',res:'Spatial test residual',partition:'Geographic validation split',ood:'Spectral range flag'};
const colorHex=(v,stops)=>{
  if(v<=stops[0][0])return stops[0][1];
  if(v>=stops.at(-1)[0])return stops.at(-1)[1];
  let i=1;while(stops[i][0]<v)i++;
  const f=(v-stops[i-1][0])/(stops[i][0]-stops[i-1][0]);
  const a=stops[i-1][1].slice(1).match(/../g).map(x=>parseInt(x,16)),b=stops[i][1].slice(1).match(/../g).map(x=>parseInt(x,16));
  return '#'+a.map((x,j)=>Math.round(x+f*(b[j]-x)).toString(16).padStart(2,'0')).join('');
};
const gradient=(stops)=>'linear-gradient(to right,'+stops.map(([v,c])=>c+' '+((v-stops[0][0])/(stops.at(-1)[0]-stops[0][0])*100).toFixed(2)+'%').join(',')+')';
const val=(row,mode,id)=>mode==='partition'?D.cells[id][2]:row?row[({ann:1,ref:2,res:3,ood:6})[mode]]:null;
const color=(v,mode)=>mode==='partition'?PART[v]:mode==='ood'?FLAG[v]:colorHex(v,mode==='res'?RES:LAI);
const params=new URLSearchParams(location.search);
let start=D.dates.findIndex(d=>d.date===params.get('date')); if(start<0)start=5;
const requestedLayer=params.get('layer');
let state={date:start,layer:Object.hasOwn(layerNames,requestedLayer)?requestedLayer:'ann',compare:params.get('compare')==='1',opacity:.9,base:'sat',cell:null,scheme:'spatial',timer:null};
if(state.compare)state.layer='ann';
const rowMaps=D.dates.map(d=>new Map(d.rows.map(r=>[r[0],r])));
let maps=[],syncing=false,toastTimer,resizeFrame;
const current=()=>D.dates[state.date];
const currentRows=()=>rowMaps[state.date];
const bbox=L.latLngBounds(D.bbox);
function toast(message){$('toast').hidden=false;$('toast').textContent=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{$('toast').hidden=true},4500)}
function createMap(id){
  const map=L.map(id,{preferCanvas:true,zoomControl:true,attributionControl:true,minZoom:8,maxZoom:16,zoomSnap:.25,zoomDelta:.75,scrollWheelZoom:false,keyboard:true});
  map.attributionControl.setPrefix('<a href="https://leafletjs.com/" target="_blank" rel="noopener">Leaflet</a>');
  L.control.scale({imperial:false,position:'bottomleft'}).addTo(map);
  const canvas=L.canvas({padding:.45});
  map.createPane('gridOutline');map.getPane('gridOutline').style.zIndex=430;map.getPane('gridOutline').style.pointerEvents='none';
  map.createPane('selectedGrid');map.getPane('selectedGrid').style.zIndex=460;map.getPane('selectedGrid').style.pointerEvents='none';
  const dataGroup=L.layerGroup().addTo(map);
  const selectedGroup=L.layerGroup().addTo(map);
  const border=L.rectangle(bbox,{pane:'gridOutline',color:'#b5d5c2',weight:1.35,dashArray:'6 5',fill:false,interactive:false}).addTo(map);
  map.fitBounds(bbox,{padding:[22,22]});
  const m={map,dataGroup,selectedGroup,canvas,border,baseLayer:null,mode:'ann',tileFailed:false};
  maps.push(m);setBase(m,state.base);
  map.on('moveend zoomend',()=>{
    if(!state.compare||syncing||maps.length<2)return;
    const target=maps.find(x=>x!==m);if(!target)return;
    const center=map.getCenter(), zoom=map.getZoom();
    if(target.map.getCenter().distanceTo(center)>10||Math.abs(target.map.getZoom()-zoom)>.05){
      syncing=true;target.map.setView(center,zoom,{animate:false});syncing=false;
    }
  });
  return m;
}
function setBase(m,base){
  if(m.baseLayer){m.map.removeLayer(m.baseLayer);m.baseLayer=null}
  m.tileFailed=false;
  m.map.getContainer().classList.toggle('dark-street',base==='light');
  if(base==='none'){return;}
  const options=base==='sat'?{
    url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution:'Tiles © Esri'
  }:{
    url:'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'
  };
  m.baseLayer=L.tileLayer(options.url,{attribution:options.attribution,maxZoom:18,subdomains:'abcd',crossOrigin:true});
  let errors=0,loaded=0;
  m.baseLayer.on('tileload',()=>{loaded++});
  m.baseLayer.on('tileerror',()=>{errors++;if(errors>=4&&loaded===0&&!m.tileFailed){m.tileFailed=true;if(m.baseLayer){m.map.removeLayer(m.baseLayer);m.baseLayer=null;}toast('Background tiles unavailable. The verified analysis grid remains interactive.')}});
  m.baseLayer.addTo(m.map);
}
function entries(mode){
  if(mode==='partition')return D.cells.map((c,id)=>[id,c[2]]);
  return current().rows.map(r=>[r[0],val(r,mode,r[0])]).filter(r=>r[1]!=null);
}
function renderMap(m,mode){
  m.mode=mode;m.map.closePopup();m.dataGroup.clearLayers();
  for(const [id,v] of entries(mode)){
    const c=D.cells[id],p=L.polygon(c[0],{renderer:m.canvas,weight:.25,color:'#f5fbf4',opacity:.38,fillColor:color(v,mode),fillOpacity:state.opacity,interactive:true,bubblingMouseEvents:false});
    p._agriCell=id;
    p.on('click',e=>{
      selectCell(id);
      const r=currentRows().get(id),c=D.cells[id];
      const body='<div class="cell-pop"><strong>Grid '+c[3]+' / '+c[4]+'</strong><span class="cell-pop-meta">'+dateLabel(current().date)+' · '+D.partitions[c[2]]+'</span><table><tbody><tr><th>ANN LAI</th><td>'+fmt(r?.[1],2)+'</td></tr><tr><th>MODIS LAI</th><td>'+fmt(r?.[2],2)+'</td></tr><tr><th>Test residual</th><td>'+fmt(r?.[3],2)+'</td></tr></tbody></table><small>Values in m²/m². Full time series in Grid cell details.</small></div>';
      L.popup({maxWidth:250,closeButton:true,autoPan:true,className:'grid-popover'}).setLatLng(e.latlng).setContent(body).openOn(m.map);
    });
    m.dataGroup.addLayer(p);
  }
  renderSelection(m);
}
function renderSelection(m){
  m.selectedGroup.clearLayers();
  if(state.cell===null)return;
  L.polygon(D.cells[state.cell][0],{pane:'selectedGrid',color:'#f1f8de',weight:2.5,dashArray:'3 2',fill:false,interactive:false}).addTo(m.selectedGroup);
}
function resetExtent(){
  syncing=true;
  const visible=maps.filter((m,j)=>j===0||state.compare);
  visible.forEach(m=>m.map.fitBounds(bbox,{padding:[24,24],animate:false}));
  if(state.compare&&visible.length===2){
    const z=Math.min(...visible.map(m=>m.map.getZoom()));visible.forEach(m=>m.map.setView(bbox.getCenter(),z,{animate:false}));
  }
  syncing=false;
}
const mainMap=createMap('map');
function updateCompare(){
  $('secondPanel').hidden=!state.compare;
  $('mapPanels').classList.toggle('comparing',state.compare);
  $('compareBtn').setAttribute('aria-pressed',String(state.compare));
  $('compareBtn').classList.toggle('active',state.compare);
  if(state.compare&&maps.length===1)createMap('compareMap');
  requestAnimationFrame(()=>{
    maps.filter((m,i)=>i===0||state.compare).forEach(m=>m.map.invalidateSize({pan:false}));
    resetExtent();renderMaps();
  });
}
function renderMaps(){
  renderMap(mainMap,state.compare?'ann':state.layer);
  if(state.compare&&maps[1])renderMap(maps[1],'ref');
  $('mapLabel').textContent=layerNames[state.compare?'ann':state.layer];
  document.querySelectorAll('.layer-btn').forEach(el=>{
    const yes=el.dataset.layer===state.layer;el.classList.toggle('active',yes);el.setAttribute('aria-pressed',String(yes));
  });
}
function renderLegend(){
  const mode=state.layer;
  let html='',note='';
  if(mode==='ann'||mode==='ref'){
    html='<div><div class="legend-label">Leaf area index (m² leaf area / m² ground)</div><div class="legend-ramp" style="background:'+gradient(LAI)+'"></div><div class="legend-ticks positioned"><span style="left:0.0%">0</span><span style="left:15.384615384615385%">1</span><span style="left:30.76923076923077%">2</span><span style="left:46.15384615384615%">3</span><span style="left:61.53846153846154%">4</span><span style="left:76.92307692307693%">5</span><span style="left:100.0%">6.5</span></div></div>';
    note='Shared colour scale: yellow-green indicates lower LAI; dark green indicates higher LAI. Blank cells have no eligible value.';
  }else if(mode==='res'){
    html='<div><div class="legend-label">Residual · ANN minus MODIS (m²/m²)</div><div class="legend-ramp" style="background:'+gradient(RES)+'"></div><div class="legend-ticks"><span>≤ −2</span><span>−1</span><span>0</span><span>+1</span><span>≥ +2</span></div></div>';
    note='Blue: underestimation. Red: overestimation. Only held-out geographic test cells with valid references are mapped.';
  }else if(mode==='partition'){
    html='<div><div class="legend-label">Geographic split (all dates)</div><div class="legend-cat">'+D.partitions.map((p,i)=>'<span><i style="background:'+PART[i]+'"></i>'+p+'</span>').join('')+'</div></div>';
    note='All dates from one cell belong to the same split. Buffer cells are excluded from training and validation.';
  }else{
    html='<div><div class="legend-label">Spectral training-range diagnostic</div><div class="legend-cat"><span><i style="background:'+FLAG[0]+'"></i>Inside range</span><span><i style="background:'+FLAG[1]+'"></i>Outside range</span></div></div>';
    note='At least one input band outside the training range is flagged. This is not a calibrated uncertainty measure.';
  }
  $('legend').innerHTML=html+'<div class="legend-note">'+note+'</div>';
}
function renderInspector(){
  const d=current();$('dateText').textContent=dateLabel(d.date);
  $('dateSelect').value=state.date;$('dateRange').value=state.date;$('dateRange').setAttribute('aria-valuetext',dateLabel(d.date,true));
  const tag=d.coverage<25?'Sparse coverage':d.coverage<80?'Partial coverage':'High coverage';
  $('coverageBadge').textContent=tag;$('coverageBadge').classList.toggle('sparse',d.coverage<25);
  let num=d.annMedian,label='Median ANN LAI',unit='m²/m²',context='Each median uses its respective available cells.';
  if(state.layer==='ref'){num=d.refMedian;label='Median MODIS LAI';context='Each median uses its respective available cells.'}
  else if(state.layer==='res'){num=d.bias;label='Mean test residual';context='Held-out ANN minus MODIS'}
  else if(state.layer==='partition'){num=D.cells.length;label='Observed grid cells';unit='cells';context='All dates; one fixed geographic partition'}
  else if(state.layer==='ood'){num=d.rows.filter(r=>r[6]).length;label='Flagged cells';unit='cells';context='At least one band outside the training range'}
  $('dateMedian').textContent=(state.layer==='partition'||state.layer==='ood')?whole(num):fmt(num,2);$('statLabel').textContent=label;$('statUnit').textContent=unit;$('statContext').textContent=context;
  const showLAI=state.layer==='ann'||state.layer==='ref';
  $('secondaryStat').hidden=!showLAI;
  $('secondaryLabel').textContent=state.layer==='ref'?'Median ANN LAI':'Median MODIS LAI';
  $('secondaryMedian').textContent=fmt(state.layer==='ref'?d.annMedian:d.refMedian,2);
  $('eligibleN').textContent=whole(d.n);$('refN').textContent=whole(d.ref);$('testN').textContent=whole(d.testN);$('dateRmse').textContent=fmt(d.rmse,3);
  $('coverageText').textContent=percent(d.coverage);$('coverageBar').style.width=d.coverage+'%';
  $('coverageBar').style.background=d.coverage<25?'#dfb475':'#8bc7ac';
  $('dateWarning').hidden=d.coverage>=25&&d.testN>=30;
  $('dateWarning').textContent=d.coverage<25?'Limited coverage: '+whole(d.n)+' cells. Missing areas are unavailable, not zero LAI.'+ (d.testN<30?' Test sample is very small ('+d.testN+').':''):'Small held-out test sample; interpret date-level metrics cautiously.';
  $('dateTicks').querySelectorAll('button').forEach((el,i)=>{el.classList.toggle('active',i===state.date);el.setAttribute('aria-current',i===state.date?'date':'false')});
  $('prevBtn').disabled=state.date===0;$('nextBtn').disabled=state.date===D.dates.length-1;
  $('geojsonBtn').textContent=state.layer==='partition'?'Download partition GeoJSON':'Download date GeoJSON';
  renderDistribution();renderDateTable();renderCell();
}
function renderDistribution(){
  const show=state.layer==='ann'||state.layer==='ref';
  $('distributionSection').hidden=!show;if(!show)return;
  const isRef=state.layer==='ref',values=current().rows.map(r=>r[isRef?2:1]).filter(v=>v!=null);
  const bins=[0,0,0,0,0],labels=['0–&lt;1','1–&lt;2','2–&lt;3','3–&lt;4','≥4'];
  values.forEach(v=>bins[Math.min(4,Math.max(0,Math.floor(v)))]++);
  $('distributionTitle').textContent=(isRef?'MODIS':'ANN')+' LAI distribution';
  $('distributionN').textContent=whole(values.length)+' cells';
  $('distributionChart').innerHTML=bins.map((n,i)=>{
    const pct=values.length?100*n/values.length:0;
    return '<div class="distribution-row" title="'+whole(n)+' cells ('+percent(pct)+')"><span>'+labels[i]+'</span><span class="distribution-track"><span style="background:'+colorHex(i+.5,LAI)+';width:'+pct+'%"></span></span><strong>'+percent(pct)+'</strong></div>';
  }).join('');
}
function renderDateTable(){
  // The full observation table is baked into the HTML from the source data.
  // Date changes only update its selection, so rows never depend on JavaScript rendering.
  $('dateTableBody').querySelectorAll('tr[data-observation]').forEach((row,i)=>{
    const selected=i===state.date;
    row.classList.toggle('selected',selected);
    const link=row.querySelector('a');
    if(selected)link.setAttribute('aria-current','date');else link.removeAttribute('aria-current');
  });
}
function selectCell(id){state.cell=id;maps.forEach(renderSelection);renderCell()}
function renderCell(){
  const cell=state.cell;
  $('clearCell').hidden=cell===null;
  if(cell===null){$('cellDetail').innerHTML='<div class="cell-empty"><p>Select a cell for its LAI time series.</p></div>';return;}
  const c=D.cells[cell],r=currentRows().get(cell),loc=c[1];
  const n=(v,d=2)=>v==null?'—':fmt(v,d);
  $('cellDetail').innerHTML='<div class="cell-kicker">Grid '+c[3]+' / '+c[4]+' · '+D.partitions[c[2]]+'<br>'+loc[0].toFixed(4)+'° N, '+loc[1].toFixed(4)+'° E</div><table class="cell-values"><tbody><tr><th scope="row">ANN LAI (m²/m²)</th><td>'+n(r?.[1])+'</td></tr><tr><th scope="row">MODIS LAI (m²/m²)</th><td>'+n(r?.[2])+'</td></tr><tr><th scope="row">Held-out residual (m²/m²)</th><td>'+n(r?.[3])+'</td></tr><tr><th scope="row">Clear / crop fraction</th><td>'+(r?Math.round(r[4]*100)+'% / '+Math.round(r[5]*100)+'%':'—')+'</td></tr></tbody></table><div class="small-label">CELL LAI THROUGH THE SEASON</div><canvas class="cell-chart" id="cellChart" role="img" aria-label="Selected cell time series of ANN and MODIS reference LAI"></canvas><div class="cell-note">'+(!r?'No eligible observation for this cell on the selected date. ':r[6]?'Spectral range flag: outside training range. ':'')+(c[2]!==2?'Residual is withheld for non-test cells. ':'')+'Green = ANN · gold = MODIS. Gaps = missing values.</div>';
  drawCellChart();
}
function drawPlot(canvas,series,maxY,mini=false){
  if(!canvas)return;
  const rect=canvas.getBoundingClientRect();if(rect.width<5||rect.height<5)return;
  const w=rect.width,h=rect.height,dpr=Math.min(devicePixelRatio||1,2);
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);
  const pad={l:mini?23:43,r:mini?9:17,t:mini?12:19,b:mini?18:32},cw=w-pad.l-pad.r,ch=h-pad.t-pad.b;
  const x=i=>pad.l+i*cw/(D.dates.length-1),y=v=>pad.t+ch*(1-v/maxY);
  ctx.strokeStyle='#35464e';ctx.fillStyle='#a7b6bb';ctx.lineWidth=1;ctx.font=(mini?10:12)+'px system-ui';ctx.textAlign='right';ctx.textBaseline='middle';
  const intervals=mini?2:4;for(let i=0;i<=intervals;i++){let v=i*maxY/intervals,py=y(v);ctx.beginPath();ctx.moveTo(pad.l,py);ctx.lineTo(w-pad.r,py);ctx.stroke();ctx.fillText(v.toFixed(mini?1:1),pad.l-6,py)}
  // Selected date guide, across both plots.
  ctx.strokeStyle='#839a9c';ctx.setLineDash([4,3]);ctx.beginPath();ctx.moveTo(x(state.date),pad.t);ctx.lineTo(x(state.date),h-pad.b);ctx.stroke();ctx.setLineDash([]);
  ctx.font=(mini?10:12)+'px system-ui';ctx.textAlign='center';ctx.fillStyle='#a7b6bb';
  const ticks=mini?[0,5,10]:[0,2,4,6,8,10];
  for(const i of ticks){ctx.fillText(shortDate(D.dates[i].date),x(i),h-pad.b+15)}
  for(const {values,col} of series){
    ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=mini?1.6:2.5;ctx.beginPath();let last=false;
    values.forEach((v,i)=>{if(v===null||v===undefined){last=false;return;}if(last)ctx.lineTo(x(i),y(v));else ctx.moveTo(x(i),y(v));last=true});ctx.stroke();
    values.forEach((v,i)=>{if(v===null||v===undefined)return;ctx.beginPath();ctx.arc(x(i),y(v),i===state.date?(mini?3:5):(mini?2:3),0,2*Math.PI);ctx.fill();if(i===state.date){ctx.strokeStyle='#1d272c';ctx.lineWidth=1.5;ctx.stroke();ctx.strokeStyle=col;}});
  }
}
function drawSeasonChart(){
  drawPlot($('seasonChart'),[{values:D.dates.map(d=>d.pairedANN),col:'#83cbb1'},{values:D.dates.map(d=>d.pairedMODIS),col:'#d9ad6f'}],2,false);
}
function drawCellChart(){
  if(state.cell===null)return;
  const ann=rowMaps.map(m=>m.get(state.cell)?.[1]??null),ref=rowMaps.map(m=>m.get(state.cell)?.[2]??null);
  const maxY=Math.max(2,Math.ceil(Math.max(0,...ann.filter(v=>v!=null),...ref.filter(v=>v!=null))));
  drawPlot($('cellChart'),[{values:ann,col:'#83cbb1'},{values:ref,col:'#d9ad6f'}],maxY,true);
}
// Direct graphical evidence from the packaged real observations.
const heldOutPoints=D.dates.flatMap(d=>d.rows.filter(r=>r[3]!=null&&r[1]!=null&&r[2]!=null).map(r=>[r[2],r[1]]));
function chartContext(canvas){
  const rect=canvas.getBoundingClientRect();if(rect.width<5||rect.height<5)return null;
  const w=rect.width,h=rect.height,dpr=Math.min(devicePixelRatio||1,2);
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);
  return {ctx,w,h};
}
function drawValidationFigures(){
  const p=chartContext($('parityChart'));
  if(p){
    const {ctx,w,h}=p,pad={l:42,r:14,t:13,b:49},max=7;
    // Keep x and y units on the same scale; the diagonal is the one-to-one line.
    const size=Math.max(1,Math.min(w-pad.l-pad.r,h-pad.t-pad.b));
    const l=pad.l+(w-pad.l-pad.r-size)/2,t=pad.t,b=t+size;
    const px=x=>l+x/max*size,py=y=>b-y/max*size;
    ctx.fillStyle='#1b252a';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#36454d';ctx.fillStyle='#a7b6bb';ctx.lineWidth=1;ctx.font='11px system-ui';ctx.textBaseline='middle';
    for(let i=0;i<=6;i+=2){
      ctx.beginPath();ctx.moveTo(l,py(i));ctx.lineTo(l+size,py(i));ctx.stroke();
      ctx.beginPath();ctx.moveTo(px(i),t);ctx.lineTo(px(i),b);ctx.stroke();
      ctx.textAlign='right';ctx.fillText(String(i),l-8,py(i));
      ctx.textAlign='center';ctx.fillText(String(i),px(i),b+15);
    }
    ctx.strokeStyle='#d9ad6f';ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(px(0),py(0));ctx.lineTo(px(max),py(max));ctx.stroke();ctx.setLineDash([]);
    ctx.save();ctx.beginPath();ctx.rect(l,t,size,size);ctx.clip();
    ctx.fillStyle='rgba(137,207,177,0.44)';
    heldOutPoints.forEach(([x,y])=>{ctx.beginPath();ctx.arc(px(x),py(y),1.9,0,Math.PI*2);ctx.fill()});
    ctx.restore();ctx.strokeStyle='#52646c';ctx.strokeRect(l,t,size,size);
    ctx.fillStyle='#c2d0d2';ctx.textAlign='center';ctx.font='11px system-ui';ctx.fillText('MODIS reference LAI',l+size/2,b+34);
    ctx.save();ctx.translate(l-32,t+size/2);ctx.rotate(-Math.PI/2);ctx.fillText('ANN predicted LAI',0,0);ctx.restore();
    // Label the identity reference without obscuring samples.
    ctx.fillStyle='#d9ad6f';ctx.textAlign='right';ctx.font='11px system-ui';ctx.fillText('1:1',l+size-5,t+12);
  }
  const q=chartContext($('partitionChart'));
  if(q){
    const {ctx,w,h}=q;
    const meanLat=(D.bbox[0][0]+D.bbox[1][0])/2*Math.PI/180;
    const west=D.bbox[0][1],east=D.bbox[1][1],south=D.bbox[0][0],north=D.bbox[1][0];
    const scale=Math.min((w-26)/((east-west)*Math.cos(meanLat)),(h-34)/(north-south));
    const pw=(east-west)*Math.cos(meanLat)*scale,ph=(north-south)*scale;
    const ox=(w-pw)/2,oy=(h-ph)/2-3;
    const P=coord=>[ox+(coord[1]-west)*Math.cos(meanLat)*scale,oy+(north-coord[0])*scale];
    ctx.fillStyle='#172126';ctx.fillRect(0,0,w,h);ctx.fillStyle='#25343a';ctx.fillRect(ox,oy,pw,ph);
    ctx.save();ctx.beginPath();ctx.rect(ox,oy,pw,ph);ctx.clip();
    for(const c of D.cells){
      const ps=c[0].map(P);ctx.beginPath();ps.forEach((v,i)=>i?ctx.lineTo(...v):ctx.moveTo(...v));ctx.closePath();
      ctx.fillStyle=PART[c[2]];ctx.fill();
    }
    ctx.restore();ctx.strokeStyle='#8ba3a2';ctx.lineWidth=.85;ctx.strokeRect(ox,oy,pw,ph);
    // Approximate scale in kilometres using local latitude scale (equirectangular view).
    const km5=5/111.195*scale, sx=ox+8,sy=oy+ph+9;
    ctx.strokeStyle='#a7b6bb';ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+km5,sy);ctx.stroke();
    ctx.fillStyle='#a7b6bb';ctx.font='10px system-ui';ctx.textAlign='center';ctx.fillText('5 km',sx+km5/2,sy+11);
    ctx.fillStyle='#d2ddda';ctx.font='11px system-ui';ctx.fillText('N',ox+pw-10,oy+11);
    ctx.beginPath();ctx.moveTo(ox+pw-10,oy+14);ctx.lineTo(ox+pw-14,oy+23);ctx.lineTo(ox+pw-6,oy+23);ctx.closePath();ctx.fill();
  }
  $('partitionKey').innerHTML=D.partitions.map((p,i)=>'<span><i style="background:'+PART[i]+'"></i>'+p+'</span>').join('');
}
function renderCoverage(){
  $('coverageChart').innerHTML='';
  D.dates.forEach((d,i)=>{
    const b=document.createElement('button');b.type='button';b.className='coverage-col'+(state.date===i?' active':'');
    b.title=dateLabel(d.date)+': '+whole(d.n)+' eligible cells, '+percent(d.coverage);b.setAttribute('aria-label',b.title+'; select date');b.innerHTML='<span class="col-value">'+percent(d.coverage)+'</span><span class="bar '+(d.coverage<25?'sparse':'')+'" style="height:'+Math.max(d.coverage*.78,1)+'%"></span><small>'+shortDate(d.date)+'</small>';
    b.onclick=()=>{stopPlay();setDate(i);document.getElementById('explore').scrollIntoView({behavior:'smooth'})};$('coverageChart').appendChild(b);
  });
}
function renderModel(){
  const t=D.metrics.filter(m=>m.scheme===state.scheme).sort((a,b)=>a.RMSE-b.RMSE);
  $('modelBars').innerHTML='<div class="table-scroll"><table class="data-table" aria-label="Model performance comparison"><thead><tr><th scope="col">Model</th><th scope="col">RMSE</th><th scope="col">MAE</th><th scope="col">R²</th><th scope="col">Bias</th></tr></thead><tbody>'+t.map(m=>'<tr class="'+(m.model==='Multiband ANN'?'best':'')+'"><td>'+m.model+'</td><td>'+fmt(m.RMSE,3)+'</td><td>'+fmt(m.MAE,3)+'</td><td>'+fmt(m.R2,3)+'</td><td>'+fmt(m.bias,3)+'</td></tr>').join('')+'</tbody></table></div><p class="chart-note">RMSE, MAE and bias in m²/m². R² is dimensionless.</p>';
  const ann=t.find(x=>x.model==='Multiband ANN'),linear=t.find(x=>x.model==='Multiband linear'),improvement=100*(linear.RMSE-ann.RMSE)/linear.RMSE;
  $('modelConclusion').textContent=state.scheme==='spatial'?'Multiband ANN had the lowest spatial test RMSE: '+fmt(improvement,1)+'% below multiband linear regression, with 1,774 held-out observations.':'Grouped-random ANN RMSE '+fmt(ann.RMSE,3)+' (2,749 test observations). Different test populations and fitting sample sizes prevent a controlled leakage comparison.';
  document.querySelectorAll('[data-scheme]').forEach(b=>{const a=b.dataset.scheme===state.scheme;b.classList.toggle('active',a);b.setAttribute('aria-pressed',String(a))});
}
function setDate(i){
  if(i<0||i>=D.dates.length)return;
  state.date=i;renderMaps();renderInspector();renderCoverage();drawSeasonChart();updateUrl();
}
function setLayer(mode){
  if(!Object.hasOwn(layerNames,mode))return;
  if(state.compare){state.compare=false;updateCompare()}
  state.layer=mode;renderMaps();renderLegend();renderInspector();updateUrl();
}
function updateUrl(){
  const url=new URL(location.href);url.searchParams.set('date',current().date);url.searchParams.set('layer',state.layer);if(state.compare)url.searchParams.set('compare','1');else url.searchParams.delete('compare');
  try{history.replaceState(null,'',url.href)}catch(e){}
}
function stopPlay(){if(state.timer)clearInterval(state.timer);state.timer=null;$('playText').textContent='Play';$('playIcon').textContent='▶';$('playBtn').setAttribute('aria-label','Play dates')}
function togglePlay(){if(state.timer){stopPlay();return}if(state.date===10)setDate(0);state.timer=setInterval(()=>{if(state.date===10){stopPlay();return;}setDate(state.date+1)},1300);$('playText').textContent='Pause';$('playIcon').textContent='Ⅱ';$('playBtn').setAttribute('aria-label','Pause date playback')}
function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)}
function downloadGeoJSON(){
  const mode=state.layer,rows=currentRows();
  const idsFor=mode==='partition'?D.cells.map((_,i)=>i):current().rows.map(r=>r[0]);
  const features=idsFor.map(i=>{
    const c=D.cells[i],r=rows.get(i),ring=c[0].map(p=>[p[1],p[0]]);ring.push(ring[0]);
    return {type:'Feature',geometry:{type:'Polygon',coordinates:[ring]},properties:{grid_col:c[3],grid_row:c[4],partition:D.partitions[c[2]],date:mode==='partition'?null:current().date,ANN_LAI:mode==='partition'?null:r?.[1]??null,MODIS_LAI:mode==='partition'?null:r?.[2]??null,spatial_test_residual:mode==='partition'?null:r?.[3]??null,clear_fraction:mode==='partition'?null:r?.[4]??null,cropland_fraction:mode==='partition'?null:r?.[5]??null,spectral_range_flag:mode==='partition'?null:r?.[6]??null,physical_range_flag:mode==='partition'?null:r?.[7]??null}};
  });
  download(new Blob([JSON.stringify({type:'FeatureCollection',name:'AgriLAI_Marchfeld_'+(mode==='partition'?'partitions':current().date),features})],{type:'application/geo+json'}),'AgriLAI_'+(mode==='partition'?'spatial_partitions':current().date)+'.geojson');
  toast('GeoJSON prepared with '+whole(features.length)+' georeferenced cells.');
}
function exportMap(){
  const comparison=state.compare,mode=state.layer,d=current();
  const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=1000;const ctx=canvas.getContext('2d');
  ctx.fillStyle='#f9fbf7';ctx.fillRect(0,0,1600,1000);ctx.fillStyle='#1b634b';ctx.font='bold 20px system-ui';ctx.fillText('AGRILAI AI / MARCHFELD, AUSTRIA',62,55);
  ctx.fillStyle='#143d30';ctx.font='bold 47px system-ui';ctx.fillText(comparison?'ANN and MODIS leaf area index':layerNames[mode],62,115);ctx.font='22px system-ui';ctx.fillStyle='#547064';ctx.fillText((mode==='partition'?'All observation dates · Spatial partition':dateLabel(d.date,true)+' · Actual satellite observations')+'  |  Geodata Science & AI for Earth Observation',62,155);
  const xr=p=>p[1]*Math.PI/180,yr=p=>Math.log(Math.tan(Math.PI/4+p[0]*Math.PI/360));
  const B=[D.bbox[0],D.bbox[1]],xmin=xr(B[0]),xmax=xr(B[1]),ymin=yr(B[0]),ymax=yr(B[1]);
  const panels=comparison?[{mode:'ann',left:65,width:725},{mode:'ref',left:810,width:725}]:[{mode,left:65,width:1470}];
  const top=190,availableH=600;
  for(const panel of panels){
    ctx.fillStyle='#315e49';ctx.font='bold 23px system-ui';ctx.fillText(layerNames[panel.mode],panel.left,top+22);
    const scale=Math.min((panel.width-25)/(xmax-xmin),(availableH-50)/(ymax-ymin)),mw=(xmax-xmin)*scale,mh=(ymax-ymin)*scale,ox=panel.left+(panel.width-mw)/2,oy=top+37+(availableH-50-mh)/2;
    const P=p=>[ox+(xr(p)-xmin)*scale,oy+(ymax-yr(p))*scale];
    ctx.fillStyle='#e9eee7';ctx.fillRect(ox,oy,mw,mh);
    ctx.save();ctx.beginPath();ctx.rect(ox,oy,mw,mh);ctx.clip();
    for(const [id,v] of entries(panel.mode)){
      const pp=D.cells[id][0].map(P);ctx.beginPath();pp.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.fillStyle=color(v,panel.mode);ctx.fill();
    }
    ctx.restore();ctx.strokeStyle='#6b8777';ctx.lineWidth=1.5;ctx.strokeRect(ox,oy,mw,mh);
    // Geographic north and a scale bar in the displayed Web Mercator ground units.
    ctx.fillStyle='#204c3a';ctx.font='bold 21px system-ui';ctx.fillText('N',ox+mw-38,oy+31);ctx.beginPath();ctx.moveTo(ox+mw-30,oy+40);ctx.lineTo(ox+mw-38,oy+57);ctx.lineTo(ox+mw-22,oy+57);ctx.closePath();ctx.fill();
    const lat=(B[0][0]+B[1][0])/2*Math.PI/180,bar=5000/(6378137*Math.cos(lat))*scale;ctx.strokeStyle='#204c3a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(ox+18,oy+mh-25);ctx.lineTo(ox+18+bar,oy+mh-25);ctx.stroke();ctx.font='18px system-ui';ctx.fillText('5 km',ox+18,oy+mh-35);
  }
  let y=820;
  if(mode==='ann'||mode==='ref'||mode==='res'){
    const stops=mode==='res'?RES:LAI,g=ctx.createLinearGradient(65,y,700,y);
    stops.forEach(([v,c])=>g.addColorStop((v-stops[0][0])/(stops.at(-1)[0]-stops[0][0]),c));ctx.fillStyle=g;ctx.fillRect(65,y,635,18);ctx.fillStyle='#3c6050';ctx.font='16px system-ui';const ticks=mode==='res'?[-2,-1,0,1,2]:[0,1,2,3,4,5,6.5];ticks.forEach(v=>ctx.fillText(String(v),65+(v-stops[0][0])/(stops.at(-1)[0]-stops[0][0])*635-6,y+42));
    ctx.font='19px system-ui';ctx.fillText(mode==='res'?'Residual: ANN − MODIS (m²/m²)':'Leaf area index (m²/m²)',65,y-10);
  }else{
    const names=mode==='partition'?D.partitions:['Inside training range','Outside training range'],cols=mode==='partition'?PART:FLAG;let x=65;ctx.font='18px system-ui';
    names.forEach((name,i)=>{ctx.fillStyle=cols[i];ctx.fillRect(x,y,20,20);ctx.fillStyle='#315d49';ctx.fillText(name,x+28,y+17);x+=ctx.measureText(name).width+67;});
  }
  ctx.fillStyle='#315d49';ctx.font='bold 22px system-ui';ctx.fillText(mode==='partition'?'2,559 distinct cells':whole(d.n)+' eligible cells · '+percent(d.coverage)+' coverage',825,835);ctx.font='18px system-ui';ctx.fillText(mode==='partition'?'All dates remain in the same split':'Held-out test: '+d.testN+' cells · RMSE '+fmt(d.rmse,3),825,866);
  ctx.strokeStyle='#d2e0d4';ctx.beginPath();ctx.moveTo(65,905);ctx.lineTo(1535,905);ctx.stroke();
  ctx.fillStyle='#577268';ctx.font='17px system-ui';ctx.fillText('Sentinel-2 L2A · MCD15A3H v6.1 · ESA WorldCover 2021 · Actual native MODIS ~463 m cells',65,938);
  ctx.fillText('Satellite product reference, not field-verified LAI. Blank cells = unavailable.  |  Ajibola Alade, CDE',65,966);
  canvas.toBlob(blob=>{if(blob){download(blob,'AgriLAI_Marchfeld_'+(mode==='partition'?'partitions':d.date)+'_'+(comparison?'comparison':mode)+'.png');toast('Map image exported at 1600 × 1000 pixels.')}else toast('Map export failed. Please try again.')},'image/png');
}
async function copyView(){
  updateUrl();let url=new URL(location.href);url.hash='explore';
  try{await navigator.clipboard.writeText(url.href);toast('Current map view link copied.')}catch(e){
    const el=document.createElement('textarea');el.value=url.href;document.body.append(el);el.select();let ok=document.execCommand('copy');el.remove();toast(ok?'Current map view link copied.':'Copy the current URL from your address bar.');
  }
}
$('dateSelect').innerHTML=D.dates.map((d,i)=>'<option value="'+i+'">'+dateLabel(d.date,true)+'</option>').join('');
$('dateSelect').onchange=e=>{stopPlay();setDate(Number(e.target.value))};
$('dateTableBody').addEventListener('click',e=>{const b=e.target.closest('[data-table-date]');if(!b)return;e.preventDefault();stopPlay();setDate(Number(b.dataset.tableDate));$('explore').scrollIntoView({behavior:'smooth'})});
$('dateTicks').innerHTML=D.dates.map((d,i)=>'<button type="button" class="'+(d.coverage<25?'sparse':'')+'" data-date="'+i+'" title="'+dateLabel(d.date,true)+' — '+percent(d.coverage)+' coverage">'+shortDate(d.date)+'</button>').join('');
$('dateTicks').addEventListener('click',e=>{const b=e.target.closest('[data-date]');if(b){stopPlay();setDate(Number(b.dataset.date))}});
$('dateRange').addEventListener('input',e=>{stopPlay();setDate(Number(e.target.value))});
$('prevBtn').onclick=()=>{stopPlay();setDate(state.date-1)};$('nextBtn').onclick=()=>{stopPlay();setDate(state.date+1)};$('playBtn').onclick=togglePlay;
document.querySelectorAll('[data-layer]').forEach(b=>b.onclick=()=>setLayer(b.dataset.layer));
$('compareBtn').onclick=()=>{state.compare=!state.compare;if(state.compare)state.layer='ann';updateCompare();renderLegend();renderInspector();updateUrl()};
$('basemap').onchange=e=>{state.base=e.target.value;maps.forEach(m=>setBase(m,state.base))};
$('opacity').oninput=e=>{state.opacity=Number(e.target.value)/100;$('opacityValue').textContent=e.target.value+'%';maps.forEach(m=>m.dataGroup.eachLayer(p=>p.setStyle({fillOpacity:state.opacity})))};
$('fitBtn').onclick=resetExtent;
$('clearCell').onclick=()=>{state.cell=null;maps.forEach(m=>{m.map.closePopup();renderSelection(m)});renderCell()};
$('shareBtn').onclick=copyView;$('exportBtn').onclick=exportMap;$('geojsonBtn').onclick=downloadGeoJSON;
document.querySelectorAll('[data-scheme]').forEach(b=>b.onclick=()=>{state.scheme=b.dataset.scheme;renderModel()});
$('showSplit').onclick=()=>{setLayer('partition');$('explore').scrollIntoView({behavior:'smooth'})};
window.addEventListener('resize',()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>{maps.filter((_,i)=>i===0||state.compare).forEach(m=>m.map.invalidateSize({pan:false}));drawSeasonChart();drawCellChart();drawValidationFigures()})});
if('IntersectionObserver' in window){const links=[...document.querySelectorAll('.nav-link')],sections=links.map(a=>document.querySelector(a.getAttribute('href')));const o=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)links.forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#'+e.target.id))}),{rootMargin:'-15% 0px -65% 0px'});sections.forEach(s=>o.observe(s))}
$('basemap').value=state.base;renderLegend();renderInspector();renderCoverage();renderModel();renderMaps();drawSeasonChart();drawValidationFigures();if(state.compare)updateCompare();updateUrl();
})();
