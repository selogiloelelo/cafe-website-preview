(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];

/* ---------- settings you can edit ---------- */
// Where new reviews get sent so you receive them (e.g. a Formspree or Google Apps Script URL).
// Leave empty and reviews will only be shown on the device that wrote them.
const REVIEW_ENDPOINT='';
// Reviews you have approved and want everyone to see. Add them like this:
// {name:'Thandi M.',rating:5,text:'Lovely coffee and a beautiful space.',date:'2026-11-02'}
const APPROVED=[];

/* page behind a dialog is made inert so keyboard and screen reader users stay inside it */
const bg=$$('header,main,footer');
const setBg=on=>bg.forEach(el=>{el.inert=on});

/* preloader */
const root=document.documentElement,ld=$('#loader'),ldBar=$('#ldBar');
let ready=!ld;const waiting=[];
const whenReady=f=>ready?f():waiting.push(f);
if(ld){
  setBg(true);
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const t0=performance.now(),MIN=calm?300:1700,total=3;
  let steps=0,fin=false;
  const finish=()=>{
    if(fin)return;fin=true;
    setTimeout(()=>{
      ld.classList.add('out');root.classList.remove('loading');setBg(false);
      setTimeout(()=>{ready=true;waiting.splice(0).forEach(f=>f())},calm?0:350);
      setTimeout(()=>ld.remove(),1400);
    },Math.max(0,MIN-(performance.now()-t0)));
  };
  const step=()=>{steps++;ldBar.style.transform='scaleX('+Math.min(steps/total,1)+')';if(steps>=total)finish()};
  const once=(el,evs,f)=>{let d=false;const g=()=>{if(!d){d=true;f()}};evs.forEach(e=>el.addEventListener(e,g,{once:true}))};
  (document.fonts?document.fonts.ready:Promise.resolve()).then(step);
  const hi=$('.hero img');
  if(!hi||hi.complete)step();else once(hi,['load','error'],step);
  if(document.readyState==='complete')step();else addEventListener('load',step,{once:true});
  setTimeout(finish,7000);   // never get stuck
}

/* nav */
const burger=$('.burger'),nav=$('#nav');
const setNav=o=>{nav.classList.toggle('open',o);burger.setAttribute('aria-expanded',o);burger.setAttribute('aria-label',o?'Close navigation':'Open navigation')};
burger.onclick=()=>setNav(!nav.classList.contains('open'));
$$('nav a').forEach(a=>a.onclick=()=>setNav(false));

/* reveal */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){whenReady(()=>{e.target.classList.add('in');io.unobserve(e.target)})}}),{threshold:.15});
$$('.rv').forEach(el=>io.observe(el));

/* scroll reveals: stagger + split headings */
$$('[data-stagger]').forEach(c=>[...c.children].filter(el=>el.classList.contains('rv')).forEach((el,i)=>el.style.setProperty('--i',i)));
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const split=el=>{let n=0;
    const walk=node=>[...node.childNodes].forEach(c=>{
      if(c.nodeType===3){
        const f=document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(t=>{
          if(!t)return;
          if(/^\s+$/.test(t)){f.appendChild(document.createTextNode(' '));return}
          const w=document.createElement('span'),i=document.createElement('span');
          w.className='w';i.textContent=t;i.style.setProperty('--wi',n++);w.appendChild(i);f.appendChild(w);
        });
        c.replaceWith(f);
      }else if(c.nodeType===1&&c.tagName!=='BR')walk(c);
    });
    walk(el);return n};
  $$('main h2, .hero h1').forEach(h=>{
    const n=split(h);h.classList.remove('rv');h.classList.add('split');io.observe(h);
    new MutationObserver((_,o)=>{if(h.classList.contains('in')){o.disconnect();setTimeout(()=>h.classList.add('done'),1200+n*70)}}).observe(h,{attributes:true,attributeFilter:['class']});
  });
}

