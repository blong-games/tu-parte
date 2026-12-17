(()=>{
'use strict';
const $=id=>document.getElementById(id),app=$('app'),film=$('movie'),cc=$('caption'),place=$('place')
const lines={
 mensaje:[[.35,4.65,'Pa, nos anoté a los dos para el acto de mañana.'],[5.16,7.85,'¿Te acordás de nuestro silbido a la salida del cole?'],[8.03,10.24,'¿Me mandás tu parte?'],[13.74,14.97,'Te toca.'],[21.92,24.36,'Esa siempre me sale mal.']],
 papa:[[3.42,5.86,'Esa siempre me sale mal.'],[6.33,8.09,'Mi papá.']],
 salon:[[.32,2.83,'¿Pueden silbar la parte de mi papá?']]
}
const titles=[[0,3.08,'TIERRA','Mensaje de Emma'],[5,9.62,'MARTE','Video recibido 12 minutos después'],[18.18,21.46,'','Grabando'],[24.36,25.99,'','Audio enviado a la Tierra'],[26,29.83,'TIERRA','Al día siguiente']]
const endings={papa:['La toma buena','A dos voces'],salon:['El acto','Un coro para papá']}
const buttonFor={papa:'speaker',salon:'crowd'}
const key='blong.tuParte.web.v1'
const done=new Set()
let subtitles=true,part='mensaje',state='home',timeout,toastId,loadingId,request=0,lastMark='',failed=false
try{
 const save=JSON.parse(localStorage.getItem(key)||'{}')
 for(const k of Object.keys(endings))if(save[k])done.add(k)
 subtitles=save.cc!==false
}catch{}
function save(){
 try{localStorage.setItem(key,JSON.stringify({papa:done.has('papa'),salon:done.has('salon'),cc:subtitles}))}catch{}
}
const flash=s=>{const t=$('toast');clearTimeout(toastId);t.textContent=s;t.hidden=false;toastId=setTimeout(()=>t.hidden=true,2100)}
function icon(id,s,label){
 const b=$(id)
 b.querySelector('use').setAttribute('href','#'+s)
 b.title=label;b.setAttribute('aria-label',label)
}
function notifyWait(show){
 clearTimeout(loadingId);$('wait').hidden=true
 if(show)loadingId=setTimeout(()=>{if(state==='play')$('wait').hidden=false},450)
}
function wake(){
 clearTimeout(timeout)
 app.classList.add('awake')
 timeout=setTimeout(()=>app.classList.remove('awake'),1750)
}
function counters(){
 for(const el of document.querySelectorAll('.counter')){
  el.replaceChildren()
  for(const k in endings){const node=document.createElement('i');node.className=done.has(k)?'on':'';node.setAttribute('aria-hidden','true');el.append(node)}
  const label=document.createElement('span')
  label.textContent=done.size+' de 2 finales';el.append(label)
 }
 for(const k in endings){
  const b=$(buttonFor[k])
  b.classList.toggle('seen',done.has(k))
  b.setAttribute('aria-label',b.querySelector('span').textContent+(done.has(k)?', final visto':''))
 }
 $('again').hidden=done.size===0
}
function display(next){
 state=next;app.dataset.state=next
 for(const [id,s] of Object.entries({home:'home',choice:'choice',result:'result',paused:'pause',filmtext:'play',transport:'play'}))$(id).hidden=state!==s
 if(state!=='play'){notifyWait(false);film.pause();clearTimeout(timeout);app.classList.remove('awake')}
 $('share').hidden=state==='play'||location.protocol==='file:'
 $('expand').hidden=!document.fullscreenEnabled&&!document.webkitFullscreenEnabled
 if(state==='choice'||state==='result'||state==='home')counters()
 if(next==='choice'||next==='result')$(next).querySelector('h2').focus({preventScroll:true})
 if(next==='pause')$('continue').focus({preventScroll:true})
 if(next==='play'){if(document.activeElement instanceof HTMLElement)document.activeElement.blur();paint();wake()}
}
function paint(){
 const t=film.currentTime
 const line=subtitles?lines[part].find(a=>t>=a[0]&&t<a[1]):null
 const str=line?line[2]:''
 if(str!==cc.textContent)cc.textContent=str
 const mark=part==='mensaje'&&titles.find(a=>t>=a[0]&&t<a[1])
 if(mark!==lastMark){
  lastMark=mark;place.replaceChildren();place.className=''
  if(mark){
   const [, ,where,detail]=mark
   if(where){const h=document.createElement('strong');h.textContent=where;if(where==='MARTE')h.className='cold';place.append(h,document.createTextNode(detail))}
   else{const row=document.createElement('div'),dot=document.createElement('span');dot.textContent=detail==='Grabando'?'●':'✓';row.append(dot,document.createTextNode(detail));place.append(row);place.className='badge'}
  }
 }
 if(mark){const d=mark[2] ? .25 : .12;place.style.opacity=String(Math.min(1,(t-mark[0])/d,(mark[1]-t)/d))}
 $('progress').value=film.duration?t/film.duration:0
}
function tick(){if(state==='play')paint();requestAnimationFrame(tick)}
function pause(error=false){
 if(state!=='play')return
 failed=error
 $('pauseText').textContent=error?'No se pudo cargar el video':'En pausa'
 $('continue').lastChild.nodeValue=error?'Reintentar':'Continuar'
 display('pause')
}
async function play(segment,fromStart=true){
 const id=++request
 const source='media/'+segment+'.mp4'
 part=segment;failed=false
 if(fromStart){
  if(film.getAttribute('src')!==source||film.error){film.src=source;film.load()}
  else film.currentTime=0
 }
 display('play');notifyWait(true)
 try{await film.play();if(id===request)notifyWait(false)}
 catch(e){if(id===request&&state==='play')pause(e.name!=='NotAllowedError')}
}
function choose(k){if(state==='choice')play(k)}
function goChoice(){request++;display('choice')}
function home(){request++;display('home');$('start').focus({preventScroll:true})}
function toggleCC(){
 $('subs').setAttribute('aria-pressed',String(subtitles))
 $('subs').title=subtitles?'Ocultar subtítulos':'Mostrar subtítulos en español'
 if(state==='play')paint()
}
film.addEventListener('ended',()=>{
 if(state!=='play')return
 if(part==='mensaje'){goChoice();return}
 done.add(part);save()
 $('epilogue').textContent='Final '+(part==='papa'?'01':'02')+' / 02'
 $('titleEnd').textContent=endings[part][1]
 display('result')
})
film.addEventListener('waiting',()=>notifyWait(true))
film.addEventListener('playing',()=>notifyWait(false))
film.addEventListener('error',()=>pause(true))
film.addEventListener('pause',()=>{if(!film.ended&&state==='play'&&film.paused&&film.readyState>=2)pause()})
film.addEventListener('click',()=>{if(state==='play')pause()})
$('start').onclick=$('replay').onclick=()=>play('mensaje')
$('again').onclick=$('chooseAgain').onclick=goChoice
$('speaker').onclick=()=>choose('papa')
$('crowd').onclick=()=>choose('salon')
$('hold').onclick=()=>pause()
$('continue').onclick=()=>play(part,failed)
$('menu').onclick=home
$('audio').onclick=()=>{
 film.muted=!film.muted
 icon('audio',film.muted?'silent':'sound',film.muted?'Activar sonido':'Silenciar')
}
$('subs').onclick=()=>{subtitles=!subtitles;save();toggleCC()}
$('share').onclick=async()=>{
 const url=location.href.split(/[?#]/)[0]
 try{
  if(navigator.share){await navigator.share({title:'Tu parte · Blong Games',text:'¿Cómo terminarías la historia de Emma?',url});return}
  await navigator.clipboard.writeText(url);flash('Enlace copiado')
 }catch(e){if(e.name!=='AbortError')window.prompt('Copiá el enlace para compartir el juego',url)}
}
const full=()=>!!(document.fullscreenElement||document.webkitFullscreenElement)
const onFull=()=>icon('expand',full()?'small':'full',full()?'Salir de pantalla completa':'Pantalla completa')
$('expand').onclick=async()=>{
 try{if(full())await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
 else await (app.requestFullscreen||app.webkitRequestFullscreen).call(app)}
 catch{flash('Pantalla completa no disponible')}
}
document.addEventListener('fullscreenchange',onFull)
document.addEventListener('webkitfullscreenchange',onFull)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')pause()})
document.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||e.repeat)return
 if(state==='play')wake()
 if(e.code==='Space'&&!e.target.closest('button')){
  e.preventDefault()
  if(state==='play')pause();else if(state==='pause')$('continue').click();else if(state==='home')$('start').click()
 }
 if(state==='choice'){if(e.key==='1')choose('papa');if(e.key==='2')choose('salon')}
 if(e.key==='Escape'&&!full()){if(state==='play')pause();else if(state==='pause')$('continue').click();else if(state!=='home')home()}
 if(e.key.toLowerCase()==='m')$('audio').click()
 if(e.key.toLowerCase()==='c')$('subs').click()
})
app.addEventListener('pointermove',()=>{if(state==='play')wake()})
app.addEventListener('pointerdown',()=>{if(state==='play')wake()})
for(const b of document.querySelectorAll('#tools button')){b.title=b.getAttribute('aria-label');b.addEventListener('pointerup',()=>setTimeout(()=>b.blur(),0))}
toggleCC();onFull();display('home');tick()
})()

