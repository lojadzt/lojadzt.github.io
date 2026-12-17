const stageNames=['Em consulta','Confirmado','Em preparação','Enviado','Entregue','Cancelado']
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const brl=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const dateBR=n=>new Date(n).toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo'})
const signin='<button class="cta send" data-do="login()">Entrar com Google</button>'
const support='<p>Fale com a DZT por <a class="under" href="mailto:Dztsuporte@gmail.com">e-mail</a> ou <a class="under" href="https://wa.me/5521969898520">WhatsApp</a>.</p>'
let current=[],pageNo=0,managing=false,filter='all'
/* Backend: Supabase (login com Google + pedidos). Configure em config.js */
const sb=(window.DZT_CONFIG&&DZT_CONFIG.supabaseUrl&&DZT_CONFIG.supabaseAnonKey&&window.supabase)?supabase.createClient(DZT_CONFIG.supabaseUrl,DZT_CONFIG.supabaseAnonKey,{auth:{flowType:'pkce',detectSessionInUrl:true,persistSession:true}}):null
const PAGE=20
let adminCache=null
async function isAdmin(){if(adminCache!==null)return adminCache;const {data,error}=await sb.rpc('is_admin');adminCache=!error&&data===true;return adminCache}
const dbError=e=>e&&(e.code==='42501'||e.code==='PGRST301')?403:(e&&e.code==='23514'?400:500)
const toOrder=r=>({id:r.id,created:Date.parse(r.created_at),updated:Date.parse(r.updated_at),stage:r.stage,products:r.products||[],quote:r.quote,estimate:r.estimate||'',tracking:r.tracking||''})
async function api(path,body){
 if(!sb)throw 401
 const {data:{session}}=await sb.auth.getSession()
 if(!session)throw 401
 const user=session.user
 const [base,qs]=path.split('?'),page=Math.max(0,Number(new URLSearchParams(qs||'').get('page'))||0)
 if(base==='orders'&&body){
  const products=(body.products||[]).filter(x=>/^[a-f0-9]{4}$/.test(x)).slice(0,30)
  if(!products.length)throw 400
  const {data,error}=await sb.from('pedidos').insert({products}).select('id').single()
  if(error)throw dbError(error)
  return {id:data.id}
 }
 const admin=await isAdmin()
 if(base==='manage'&&body){
  if(!admin)throw 403
  const {id,stage,estimate,tracking,quote}=body
  if(!Number.isInteger(stage)||stage<1||stage>5)throw 400
  const patch={stage,estimate:estimate||null,tracking:tracking||null,updated_at:new Date().toISOString()}
  if(quote){
   const nums=[...quote.prices,quote.freight,quote.discount]
   if(nums.some(n=>n===null||!Number.isFinite(n)))throw 400
   patch.quote={prices:quote.prices,freight:quote.freight,discount:quote.discount,total:quote.prices.reduce((s,n)=>s+n,0)+quote.freight-quote.discount}
  }
  const {error}=await sb.from('pedidos').update(patch).eq('id',id)
  if(error)throw dbError(error)
  return {ok:true}
 }
 if(base==='manage'&&!admin)throw 403
 let q=sb.from('pedidos').select('*').order('created_at',{ascending:false}).range(page*PAGE,page*PAGE+PAGE)
 if(base==='orders')q=q.eq('user_id',user.id)
 const {data,error}=await q
 if(error)throw dbError(error)
 return {email:user.email,admin,more:data.length>PAGE,orders:data.slice(0,PAGE).map(toOrder)}
}
async function login(){
 if(!sb){alertBox('O login com Google ainda está sendo ativado. Você já pode pedir pelo WhatsApp.');return}
 const {error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname+'?conta=1'}})
 if(error)alertBox('Não foi possível abrir o login do Google. Tente novamente.')
}
async function logout(){if(sb)await sb.auth.signOut();adminCache=null;d.close()}
function alertBox(t){const n=$('notice')||$('wait');if(n&&n.isConnected)n.textContent=t;else show('Minha DZT','<p>'+esc(t)+'</p>')}
const errorText=e=>({401:'Entre para acessar sua conta.',403:'Acesso não autorizado.',400:'Confira os campos informados.',409:'Já existe uma consulta igual ou o pedido foi atualizado. Confira a lista.',429:'Muitas tentativas. Aguarde um minuto.'})[e]||'Não foi possível concluir. Tente novamente.'
async function register(b){
 if(!bag.length||b.disabled)return
 b.disabled=true
 const note=$('notice'),products=[...bag]
 try{
 const {id}=await api('orders',{products})
 if(!note.isConnected)return
 const message=$('message')
 message.value='Consulta DZT #'+id.slice(0,12).toUpperCase()+'\n'+message.value;message.oninput()
 note.innerHTML='Consulta registrada. Toque em “Pedir pelo WhatsApp” para enviar a mensagem com o número.'+btn('Meus pedidos','account()')
 b.textContent='Consulta registrada';$('whats').focus()
 }catch(e){note.innerHTML=e===401?'<p>Entre e volte à sacola para registrar sua seleção.</p>'+signin:errorText(e)+btn('Meus pedidos','account()');b.disabled=false}
}
function orderView(o){
 const ref=o.id.slice(0,12).toUpperCase(),q=o.quote
 return `<article class="order"><div class="split"><small>#${ref}</small><small>${dateBR(o.created)}</small></div>
 <h3>${stageNames[o.stage]}</h3>
 ${o.stage===5?'':`<div class="progress" aria-hidden="true">${stageNames.slice(0,5).map((s,j)=>'<i class="'+(j<=o.stage?'done':'')+'"></i>').join('')}</div>`}
 <small>Atualizado em ${dateBR(o.updated)}</small>
 ${o.products.map((id,i)=>'<div class="orderline">'+img(item(id))+'<div>'+item(id).name+'<br><small>'+item(id).color+'</small></div>'+(q?'<small>'+brl(q.prices[i])+'</small>':'')+'</div>').join('')}
 ${q?'<p>Frete '+brl(q.freight)+' · Desconto '+brl(q.discount)+'</p><b>Total '+brl(q.total)+'</b>':''}
 ${o.stage===0?'<p>Aguardando confirmação da loja. Esta consulta ainda não é uma compra.</p>':''}
 ${o.stage>0&&o.stage<4?'<p>Correios · '+(o.estimate?'Previsão de entrega em '+o.estimate.split('-').reverse().join('/'):'Prazo a confirmar')+'</p>':''}
 ${o.tracking&&o.stage!==5?'<div class="track">Correios · <b>'+esc(o.tracking)+'</b><br><a class="under" target="_blank" rel="noopener noreferrer" href="https://rastreamento.correios.com.br/app/">Rastrear com este código</a></div>':''}
 ${managing?(o.stage<4?btn('Atualizar pedido',"editOrder('"+o.id+"')",'cta'):''):'<a class="under" target="_blank" rel="noopener noreferrer" href="'+whatsapp('Oi, DZT! Quero falar sobre #'+ref+' — '+o.products.map(id=>item(id).name+' '+item(id).color).join(', '))+'">Falar com a loja</a>'}
 </article>`
}
function renderOrders(){
 let list=current.filter(o=>filter==='all'||(filter==='active'?o.stage>0&&o.stage<4:o.stage===0))
 $('orders').innerHTML=list.map(orderView).join('')||'<div class="empty"><h3>'+(!current.length?'Nenhum pedido ainda':'Nenhum resultado nesta página')+'</h3><p>Na sacola, use “Registrar consulta” para acompanhar a seleção aqui.</p>'+btn('Ver sacola','cartOpen()','direct')+'</div>'
 document.querySelectorAll('[data-filter]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.filter===filter))
}
async function account(admin=false,page=0){
 show(admin?'Painel da loja':'Minha DZT','<p id="wait" role="status">Buscando pedidos…</p>')
 const wait=$('wait')
 try{
 const a=await api((admin?'manage':'orders')+'?page='+page)
 if(!wait.isConnected)return
 pageNo=page;managing=admin;current=a.orders;filter='all'
 $('inside').innerHTML=`<div class="member"><div class="tag"><i></i>${admin?'Gestão DZT':'Minha conta'}</div><h2>${admin?'Pedidos da loja':'Meus pedidos'}</h2><p>${esc(a.email)}</p></div>
 <div class="split">${a.admin?btn(admin?'Minha conta':'Gerenciar loja',admin?'account()':'manage()'):''}${btn('Atualizar','refresh()')}<button class="under" data-do="logout()">Sair</button></div>
 <div class="filters"><button data-filter="all">Todos</button><button data-filter="active">A receber</button><button data-filter="pending">Consultas</button></div><div id="orders"></div>
 <div class="split">${page?btn('Anterior','previous()'):''}${a.more?btn('Próxima','next()'):''}</div>${support}`
 renderOrders()
 }catch(e){if(wait.isConnected)$('inside').innerHTML=e===401?'<div class="member"><h2>Minha DZT</h2><p>Entre para consultar pedidos e acompanhar entregas.</p></div>'+signin+btn('Privacidade e cookies','privacy()'):'<p>'+errorText(e)+'</p>'+btn('Tentar novamente','account()')}
}
function editOrder(id){
 const o=current.find(x=>x.id===id)
 if(!managing||!o||o.stage>=4)return
 const field=(title,key,initial='')=>`<label>${esc(title)} (R$)<input inputmode="decimal" placeholder="0,00" name="${key}" value="${initial}" required></label>`
 show('Atualizar pedido',`<h3>#${id.slice(0,12).toUpperCase()}</h3><p>Confirme itens, tamanhos e valores com o cliente antes de avançar.</p>
 <form id="updateOrder">${!o.stage?o.products.map((x,i)=>field(item(x).name+' · '+item(x).color,'p'+i)).join('')+field('Frete','freight','0')+field('Desconto','discount','0'):''}
 <label>Previsão de entrega<input type="date" name="estimate" value="${esc(o.estimate)}"></label>
 <label>Código dos Correios<input name="tracking" maxlength="45" value="${esc(o.tracking)}"></label>
 <button class="cta" type="submit">Marcar como ${stageNames[o.stage+1].toLowerCase()}</button>
 <div role="alert" id="feedback"></div></form>${btn('Voltar','refresh()')}${btn('Cancelar pedido','cancelOrder()')}`)
 const f=$('updateOrder')
 async function send(stage){
 const v=new FormData(f),amount=k=>{let t=v.get(k).trim();return /^\d{1,6}([.,]\d{1,2})?$/.test(t)?Math.round(Number(t.replace(',','.'))*100):null}
 const quote=stage===1?{prices:o.products.map((_,i)=>amount('p'+i)),freight:amount('freight'),discount:amount('discount')}:null
 const tracking=v.get('tracking').trim().toUpperCase()
 if(stage===3&&!tracking){$('feedback').textContent='Informe o código dos Correios.';return}
 try{await api('manage',{id,stage,estimate:v.get('estimate'),tracking,quote});account(true,pageNo)}catch(e){if($('feedback'))$('feedback').textContent=errorText(e)}
 }
 f.onsubmit=e=>{e.preventDefault();if(confirm('Confirmar a mudança de status?'))send(o.stage+1)}
 f.cancelRequest=()=>{if(confirm('Cancelar este pedido? Essa ação é definitiva.'))send(5)}
}
function legal(title,body){show(title,'<div class="legal"><h2>'+title+'</h2>'+body+support+'</div>')}
function privacy(){legal('Privacidade e cookies',`<p>A DZT é responsável pelo atendimento desta loja. A identificação empresarial completa está pendente.</p>
<h3>Conta e pedidos</h3><p>O login com Google fornece identificador, nome e e-mail. Usamos o identificador para separar seus pedidos e o e-mail para exibir sua conta e conferir a autorização da loja. A DZT não recebe sua senha.</p>
<p>Ao registrar uma consulta, guardamos os itens, as cores e as datas. A loja pode incluir valores, previsão e código de entrega. O objetivo é atender ao seu pedido, preparar a contratação e executar a compra. Também tratamos dados para obrigações legais e prevenção de abuso.</p>
<h3>Compartilhamento</h3><p>Google (login), Supabase (banco de dados) e GitHub (hospedagem) fornecem a estrutura do site, com possível processamento internacional. Ao enviar uma mensagem pelo WhatsApp, o conteúdo segue para a loja pelo serviço da Meta. Para envio, os dados de entrega necessários são compartilhados com os Correios. Evite inserir documentos ou dados de pagamento na consulta.</p>
<h3>Armazenamento</h3><p>A plataforma pode usar cookies necessários à sessão. A vitrine guarda favoritos, sacola e histórico neste navegador, inclusive após sair. Não instalamos Pixel ou Analytics.</p>${btn('Limpar dados deste navegador','clearLocal()')}<div role="status" id="cleared"></div>
<p>Mantemos registros pelo tempo necessário ao atendimento, às obrigações legais e à defesa de direitos. Solicite acesso, correção, informações sobre compartilhamento ou exclusão quando aplicável pelo atendimento da DZT. Você também pode recorrer à ANPD.</p>`)}
function terms(){legal('Termos de uso','<p>O catálogo apresenta opções de conjuntos. Cada seleção corresponde a uma unidade por cor. Se quiser acompanhar pelo site, registre sua consulta. Combine tamanhos e quantidades pelo atendimento.</p><p>Salvar ou compartilhar uma consulta não reserva estoque nem efetua uma compra. Confirme disponibilidade, preço, frete, forma de pagamento e prazo com a DZT antes de fechar o pedido.</p><p>O envio é pelos Correios. A equipe atualiza o andamento manualmente. A previsão pode mudar. Consulte o código na página dos Correios para ver as movimentações.</p><p>Use sua própria conta e dados corretos. Não compartilhe seu acesso. O site não processa cartões ou pagamentos.</p>')}
function returns(){legal('Trocas e devoluções','<h3>Compras à distância</h3><p>Você pode desistir da compra em até 7 dias corridos a partir do recebimento. Avise a DZT pelo WhatsApp ou e-mail, informe o número do pedido e solicite a devolução. A loja orientará a postagem sem custo e providenciará a restituição integral, incluindo o frete.</p><h3>Defeito ou peça incorreta</h3><p>Informe o problema e o código do pedido. Se possível, envie fotos para facilitar o atendimento. Os direitos e prazos legais permanecem garantidos.</p><h3>Tamanho ou preferência</h3><p>Fora do prazo de arrependimento, consulte a loja sobre as condições de troca e as cores e tamanhos disponíveis antes de postar a peça.</p>')}
function clearLocal(){fav=[];recent=[];bag=[];persist();historyCards();display(scope);cards('new',['5559','cae2','3a4c','95dd']);$('cleared').textContent='Histórico, favoritos e sacola removidos deste navegador.'}
const handlers={login,logout,detail,look,display,filterBy,unitTab:u=>display(0,u==='sp'?'sp':'rj'),unitGo:u=>filterBy(0,u==='sp'?'sp':'rj'),like,add,removeItem,unlike,menuOpen,searchOpen,favorites,cartOpen,copyText,shareList,account,privacy,terms,returns,editOrder,clearLocal,manage:()=>account(true),refresh:()=>account(managing,pageNo),next:()=>account(managing,pageNo+1),previous:()=>account(managing,pageNo-1),cancelOrder:()=>$('updateOrder').cancelRequest()}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do],[data-filter]');if(!b)return
 if(b.dataset.filter){filter=b.dataset.filter;renderOrders();return}
 const a=b.dataset.do
 if(a==='register()')return register(b)
 if(a==='drawer.close()')return d.close()
 if(a==="location.hash='looks'"){location.hash='looks';return}
 if(a==="this.classList.toggle('open')")return b.classList.toggle('open')
 const sw=a.match(/^swap\.bind\(null,'(\w+)'\)\('([a-z0-9]{3,4})'\)$/)
 if(sw)return swap(sw[1],sw[2])
 const m=a.match(/^(\w+)\((?:'([a-z0-9-]+)'|(\d+))?\)$/)
 if(m&&Object.hasOwn(handlers,m[1]))handlers[m[1]](m[2]??(m[3]?Number(m[3]):undefined))
})
if(location.hash==='#conta'){history.replaceState(null,'',location.pathname);account()}
if(new URLSearchParams(location.search).has('conta')){const go=()=>{history.replaceState(null,'',location.pathname);account()};if(sb){let done=false;sb.auth.onAuthStateChange((ev,s)=>{if(!done&&s){done=true;setTimeout(go,0)}});setTimeout(()=>{if(!done){done=true;go()}},2500)}else go()}