/* gallery */
const P=[['friends','Dining room set for guests'],['meal','Plated seasonal main'],['coffee','Coffee in a ceramic cup'],['salad','Fresh seasonal salad'],['glazed-dessert','Glazed dessert'],['interior','cafe interior'],['meal','Chef plated dish'],['sharing meals','Friends sharing a meal']];
const row=$('#row'),lb=$('#lb'),lbi=$('img',lb);let ret;
P.forEach(([f,a],i)=>{const b=document.createElement('button');b.type='button';b.className='g-item';b.style.setProperty('--i',i%4);b.setAttribute('aria-label','View photo: '+a);b.setAttribute('aria-haspopup','dialog');
b.innerHTML=`<span class="arch"><img src="images/${f}.jpg" alt="" loading="lazy" draggable="false"><span class="g-cap" aria-hidden="true">${a}</span></span>`;
b.onclick=()=>{ret=b;lbi.src=`images/${f}.jpg`;lbi.alt=a;setBg(true);document.body.classList.add('lock');lb.hidden=false;$('.x',lb).focus()};row.appendChild(b)});
const closeLb=()=>{lb.hidden=true;setBg(false);document.body.classList.remove('lock');ret&&ret.focus()};
lb.onclick=e=>{if(e.target===lb||e.target.closest('.x'))closeLb()};

/* gallery: rise into view */
const gio=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');gio.unobserve(e.target)}}),{threshold:.2});
$$('.g-item',row).forEach(el=>gio.observe(el));

/* gallery: arrows, progress, drag, auto-scroll */
const prev=$('#gPrev'),next=$('#gNext'),play=$('#gPlay'),bar=$('#gBar');
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
let auto=!still,dir=1,pos=0,lastSet=0,idleUntil=0,hover=false,vis=false,tp=0,down=false,sx=0,sl=0,moved=0;
const idle=()=>{idleUntil=performance.now()+3000};

const sync=()=>{
  const max=row.scrollWidth-row.clientWidth;
  bar.style.width=(row.clientWidth/row.scrollWidth*100)+'%';
  bar.style.left=(row.scrollLeft/row.scrollWidth*100)+'%';
  prev.disabled=row.scrollLeft<4;next.disabled=row.scrollLeft>max-4;
};
row.addEventListener('scroll',sync,{passive:true});
addEventListener('resize',sync);addEventListener('load',sync);sync();

const go=d=>{idle();row.scrollBy({left:d*row.clientWidth*.7,behavior:still?'auto':'smooth'})};
prev.onclick=()=>go(-1);next.onclick=()=>go(1);

row.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button)return;down=true;moved=0;sx=e.clientX;sl=row.scrollLeft;idle()});
addEventListener('pointermove',e=>{if(!down)return;const dx=e.clientX-sx;moved=Math.max(moved,Math.abs(dx));if(moved>5)row.classList.add('drag');row.scrollLeft=sl-dx});
addEventListener('pointerup',()=>{if(!down)return;down=false;row.classList.remove('drag')});
row.addEventListener('click',e=>{if(moved>5){e.stopPropagation();e.preventDefault();moved=0}},true);

const setPlay=on=>{auto=on;$('span',play).textContent=on?'❚❚':'▶';play.setAttribute('aria-label',on?'Pause auto-scroll':'Play auto-scroll')};
setPlay(auto);if(still)play.hidden=true;
play.onclick=()=>setPlay(!auto);
row.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hover=true});
row.addEventListener('pointerleave',()=>{hover=false});
row.addEventListener('focusin',()=>{hover=true});row.addEventListener('focusout',()=>{hover=false});
['wheel','touchstart','keydown'].forEach(t=>row.addEventListener(t,idle,{passive:true}));
new IntersectionObserver(e=>{vis=e[0].isIntersecting}).observe(row);

(function tick(now){
  const dt=Math.min(now-(tp||now),50);tp=now;
  const max=row.scrollWidth-row.clientWidth;
  if(auto&&vis&&!hover&&!down&&lb.hidden&&!document.body.classList.contains('lock')&&now>idleUntil){
    if(Math.abs(row.scrollLeft-lastSet)>1.5)pos=row.scrollLeft;
    pos+=dir*.035*dt;
    if(pos>=max){pos=max;dir=-1}else if(pos<=0){pos=0;dir=1}
    row.scrollLeft=pos;lastSet=row.scrollLeft;
  }else{pos=lastSet=row.scrollLeft}
  requestAnimationFrame(tick);
})(performance.now());

