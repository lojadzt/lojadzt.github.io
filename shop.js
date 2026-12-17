const $=x=>document.getElementById(x),d=$('drawer'),cats=['Todos','Polos','Esportivos','Camisas']
/* UNIDADES — a unidade SP (Dourado) entra quando o catálogo do Rafael chegar */
const UNIDADES={rj:{nome:'DZT RJ',whats:'5521969898520',ativa:true},sp:{nome:'DZT SP · Dourado',whats:'5516997827212',ativa:false}}
/* TAMANHOS oferecidos na escolha (a loja confirma a disponibilidade) */
const TAMANHOS=['P','M','G','GG']
const models=[
['Conjunto Polo Textura',1,'A gola aberta e o relevo geométrico dão textura ao visual de uma cor só.',[['cae2','Branco','#f9f9fa'],['5559','Preto','#151515'],['ac4f','Areia','#d2b599']]],
['Conjunto Adidas',2,'As três listras acompanham os ombros e a lateral da bermuda. A gola e as mangas repetem o contraste.',[['3a4c','Verde musgo','#334b3e'],['2f2c','Azul-marinho','#172045']]],
['Conjunto Lacoste',2,'Uma faixa larga no peito combina azul e verde-claro com a base branca da camiseta e da bermuda.',[['95dd','Branco e azul','#3059a7']]],
['Conjunto Lacoste',2,'Um contorno fino destaca o peito, os bolsos e a barra da bermuda branca.',[['101a','Branco com detalhe escuro','#fafafa']]],
['Conjunto Camisa Textura',3,'Camisa de manga curta com botões contrastantes e bermuda na mesma textura.',[['2656','Preto','#111116'],['d1b1','Bege claro','#c5bda7'],['0853','Cinza mescla','#999590']]],
['Conjunto Gola Aberta',3,'Camisa de botões com gola aberta e bermuda de cós elástico com cordão.',[['06b6','Marrom','#6f4c3e'],['df00','Bege','#d5c3ac'],['8925','Preto','#141414'],['d49d','Grafite','#545152'],['b73b','Branco','#fff']]]
]
/* PREÇOS — em reais, na ordem dos modelos acima. null = "preço sob consulta" */
const PRECOS=[null,null,null,null,null,null]
const items=models.flatMap(([name,cat,desc,v],group)=>v.map(([id,color,hex])=>({name,cat,desc,id,color,hex,group,price:PRECOS[group]??null,unit:'rj'})))
const money=v=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const priceTag=p=>p.price!=null?'<span class="price">'+money(p.price)+'</span>':'<span class="price ask">Preço sob consulta</span>'
let sizes={};try{sizes=JSON.parse(localStorage.getItem('dzt-sizes')||'{}')}catch{}
function setSize(id,t){sizes[id]=t;try{localStorage.setItem('dzt-sizes',JSON.stringify(sizes))}catch{}document.querySelectorAll('[data-size^="'+id+'|"]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.size===id+'|'+t));const l=$('sizeLabel');if(l)l.textContent=t}
document.addEventListener('click',e=>{const b=e.target.closest('[data-size]');if(!b)return;const [id,t]=b.dataset.size.split('|');setSize(id,t)})
function sizePicker(id){return '<div class="pick"><b>Tamanho</b><small id="sizeLabel">'+(sizes[id]||'Escolha um')+'</small></div><div class="sizes" id="sizeRow">'+TAMANHOS.map(t=>`<button data-size="${id}|${t}" aria-pressed="${sizes[id]===t}">${t}</button>`).join('')+'</div><small style="color:#6d6479;font-size:13px">A DZT confirma a disponibilidade do tamanho no WhatsApp.</small>'}
const item=id=>items.find(p=>p.id===id),variants=p=>items.filter(t=>t.group===p.group)
const read=k=>{try{return JSON.parse(localStorage.getItem('dzt-'+k)||'[]').filter(x=>item(x))}catch{return []}}
let fav=read('likes'),bag=read('bag'),recent=read('recent'),scope=0
function persist(){for(const [k,v] of Object.entries({likes:fav,bag,recent}))try{localStorage.setItem('dzt-'+k,JSON.stringify(v))}catch{}$('count').textContent=bag.length;document.querySelector('.fav').classList.toggle('liked',!!fav.length)}
const btn=(t,a,c='under')=>`<button class="${c}" data-do="${a}">${t}</button>`,img=(p,cl='')=>`<img class="${cl}" loading="lazy" src="${p.id}.webp" alt="${p.name} · ${p.color}">`,plus='<svg aria-hidden="true"><use href="#plus"/></svg>'
function show(t,h){$('title').textContent=t;$('inside').innerHTML=h;if(!d.open)d.showModal();d.scrollTop=0}
d.onclick=e=>{if(e.clientX<d.getBoundingClientRect().left)d.close()}
function heart(p){return `<button class="heart" data-like="${p.id}" aria-label="Favoritar ${p.name} ${p.color}" aria-pressed="${fav.includes(p.id)}" data-do="like('${p.id}')"><svg><use href="#heart"/></svg></button>`}
function like(id){fav=fav.includes(id)?fav.filter(x=>x!==id):[id,...fav];persist();document.querySelectorAll('[data-like]').forEach(b=>b.setAttribute('aria-pressed',fav.includes(b.dataset.like)))}
function colors(p,action){return '<div class="colors">'+variants(p).map(x=>`<button style="--tone:${x.hex}" aria-label="${x.color}" title="${x.color}" aria-pressed="${p.id===x.id}" data-do="${action}('${x.id}')"></button>`).join('')+'</div>'}
function card(p,key){return `<article id="${key}">${heart(p)}${btn('<span class="photo">'+img(p)+plus+'</span><b>'+p.name+'</b><small>'+p.color+'</small>'+priceTag(p),"detail('"+p.id+"')",'item')}${variants(p).length>1?colors(p,"swap.bind(null,'"+key+"')"):''}</article>`}
function swap(key,id){$(key).outerHTML=card(item(id),key);$(key).querySelector('.colors button[aria-pressed=true]')?.focus({preventScroll:true})}
function cards(target,ids){$(target).innerHTML=ids.map((id,j)=>card(item(id),target+j)).join('')}
function display(c){scope=c;$('tabs').innerHTML=cats.map((v,i)=>`<button aria-pressed="${c===i}" data-do="display(${i})">${v}</button>`).join('');cards('grid',['5559','2f2c','95dd','101a','2656','06b6'].filter(id=>!c||item(id).cat===c))}
function filterBy(c){d.close();display(c);$('collection').scrollIntoView()}
function menuOpen(){show('DZT',btn('Minha conta','account()','navlink')+[['loja','Lançamentos'],['looks','Looks no corpo'],['collection','Conjuntos'],['marca','A DZT'],['faq','Dúvidas'],['contato','Contato']].map(([a,t])=>`<a class="navlink" href="#${a}" data-do="drawer.close()">${t}</a>`).join('')+btn('Favoritos','favorites()','navlink'))}
function look(id){let p=item(id);$('model').innerHTML=btn(img(p),"detail('"+id+"')",'large');$('story').innerHTML='<h3>'+p.name+' · '+p.color+'</h3><p>'+p.desc+'</p>'+btn('Ver conjunto',"detail('"+id+"')",'cta');$('thumbs').innerHTML=['ac4f','5559','cae2','3a4c','2f2c','95dd','101a'].map(x=>`<button aria-pressed="${id===x}" data-do="look('${x}')">${img(item(x))}</button>`).join('')}
function rows(list,mode=''){return list.map(p=>'<div class="entry">'+btn(img(p)+'<div><b>'+p.name+'</b><small>'+p.color+(mode==='removeItem'&&sizes[p.id]?'<span class="size-tag">'+sizes[p.id]+'</span>':'')+'</small>'+(mode==='removeItem'?priceTag(p):'')+'</div>',"detail('"+p.id+"')",'row')+(mode?btn('Remover',mode+"('"+p.id+"')"):'')+'</div>').join('')}
function favorites(){show('Favoritos',rows(fav.map(item),'unlike')||'<p>Toque no coração de um conjunto para guardar a sua cor favorita.</p>'+btn('Ver conjuntos','filterBy(0)','cta'))}
function unlike(id){like(id);favorites()}
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
function searchOpen(){show('Buscar','<input type="search" aria-label="Buscar peças" placeholder="Modelo, cor ou estilo"><div id="results">'+rows(items)+'</div>');let input=d.querySelector('input');input.focus();input.oninput=()=>{$('results').innerHTML=rows(items.filter(p=>norm(input.value).trim().split(/\s+/).every(w=>norm([p.name,p.color,cats[p.cat],p.desc].join(' ')).includes(w))))||'<p>Nenhum conjunto encontrado. Tente outra cor.</p>'}}
function historyCards(){$('recent').hidden=!recent.length;cards('history',recent)}
function whatsapp(message,u='rj'){return 'https://wa.me/'+(UNIDADES[u]&&UNIDADES[u].whats||UNIDADES.rj.whats)+'?text='+encodeURIComponent(message)}
function detail(id){let p=item(id);recent=[id,...recent.filter(x=>x!==id)].slice(0,4);persist();historyCards();show('Conjuntos / '+cats[p.cat],'<div class="zoom">'+btn(img(p,'product'),'this.classList.toggle(\'open\')','enlarge')+heart(p)+'</div><h3>'+p.name+'</h3>'+p.color+colors(p,'detail')+(p.price!=null?'<div class="pd-price">'+money(p.price)+'</div>':'<b class="pd-ask">Preço sob consulta</b>')+'<p>'+p.desc+'</p>'+sizePicker(id)+btn(bag.includes(id)?'Ver na sacola':'Adicionar à sacola',"add('"+id+"')",'cta')+'<a class="direct" target="_blank" rel="noopener noreferrer" href="'+whatsapp('Oi, DZT! Quero saber sobre o '+p.name+' na cor '+p.color+(sizes[id]?' no tamanho '+sizes[id]:'')+'. Tem disponível?')+'">Consultar no WhatsApp</a><h3>Veja também</h3>'+rows(items.filter(x=>x.group!==p.group&&variants(x)[0]===x).sort((a,b)=>Number(b.cat===p.cat)-Number(a.cat===p.cat)).slice(0,2)))}
function add(id){if(!bag.includes(id)&&!sizes[id]){const r=$('sizeRow');if(r){r.classList.remove('need');void r.offsetWidth;r.classList.add('need');$('sizeLabel').textContent='Escolha o tamanho'}return}if(!bag.includes(id))bag.push(id);persist();cartOpen()}
function removeItem(id){bag=bag.filter(x=>x!==id);persist();cartOpen()}
function cartOpen(){show('Sua sacola',bag.length?rows(bag.map(item),'removeItem')+(bag.every(id=>item(id).price!=null)?'<div class="total-line"><span>Subtotal</span><b>'+money(bag.reduce((t,id)=>t+item(id).price,0))+'</b></div>':'')+'<h3>Pedido pelo WhatsApp</h3><p>Inclua o tamanho e o CEP na mensagem. Envie para a DZT confirmar estoque, valor total, frete pelos Correios e forma de pagamento. Você pode pedir sem login. O site não faz cobranças.</p><textarea aria-label="Sua mensagem" id="message"></textarea><a class="cta send" target="_blank" rel="noopener noreferrer" id="whats">Pedir pelo WhatsApp</a>'+btn('Copiar mensagem','copyText()')+(navigator.share?btn('Compartilhar','shareList()'):'')+'<div id="status" role="status"></div><section class="register"><strong>Acompanhamento opcional</strong><p>Para acompanhar pelo site, registre a consulta antes de enviar a mensagem. O número será incluído no texto para a loja.</p><button class="under" data-do="register()">Registrar consulta</button><div id="notice" role="status"></div></section>'+btn('Continuar escolhendo','drawer.close()'):'<p>Sua sacola está vazia.</p>'+btn('Ver conjuntos','filterBy(0)','cta'));if(bag.length){$('message').value='Oi, DZT! Quero fazer um pedido.\n'+bag.map(id=>'• '+item(id).name+' — '+item(id).color+' | Tamanho: '+(sizes[id]||'___')+(item(id).price!=null?' | '+money(item(id).price):'')).join('\n')+'\nCEP: ___\nPodem confirmar a disponibilidade, o total com frete, o prazo e as formas de pagamento?';const update=()=>$('whats').href=whatsapp($('message').value);$('message').oninput=update;update()}}
async function copyText(){try{await navigator.clipboard.writeText($('message').value);$('status').textContent='Mensagem copiada.'}catch{$('message').select();$('status').textContent='Selecione Copiar no seu aparelho.'}}
async function shareList(){try{await navigator.share({text:$('message').value})}catch(e){if(e.name!=='AbortError')copyText()}}
cards('new',['5559','cae2','3a4c','95dd']);display(0);look('ac4f');historyCards();persist()

{const hd=document.querySelector('header'),cp=document.querySelector('.campaign'),rm=matchMedia('(prefers-reduced-motion: reduce)').matches;let tk=false
addEventListener('scroll',()=>{if(tk)return;tk=true;requestAnimationFrame(()=>{const y=scrollY;hd.classList.toggle('scrolled',y>30);if(cp&&!rm&&y<900)cp.style.setProperty('--py',(y*.18).toFixed(1)+'px');tk=false})},{passive:true})}

{const f=$('fab');if(f)f.addEventListener('click',e=>{e.preventDefault();const m=encodeURIComponent('Oi, DZT! Vim pelo site.');show('Fale com a DZT','<p>Escolha a unidade mais perto de você.</p><div class="channels units">'+Object.values(UNIDADES).filter(u=>u.whats).map(u=>`<a target="_blank" rel="noopener noreferrer" href="https://wa.me/${u.whats}?text=${m}"><b>${u.nome}</b><span>WhatsApp</span></a>`).join('')+'</div>')})}
