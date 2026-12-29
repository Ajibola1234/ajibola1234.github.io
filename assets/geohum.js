document.addEventListener('DOMContentLoaded',()=>{
  const preview=document.getElementById('gh-card-map-frame');
  if(preview){
    const previewButtons=[...document.querySelectorAll('[data-card-map-mode]')];
    previewButtons.forEach(button=>button.addEventListener('click',()=>{
      const mode=button.dataset.cardMapMode;
      if(!['normal','flood'].includes(mode)||button.getAttribute('aria-pressed')==='true')return;
      previewButtons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      preview.src='assets/san-dona-'+mode+'-map.html?preview=1';
      preview.title='Interactive map preview: '+(mode==='normal'?'Normal walking accessibility':'100-year flood and disrupted walking accessibility')+' in San Donà di Piave';
    }));
  }
  const frame=document.getElementById('gh-access-map');
  if(!frame)return;
  const open=document.getElementById('gh-map-open'),status=document.getElementById('gh-map-status');
  const buttons=[...document.querySelectorAll('[data-map-mode]')];
  const options={
    normal:{file:'san-dona-normal-map.html',title:'Normal conditions walking accessibility isochrones and mapped health facilities',status:'Normal Conditions: 80.9% of buildings within 60 minutes'},
    flood:{file:'san-dona-flood-map.html',title:'100-year flood hazard and disrupted walking accessibility isochrones',status:'100-Year Flood: 30.0% of buildings within 60 minutes'}
  };
  buttons.forEach(button=>button.addEventListener('click',()=>{
    const option=options[button.dataset.mapMode];
    if(!option||button.getAttribute('aria-pressed')==='true')return;
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    frame.src='../assets/'+option.file;
    frame.title=option.title;
    open.href='../assets/'+option.file;
    status.textContent=option.status;
  }));
});