/* menu */
const M={
breakfast:['Breakfast',[['Light breakfast',[['Toasted Cheese & Tomato','',35],['Toasted Cheese, Pastrami & Chimichurri','',50],['Sunrise Egg Wrap / Unwrapped','Eggs, cherry tomatoes, spinach & harissa. Add avocado +R30',45],['Spicy Eggs & Paratha','Scrambled eggs, spicy potato, fresh paratha',95],['Loaded Croissant','Scrambled eggs, pastrami & harissa',65],['Fromage Croissant','Mozzarella, Emmenthal, rocket & tomato',55],['PAWPAW Face','Pawpaw, yogurt, almonds, coconut & honey',110]]],['Extras',[['Add extras to any meal','Ask your waiter: chips, cheese, sausage, chicken, beef, ice cream, chocolate or avocado','SQ']]]]],
meals:['Light meals',[['Sandos & wraps',[['Gardens Kickback Sando','Brisket, pastrami, Emmenthal, rocket',85],['Chicken Parmesan Sando','Grilled chicken, Parmesan, Caesar dressing',70],['Classic Chicken Mayo','Shredded chicken in creamy mayo',70],['Mediterranean Beef Wrap','Brisket, tzatziki, salsa, roasted peppers',85],['Sriracha Peppadew Chicken Wrap','Slaw, sriracha mayo & Peppadew dip',70],['The Fabulous Falafel Wrap','Falafel, tomatoes, corn, red onion, tzatziki',60]]],['Return of the Heros · New',[['El Toro','Steak fillet, Emmenthal, chimichurri (with chips)',150],['El-Pollo','Peri peri chicken, red onions, gherkins (with chips)',150]]],['Snacks',[['Gardens Nachos · Chicken','Salsa & guacamole',70],['Gardens Nachos · Beef','Salsa & guacamole',85],['Gardens Nachos · Plain','Salsa & guacamole',60],['Chicken Strips & Chips','',60],['Samoosas','6 golden samoosas',50]]]]],
sweet:['Waffles & sweets',[['Waffles',[['Pistachio & Chocolate','',110],['Cookies & Cream','Cookies, cream & ice cream',80],['Birthday Bash','Vanilla ice cream, sprinkles, sweets',100],['Biscoff','Ice cream, caramel, Lotus Biscoff',110]]],['Confection',[['Giant Muffins','',35],['Croissant','Pure butter, flaky goodness',30],['Chocolate Croissant','',35],['Pecan Tart','',60],['Brownies','Add ice cream R18',50],['Koesisters','',10],['The Scud Croissant','Ice cream, chocolate, roasted pistachios',125],['Cheese Cake','Lotus Biscoff or Honeycomb',85]]]]],
hot:['Hot drinks',[['Coffee · Standard / Large',[['Espresso','','R20 / R27'],['Americano','','R25 / R30'],['Latte','','R38 / R45'],['Cappuccino','','R38 / R45'],['Flat White','','R37'],['Gardens Ezi','Velvety smooth + triple espresso','R43'],['Macchiato','','R27 / R32'],['Café Mocha','','R42 / R50'],['Cortado','','R32'],['Brevé','','R45']]],['Matcha & chai',[['Japanese Matcha Latte','',50],['Dirty Chai Latte','',50],['Chai Latte','',42]]],['Make it plant-based',[['Almond or oat milk','Standard / Large','+R6 / +R11']]]]],
cold:['Cold drinks',[['Coffee & matcha',[['Freezos','Coffee / Chai',42],['Ice Latte','Add syrup',42],['Japanese Iced Matcha','',50],['Strawberry Iced Matcha','',63]]],['Mocktails & coolers',[['Mocktail','Piña Colada · Blue Orchard · Apple Fizz · Lemonade · Garden Iced Tea',55],['Kiwi Melonade','',55],['Cherry Melonade','',55],['Daiquiri','Strawberry | Passion Fruit | Lime',50],['Red Berry Bull','',65],['Cola Tonic / Passion Fruit & Lemonade','',42]]],['Smoothies & juice',[['Smoothies','Strawberry Burst · Halli Berry · Green Mamba · PB & Banana · Tropic Glo · Ginger Ninja',45],['Blueberry Protein / Klap Gym','',50],['Fresh Fruit Juice','Orange | Pineapple',65]]]]],
shakes:['Shakes & more',[['Milkshakes',[['Milkshakes','Chocolate · Strawberry · Bubble-gum · Salted Caramel · Coffee · Banana · Lime',55],['Gelato Milkshakes','Pistachio · Blueberry Cheesecake · Belgian Chocolate · Tiramisu & more',99]]],['Also',[['Hot Chocolate','',45],['Dilmah Tea','',27],['aQuelle','Still or sparkling water',19],['BOS Iced Tea','',30],['Soft Drink Cans','',25],['Redbull','',30]]]]]};
const modal=$('#modal'),tabs=$('#tabs'),list=$('#list');let last;
Object.entries(M).forEach(([k,v])=>{const t=document.createElement('button');t.type='button';t.className='tab';t.id='tab-'+k;t.dataset.k=k;t.setAttribute('role','tab');t.setAttribute('aria-controls','list');t.textContent=v[0];t.onclick=()=>show(k);tabs.appendChild(t)});
function show(k){$$('.tab').forEach(t=>{const on=t.dataset.k===k;t.classList.toggle('on',on);t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1});
list.setAttribute('aria-labelledby','tab-'+k);
list.innerHTML=M[k][1].map(([g,its])=>`<h4>${g}</h4>`+its.map(([n,d,p])=>`<div class="it"><div><b>${n}</b>${d?`<small>${d}</small>`:''}</div><span class="d" aria-hidden="true"></span><span class="p">${typeof p==='number'?'R'+p:p}</span></div>`).join('')).join('');list.scrollTop=0}
tabs.addEventListener('keydown',e=>{
  const ts=$$('.tab'),i=ts.indexOf(document.activeElement);if(i<0)return;
  const map={ArrowRight:i+1,ArrowDown:i+1,ArrowLeft:i-1,ArrowUp:i-1,Home:0,End:ts.length-1};
  if(!(e.key in map))return;e.preventDefault();
  const n=ts[(map[e.key]+ts.length)%ts.length];n.focus();n.scrollIntoView({inline:'nearest',block:'nearest'});show(n.dataset.k);
});
const openM=k=>{last=document.activeElement;show(k);setBg(true);modal.hidden=false;document.body.classList.add('lock');$('.tab.on').scrollIntoView({inline:'center',block:'nearest'});$('.x',modal).focus()};
const closeM=()=>{modal.hidden=true;setBg(false);document.body.classList.remove('lock');last&&last.focus()};
$$('[data-menu]').forEach(b=>b.onclick=()=>openM(b.dataset.menu));
modal.onclick=e=>{if(e.target===modal||e.target.closest('.x'))closeM()};
addEventListener('keydown',e=>{if(e.key!=='Escape')return;
  if(!modal.hidden)closeM();else if(!lb.hidden)closeLb();else if(nav.classList.contains('open')){setNav(false);burger.focus()}});

