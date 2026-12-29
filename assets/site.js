(() => {
 // Keep previously shared homepage project anchors working.
 if(location.hash==='#projects' && !document.querySelector('#projects')){location.replace('projects.html'+location.search);return;}
 const toggle=document.querySelector('.menu-toggle'),nav=document.querySelector('.nav');
 function closeMenu(){if(!nav||!toggle)return;nav.classList.remove('open');toggle.setAttribute('aria-expanded','false');toggle.textContent='Menu';}
 if(toggle && nav){toggle.addEventListener('click',()=>{const on=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(on));toggle.textContent=on?'Close':'Menu';}); nav.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu()});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){closeMenu();toggle.focus()}})}
 const buttons=[...document.querySelectorAll('[data-filter]')],cards=[...document.querySelectorAll('[data-category]')],search=document.querySelector('#project-search'),count=document.querySelector('#project-count'),heading=document.querySelector('#collection-heading'),note=document.querySelector('#course-note'),noResults=document.querySelector('#no-results');
 const headings={'All':'Projects & Academic Work','Volunteering':'Volunteering','Research':'Research Projects','Industry':'Industry Projects','CDE Coursework':'CDE Coursework','Map Gallery':'Map Gallery'};
 let category='All';const requested=new URLSearchParams(location.search).get('category');if(Object.keys(headings).includes(requested))category=requested;
 function refresh(){if(!count)return;let n=0;const q=(search?.value||'').trim().toLowerCase();cards.forEach(card=>{const match=(category==='All'?card.dataset.category!=='Map Gallery':card.dataset.category===category)&&card.textContent.toLowerCase().includes(q);card.hidden=!match;if(match)n++});buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===category)));count.textContent=n+' '+(category==='Map Gallery'?(n===1?'map':'maps'):(n===1?'project':'projects'));if(heading)heading.textContent=headings[category];if(note)note.hidden=category!=='CDE Coursework';if(noResults)noResults.hidden=n!==0;}
 buttons.forEach(b=>b.addEventListener('click',()=>{category=b.dataset.filter;refresh()}));search?.addEventListener('input',refresh);refresh();
 const blogForm=document.querySelector('#blog-search-form'), blogInput=document.querySelector('#blog-search'), blogRows=[...document.querySelectorAll('[data-blog]')], blogCount=document.querySelector('#blog-count'), noBlogs=document.querySelector('#no-blogs');
 function filterBlogs(){const query=(blogInput?.value||'').trim().toLowerCase();let n=0;blogRows.forEach(row=>{const match=row.textContent.toLowerCase().includes(query);row.hidden=!match;if(match)n++});if(blogCount)blogCount.textContent=n+' '+(n===1?'post':'posts');if(noBlogs)noBlogs.hidden=n!==0}
 blogForm?.addEventListener('submit',e=>{e.preventDefault();filterBlogs()});blogInput?.addEventListener('input',filterBlogs);

 const lightbox=document.querySelector('#lightbox');if(lightbox){const image=lightbox.querySelector('img'),caption=lightbox.querySelector('p'),close=lightbox.querySelector('.lightbox-close');let opener;document.querySelectorAll('[data-image]').forEach(button=>button.addEventListener('click',()=>{opener=button;image.src=button.dataset.image;image.alt=button.dataset.caption||'Enlarged map';caption.textContent=button.dataset.caption||'';lightbox.showModal();close.focus()}));close.addEventListener('click',()=>lightbox.close());lightbox.addEventListener('click',e=>{if(e.target===lightbox)lightbox.close()});lightbox.addEventListener('close',()=>{opener?.focus();image.removeAttribute('src')})}
})();
;(()=>{
 const root=document.documentElement, toggle=document.querySelector('.theme-toggle');
 function apply(mode, remember=false){
  root.dataset.theme=mode;root.style.colorScheme=mode;
  if(remember){try{localStorage.setItem('aa-portfolio-theme',mode)}catch{}}
  if(toggle){const dark=mode==='dark';toggle.setAttribute('aria-pressed',String(dark));toggle.setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode');toggle.querySelector('.theme-symbol').textContent=dark?'☀':'☾';toggle.querySelector('.theme-label').textContent=dark?'Light mode':'Dark mode'}
  const meta=document.querySelector('meta[name=theme-color]');if(meta)meta.content=mode==='dark'?'#111c22':'#f5f8f6';
 }
 apply(root.dataset.theme||'light');
 toggle?.addEventListener('click',()=>apply(root.dataset.theme==='dark'?'light':'dark',true));
 document.querySelectorAll('[data-embed]').forEach(button=>button.addEventListener('click',()=>{
  const frame=document.createElement('iframe');const url=new URL(button.dataset.embed);url.searchParams.set('embed','true');frame.src=url.href;frame.title='Live geospatial application';frame.loading='lazy';frame.referrerPolicy='strict-origin-when-cross-origin';frame.allow='fullscreen';frame.className='live-frame';button.closest('.app-preview').after(frame);button.disabled=true;button.textContent='Interactive Application Opened';
 }));
})();
;(()=>{
  document.querySelectorAll('.contact-form').forEach(form=>{
    form.addEventListener('submit',event=>{
      event.preventDefault();
      if(!form.reportValidity())return;
      const fields=new FormData(form);
      const name=String(fields.get('name')).trim(),email=String(fields.get('email')).trim(),subject=String(fields.get('subject')).trim(),message=String(fields.get('message')).trim();
      const feedback=form.querySelector('.contact-feedback'),note=form.querySelector('.contact-note'),fallback=form.querySelector('.contact-gmail');
      if(!name||!email||!subject||!message){feedback.hidden=false;note.textContent='Please fill in every field.';fallback.hidden=true;return;}
      const body=message+'\n\nKind regards,\n'+name+'\n'+email;
      const recipient='aladeajibola2018@gmail.com';
      const draft='mailto:'+recipient+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
      const gmail=new URL('https://mail.google.com/mail/');
      gmail.searchParams.set('view','cm');gmail.searchParams.set('fs','1');gmail.searchParams.set('to',recipient);gmail.searchParams.set('su',subject);gmail.searchParams.set('body',body);
      fallback.href=gmail.href;fallback.hidden=false;
      feedback.hidden=false;note.textContent='If your email app does not open, use Gmail instead.';
      location.href=draft;
    });
  });
})();

;(()=>{document.querySelectorAll('[data-endpoint-demo]').forEach(demo=>{const choices=[...demo.querySelectorAll('[data-demo-year]')],image=demo.querySelector('[data-demo-image]'),caption=demo.querySelector('[data-demo-caption]'),play=demo.querySelector('[data-demo-play]');let active=2016,timer=null;const labels={2016:'2016 · Baseline summer composite',2026:'2026 · Surface change and new vegetation'};function display(year){active=year;image.src='../assets/cairo-gee-'+year+'.webp';image.alt=labels[year]+' and original Earth Engine widgets';caption.textContent=labels[year];choices.forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.demoYear)===year)))}function stop(){if(timer!==null){clearInterval(timer);timer=null;}play.setAttribute('aria-pressed','false');play.textContent='Play Comparison';}choices.forEach(b=>b.addEventListener('click',()=>{stop();display(Number(b.dataset.demoYear))}));play.addEventListener('click',()=>{if(timer!==null){stop();return;}display(active===2016?2026:2016);play.setAttribute('aria-pressed','true');play.textContent='Pause Comparison';timer=setInterval(()=>display(active===2016?2026:2016),3500);});document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});});})();

