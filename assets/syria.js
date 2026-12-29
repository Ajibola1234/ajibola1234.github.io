document.addEventListener('DOMContentLoaded',()=>{
  const storyFrame=document.getElementById('syria-story-frame');
  const currentLink=document.getElementById('syria-open-view');
  const storyBase='https://syria-hackathon-water-availability.vercel.app/';
  const views={story:{path:'',title:"Syria's water from space, original group StoryMap"},overview:{path:'#overview',title:'Interactive overview of DAHITI observation targets in Syria'},temporal:{path:'#c-system',title:'Interactive 3D temporal web map of the Euphrates River'}};
  const storyButtons=[...document.querySelectorAll('[data-syria-view]')];
  if(storyFrame&&currentLink){
    const viewport=storyFrame.closest('.syria-story-frame');
    const canvas=storyFrame.closest('.syria-story-canvas');
    if(viewport&&canvas){
      const fitStory=()=>{
        // Preserve the original site’s full, non-overlapping chapter navigation.
        // On small displays, retain readable controls with horizontal scrolling.
        const visibleWidth=viewport.clientWidth,visibleHeight=viewport.clientHeight;
        if(!visibleWidth||!visibleHeight)return;
        const displayWidth=Math.max(visibleWidth,880);
        const desktopWidth=Math.max(displayWidth,1500);
        const scale=displayWidth/desktopWidth;
        canvas.style.width=displayWidth+'px';
        canvas.style.height=visibleHeight+'px';
        storyFrame.style.width=desktopWidth+'px';
        storyFrame.style.height=(visibleHeight/scale)+'px';
        storyFrame.style.transform='scale('+scale+')';
        if(displayWidth>visibleWidth){
          viewport.setAttribute('tabindex','0');
          viewport.setAttribute('aria-label','Scrollable StoryMap viewport');
        }else{
          viewport.removeAttribute('tabindex');
          viewport.removeAttribute('aria-label');
        }
      };
      fitStory();
      window.addEventListener('resize',fitStory);
      if('ResizeObserver' in window)new ResizeObserver(fitStory).observe(viewport);
    }
    storyButtons.forEach(button=>button.addEventListener('click',()=>{
      const view=views[button.dataset.syriaView];
      if(!view||button.getAttribute('aria-pressed')==='true')return;
      storyButtons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      storyFrame.src=storyBase+view.path;
      storyFrame.title=view.title;
      currentLink.href=storyBase+view.path;
    }));
  }
  const years={2011:[144,611,18.5,7.1],2021:[120,541,44.8,6.2],2025:[115,512,17.9,5.4],2026:[125.7,621.9,50.5,6.8]};
  const yearButtons=[...document.querySelectorAll('[data-syria-year]')];
  const chartRows=[...document.querySelectorAll('[data-plot-site]')];
  yearButtons.forEach(button=>button.addEventListener('click',()=>{
    const values=years[button.dataset.syriaYear];
    if(!values)return;
    yearButtons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    chartRows.forEach(row=>{
      const i=Number(row.dataset.plotSite),ratio=values[i]/years[2011][i],percent=Math.round((ratio-1)*100);
      row.querySelector('.syria-chart-value').textContent=values[i]+' km² ('+(percent>0?'+':'')+percent+'%)';
      const fill=row.querySelector('.syria-chart-fill');
      fill.style.width=(ratio/3*100)+'%';
      fill.classList.toggle('syria-positive',ratio>=1);
    });
  }));
});