/* open now (Johannesburg time) */
const H={0:[8,22],1:null,2:[8,21],3:[8,21],4:[8,21],5:[8,21],6:[8,22]},D=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],hh=h=>String(h).padStart(2,'0')+':00';
function status(){const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'Africa/Johannesburg',weekday:'short',hour:'numeric',minute:'numeric',hourCycle:'h23'}).formatToParts(new Date()).map(x=>[x.type,x.value]));
const d=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(p.weekday),m=+p.hour*60+ +p.minute,t=H[d];
if(t&&m>=t[0]*60&&m<t[1]*60)return[1,(t[1]*60-m<=60?'Closing soon':'Open now')+' · until '+hh(t[1])];
if(t&&m<t[0]*60)return[0,'Opens today at '+hh(t[0])];
for(let i=1;i<=7;i++){const n=(d+i)%7;if(H[n])return[0,'Opens '+(i===1?'tomorrow':D[n])+' at '+hh(H[n][0])]}return[0,'Closed']}
const bd=$('#badge'),bt=$('b',bd);
const upd=()=>{const[o,t]=status();bd.classList.add('show');bd.classList.toggle('o',!!o);if(bt.textContent!==t)bt.textContent=t};upd();setInterval(upd,6e4);
$('#yr').textContent=new Date().getFullYear();