/* Load the complete recording so seeking does not depend on host byte-range support. */
;(()=>{document.querySelectorAll('[data-seekable-video]').forEach(panel=>{
 const video=panel.querySelector('video'),source=video.querySelector('source'),range=panel.querySelector('[data-video-range]'),clock=panel.querySelector('[data-video-clock]'),status=panel.querySelector('[data-video-status]');
 const original=new URL(source.getAttribute('src'),location.href).href;let pending=null,objectUrl=null,complete=false,loading=false,failed=false;
 const format=t=>{const n=Math.max(0,Math.floor(t||0));return `${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`};
 const duration=()=>Number.isFinite(video.duration)&&video.duration>0?video.duration:Number(range.max);
 function render(t){range.max=String(duration());range.value=String(t);clock.value=`${format(t)} / ${format(duration())}`;range.setAttribute('aria-valuetext',`${format(t)} of ${format(duration())}`)}
 function canSeek(t){if(complete||location.protocol==='file:')return true;for(let i=0;i<video.seekable.length;i++)if(t>=video.seekable.start(i)-.05&&t<=video.seekable.end(i)+.05)return true;return false}
 function applySeek(t){t=Math.max(0,Math.min(t,duration()-.03));if(video.readyState>0&&canSeek(t)){try{video.currentTime=t;pending=null;render(t);return true}catch{}}return false}
 function requestSeek(){const target=Number(range.value);pending=target;render(target);if(!applySeek(target)){status.textContent=failed?'The video is still buffering; the selected position will open as soon as it is available.':'Preparing the full recording for this position…';loadComplete()}}
 range.addEventListener('input',()=>{pending=Number(range.value);render(pending)});range.addEventListener('change',requestSeek);
 video.addEventListener('loadedmetadata',()=>{range.max=String(duration());if(pending!==null){applySeek(pending)}else render(video.currentTime)});
 video.addEventListener('timeupdate',()=>{if(pending===null)render(video.currentTime);else if((failed||complete)&&canSeek(pending))applySeek(pending)});
 video.addEventListener('progress',()=>{if(pending!==null&&!complete)applySeek(pending)});
 video.addEventListener('seeked',()=>{if(pending===null)render(video.currentTime)});
 function resetToStream(){if(!objectUrl)return;const target=pending??video.currentTime,playing=!video.paused;URL.revokeObjectURL(objectUrl);objectUrl=null;complete=false;failed=true;pending=target;video.src=original;video.addEventListener('loadedmetadata',()=>{if(playing)video.play().catch(()=>{});applySeek(target)},{once:true});video.load();status.textContent='The recording will seek as it buffers.'}
 video.addEventListener('error',()=>{if(complete)resetToStream()});
 async function loadComplete(){if(loading||complete||failed||location.protocol==='file:')return;loading=true;status.textContent='Preparing the full recording for seeking…';try{
  const response=await fetch(original,{credentials:'same-origin',cache:'force-cache'});if(!response.ok)throw Error('Video download failed');const data=await response.blob();if(data.size<1000||data.type.includes('text/html'))throw Error('Video download invalid');
  const target=pending??video.currentTime,playing=!video.paused&&!video.ended,rate=video.playbackRate;objectUrl=URL.createObjectURL(new Blob([data],{type:'video/mp4'}));complete=true;video.addEventListener('loadedmetadata',()=>{pending=target;applySeek(target);video.playbackRate=rate;status.textContent='';if(playing)video.play().catch(()=>{})},{once:true});video.src=objectUrl;video.load();
 }catch{failed=true;status.textContent='The recording will seek as it buffers.'}finally{loading=false}}
 if(location.protocol!=='file:')loadComplete();else{status.textContent='';video.preload='metadata'}
 window.addEventListener('pagehide',event=>{if(!event.persisted&&objectUrl)URL.revokeObjectURL(objectUrl)});
});})();
