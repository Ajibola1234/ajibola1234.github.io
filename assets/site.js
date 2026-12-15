(() => {
 // Keep previously shared homepage project anchors working.
 if(location.hash==='#projects' && !document.querySelector('#projects')){location.replace('projects.html'+location.search);return;}
 const toggle=document.querySelector('.menu-toggle'),nav=document.querySelector('.nav');
 function closeMenu(){if(!nav||!toggle)return;nav.classList.remove('open');toggle.setAttribute('aria-expanded','false');toggle.textContent='Menu';}
 if(toggle && nav){toggle.addEventListener('click',()=>{const on=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(on));toggle.textContent=on?'Close':'Menu';}); nav.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu()});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){closeMenu();toggle.focus()}})}
 const buttons=[...document.querySelectorAll('[data-filter]')],cards=[...document.querySelectorAll('[data-category]')],search=document.querySelector('#project-search'),count=document.querySelector('#project-count'),heading=document.querySelector('#collection-heading'),note=document.querySelector('#course-note'),noResults=document.querySelector('#no-results');
 const headings={'All':'All Projects','Volunteering':'Volunteering','Research':'Research Projects','Industry':'Industry Projects','CDE Coursework':'CDE Coursework','Map Gallery':'Map Gallery'};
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