/* reviews */
const KEY='gc-reviews-v1',rList=$('#revList'),rSum=$('#rev-summary'),form=$('#revForm'),msg=$('#revMsg');
let mine=[];try{mine=JSON.parse(localStorage.getItem(KEY)||'[]')}catch(_){}
const fmt=d=>{const x=new Date(d);return isNaN(x)?'':x.toLocaleDateString('en-ZA',{day:'numeric',month:'long',year:'numeric'})};
function renderReviews(){
  const all=[...mine,...APPROVED].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  rList.textContent='';
  if(!all.length){
    const li=document.createElement('li');li.className='rev-empty';li.textContent='No reviews yet. Be the first to share your visit.';rList.appendChild(li);
    rSum.textContent='Share how your visit was. We read every review.';return;
  }
  all.forEach(r=>{
    const li=document.createElement('li'),art=document.createElement('article');art.className='rv-card';
    const top=document.createElement('div');top.className='rv-top';
    const nm=document.createElement('b');nm.textContent=r.name;
    const st=document.createElement('span');st.className='rv-stars';
    const vis=document.createElement('span');vis.setAttribute('aria-hidden','true');vis.textContent='★'.repeat(r.rating)+'☆'.repeat(5-r.rating);
    const sr=document.createElement('span');sr.className='sr-only';sr.textContent=r.rating+' out of 5 stars';
    st.append(vis,sr);top.append(nm,st);
    const tx=document.createElement('p');tx.textContent=r.text;
    art.append(top,tx);
    if(fmt(r.date)){const t=document.createElement('time');t.dateTime=String(r.date);t.textContent=fmt(r.date);art.appendChild(t)}
    li.appendChild(art);rList.appendChild(li);
  });
  const avg=all.reduce((s,r)=>s+r.rating,0)/all.length;
  rSum.textContent=`Rated ${avg.toFixed(1)} out of 5 from ${all.length} review${all.length===1?'':'s'}.`;
}
renderReviews();

const labels=$$('#stars label'),stars=$('#stars'),rName=$('#rName'),rText=$('#rText'),rCount=$('#rCount');
const cur=()=>+(form.rating.value||0);
const paint=v=>labels.forEach((l,i)=>l.classList.toggle('on',i<v));
labels.forEach((l,i)=>l.addEventListener('mouseenter',()=>paint(i+1)));
$('.star-row').addEventListener('mouseleave',()=>paint(cur()));
form.addEventListener('change',e=>{if(e.target.name==='rating'){paint(cur());setErr('stars',null)}});
const count=()=>{const n=600-rText.value.length;rCount.textContent=n+' left'};
rText.addEventListener('input',count);

function setErr(id,text){
  const el=$('#'+id+'-err'),field=id==='stars'?null:$('#'+(id==='rName'?'rName':'rText'));
  el.hidden=!text;el.textContent=text||'';
  if(field){if(text)field.setAttribute('aria-invalid','true');else field.removeAttribute('aria-invalid')}
}
rName.addEventListener('input',()=>setErr('rName',null));
rText.addEventListener('input',()=>setErr('rText',null));

form.addEventListener('submit',async e=>{
  e.preventDefault();
  if(form.website.value)return;                       // spam trap
  msg.textContent='';msg.className='form-msg';
  const rating=cur(),name=rName.value.trim(),text=rText.value.trim();
  let first=null;
  setErr('stars',null);setErr('rName',null);setErr('rText',null);
  if(!rating){setErr('stars','Choose a rating from 1 to 5 stars.');first=first||$('input[name=rating]')}
  if(!name){setErr('rName','Enter your name.');first=first||rName}
  if(!text){setErr('rText','Write a few words about your visit.');first=first||rText}
  if(first){first.focus();return}

  const r={name,rating,text,date:new Date().toISOString()};
  const btn=$('button[type=submit]',form);btn.disabled=true;
  let sent=false;
  if(REVIEW_ENDPOINT){
    try{const res=await fetch(REVIEW_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(r)});sent=res.ok}catch(_){}
  }
  mine.unshift(r);mine=mine.slice(0,20);
  try{localStorage.setItem(KEY,JSON.stringify(mine))}catch(_){}
  renderReviews();form.reset();paint(0);count();btn.disabled=false;
  if(REVIEW_ENDPOINT&&!sent){msg.textContent='Your review is shown here, but we could not send it to the cafe. Please try again later.';msg.classList.add('bad')}
  else{msg.textContent='Thank you! Your review has been posted.';msg.classList.add('ok')}
});
})();

/* hero water ripples */
(()=>{
  const hero=document.querySelector('.hero'),cv=document.getElementById('water');
  if(!hero||!cv||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const ctx=cv.getContext('2d'),S=4,DAMP=.985;
  let w,h,a,b,img,visible=true;

  function size(){
    w=Math.ceil(hero.clientWidth/S);h=Math.ceil(hero.clientHeight/S);
    cv.width=w;cv.height=h;
    a=new Float32Array(w*h);b=new Float32Array(w*h);
    img=ctx.createImageData(w,h);
    for(let i=0;i<w*h;i++){const p=i*4;img.data[p]=203;img.data[p+1]=184;img.data[p+2]=157;img.data[p+3]=255}
  }
  size();
  new ResizeObserver(size).observe(hero);

  function drop(x,y,r,s){
    x=Math.round(x);y=Math.round(y);
    for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
      const X=x+i,Y=y+j;if(X<1||Y<1||X>=w-1||Y>=h-1)continue;
      const d=Math.hypot(i,j);if(d<=r)a[Y*w+X]+=s*Math.cos(d/r*Math.PI/2);
    }
  }

  function frame(){
    if(visible){
      for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
        const i=y*w+x;
        b[i]=((a[i-1]+a[i+1]+a[i-w]+a[i+w])/2-b[i])*DAMP;
      }
      [a,b]=[b,a];
      const d=img.data;
      for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
        const i=y*w+x,p=i*4;
        const l=((a[i-1]-a[i+1])+(a[i-w]-a[i+w]))*.28;
        const spec=l>14?(l-14)*3:0;
        d[p]=203+l+spec;d[p+1]=184+l+spec;d[p+2]=157+l*.9+spec;
      }
      ctx.putImageData(img,0,0);
    }
    requestAnimationFrame(frame);
  }
  frame();

  new IntersectionObserver(e=>visible=e[0].isIntersecting).observe(hero);

  let lastT=0;
  hero.addEventListener('pointermove',e=>{
    const t=performance.now();if(t-lastT<40)return;lastT=t;
    const r=hero.getBoundingClientRect();
    drop((e.clientX-r.left)/S,(e.clientY-r.top)/S,2,110);
  });
  hero.addEventListener('pointerdown',e=>{
    const r=hero.getBoundingClientRect();
    drop((e.clientX-r.left)/S,(e.clientY-r.top)/S,4,420);
  });
})();

/* sparkle burst on button click */
(()=>{
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const colors=['#a9c27f','#efe6d6','#cbb89d','#5b6830','#6b1e2e'];
  document.addEventListener('click',e=>{
    const el=e.target.closest('.btn,.tab,.burger,.x,.card');
    if(!el)return;
    let x=e.clientX,y=e.clientY;
    if(!x&&!y){const r=el.getBoundingClientRect();x=r.left+r.width/2;y=r.top+r.height/2}
    for(let i=0;i<16;i++){
      const s=document.createElement('i');
      const ang=Math.random()*Math.PI*2,dist=28+Math.random()*52;
      s.className='sparkle';s.setAttribute('aria-hidden','true');
      s.style.cssText=`left:${x}px;top:${y}px;`+
        `--dx:${Math.cos(ang)*dist}px;--dy:${Math.sin(ang)*dist}px;`+
        `--s:${6+Math.random()*10}px;--rot:${Math.random()*180-90}deg;`+
        `--c:${colors[Math.floor(Math.random()*colors.length)]};`+
        `animation-delay:${Math.random()*.25}s`;
      document.body.appendChild(s);
      s.addEventListener('animationend',()=>s.remove());
    }
  });
})();

/* hero depth: mouse parallax on desktop, scroll parallax everywhere */
(()=>{
  const hero=document.querySelector('.hero');
  if(!hero||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  let tx=0,ty=0,x=0,y=0,tsy=0,sy=0,vis=true;
  if(matchMedia('(hover: hover) and (pointer: fine)').matches){
    hero.addEventListener('pointermove',e=>{const r=hero.getBoundingClientRect();tx=(e.clientX-r.left)/r.width*2-1;ty=(e.clientY-r.top)/r.height*2-1});
    hero.addEventListener('pointerleave',()=>{tx=ty=0});
  }
  const read=()=>{tsy=Math.min(Math.max(scrollY/hero.offsetHeight,0),1)};
  addEventListener('scroll',read,{passive:true});read();
  new IntersectionObserver(e=>{vis=e[0].isIntersecting}).observe(hero);
  (function loop(){
    if(vis){
      const nx=x+(tx-x)*.06,ny=y+(ty-y)*.06,ns=sy+(tsy-sy)*.1;
      if(Math.abs(nx-x)+Math.abs(ny-y)+Math.abs(ns-sy)>.0004){
        hero.style.setProperty('--px',nx.toFixed(3));
        hero.style.setProperty('--py',ny.toFixed(3));
        hero.style.setProperty('--sy',ns.toFixed(3));
      }
      x=nx;y=ny;sy=ns;
    }
    requestAnimationFrame(loop);
  })();
})();