"use strict";
const MONTHS = ["Diciembre 2026","Enero 2027","Febrero 2027","Marzo 2027","Abril 2027","Mayo 2027","Junio 2027","Julio 2027","Agosto 2027"];
const PEOPLE = [{id:"rexus",name:"Rexus",img:"assets/rexus.png"},{id:"daikeru",name:"Daikeru",img:"assets/daikeru.png"}];
const AMOUNTS = MONTHS.map((_,i)=>i<4?75000:65000);
const GOAL = AMOUNTS.reduce((a,b)=>a+b,0);
const STORAGE_KEY = "camino-pawstral-2027-v1";
const SESSION_KEY = "camino-pawstral-auth-v1";
const config=window.PAWSTRAL_CONFIG||{};
const shared=Boolean(config.url&&config.key);
const endpoint=(config.url||"").replace(/\/$/,"");
const $=id=>document.getElementById(id);
const money=n=>"$"+n.toLocaleString("es-CL");
const empty=()=>Object.fromEntries(PEOPLE.map(p=>[p.id,Array(9).fill(false)]));
let state=empty(), session=null, busy=false, ready=!shared;
const checkboxId=(person,i)=>"check-"+person+"-"+i;
function validate(data){return data&&PEOPLE.every(p=>Array.isArray(data[p.id])&&data[p.id].length===9&&data[p.id].every(v=>typeof v==="boolean"))}
function readLocal(){try{const data=JSON.parse(localStorage.getItem(STORAGE_KEY));if(validate(data))state=data;return true}catch{return false}}
function saveLocal(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));return true}catch{return false}}
function setSync(text){$("syncInfo").textContent=text;}
function sum(person,start=0,end=9){return state[person].slice(start,end).reduce((n,v,i)=>n+(v?AMOUNTS[start+i]:0),0)}
function setBar(id,value){$(id).style.width=Math.max(0,Math.min(100,value))+"%";}
function createUI(){
 $("profiles").innerHTML=PEOPLE.map(p=>`<article class="panel profile"><div class="profile-top"><img class="avatar" src="${p.img}" alt=""><div><h2>${p.name}</h2><strong id="${p.id}Sum">$0</strong><span class="muted">de $625.000</span></div></div><div class="bar"><i id="${p.id}Bar"></i></div><div class="muted" id="${p.id}Progress">0% · Faltan $625.000</div><div class="split"><div><span>Entrada · Marzo</span><b id="${p.id}Entry">$0 / $300.000</b></div><div><span>Hotel · Agosto</span><b id="${p.id}Hotel">$0 / $325.000</b></div></div></article>`).join("");
 $("months").innerHTML=MONTHS.map((label,i)=>`<tr class="${i===4?"hotel-start":""}"><th scope="row">${label}</th><td><span class="stage ${i>=4?"hotel":""}">${i<4?"Entrada":"Hotel"}</span></td><td>${money(AMOUNTS[i])}</td>${PEOPLE.map(p=>`<td><label class="check"><input type="checkbox" id="${checkboxId(p.id,i)}" aria-label="${p.name}, ${label}" data-person="${p.id}" data-month="${i}"><span id="status-${p.id}-${i}">Pendiente</span></label></td>`).join("")}</tr>`).join("");
 $("months").addEventListener("change",ev=>{const x=ev.target;if(x.matches("input[data-person]"))setChecked(x.dataset.person,Number(x.dataset.month),x.checked)});
}
function render(){
 let total=0,count=0;
 PEOPLE.forEach(p=>{const saved=sum(p.id);let percent=Math.round(saved/GOAL*100);total+=saved;count+=state[p.id].filter(Boolean).length;$(p.id+"Sum").textContent=money(saved);setBar(p.id+"Bar",percent);$(p.id+"Progress").textContent=percent+"% · Faltan "+money(GOAL-saved);$(p.id+"Entry").textContent=money(sum(p.id,0,4))+" / $300.000";$(p.id+"Hotel").textContent=money(sum(p.id,4,9))+" / $325.000";$(p.id==="rexus"?"rexFoot":"daiFoot").textContent=money(saved);state[p.id].forEach((v,i)=>{const c=$(checkboxId(p.id,i));c.checked=v;c.disabled=!ready||busy;$("status-"+p.id+"-"+i).textContent=v?"Ahorrado":"Pendiente"})});
 $("total").textContent=money(total);const percent=Math.round(total/(GOAL*2)*100);$("totalPercent").textContent=percent+"%";setBar("totalBar",percent);$("totalRemaining").textContent="Faltan "+money(GOAL*2-total);$("paidCount").textContent=count+" de 18 cuotas";
 $("login").hidden=!shared||!!session;$("refresh").hidden=!shared||!session;$("logout").hidden=!shared||!session;$("importLabel").hidden=shared;$("export").disabled=!ready||busy;
}
function storeSession(s){session=s;try{s?localStorage.setItem(SESSION_KEY,JSON.stringify(s)):localStorage.removeItem(SESSION_KEY)}catch{}}
async function tokenRequest(grant,body){const r=await fetch(endpoint+"/auth/v1/token?grant_type="+grant,{method:"POST",headers:{"apikey":config.key,"Content-Type":"application/json"},body:JSON.stringify(body)});if(!r.ok)throw Error("No se pudo iniciar o renovar la sesión.");return r.json()}
async function refreshToken(force=false){if(!session)throw Error("Inicia sesión primero.");if(!force&&Number(session.expires_at||0)*1000>Date.now()+60000)return;storeSession(await tokenRequest("refresh_token",{refresh_token:session.refresh_token}));}
async function api(path,options={},retry=true){await refreshToken();const r=await fetch(endpoint+"/rest/v1/"+path,{...options,headers:{"apikey":config.key,"Authorization":"Bearer "+session.access_token,"Content-Type":"application/json",...(options.headers||{})}});if(r.status===401&&retry){await refreshToken(true);return api(path,options,false)}if(!r.ok)throw Error("No se pudo acceder a la base de datos ("+r.status+"). Revisa permisos o conexión.");return r}
async function retrieve(){const member=await api("pawstral_members?select=user_id");if(!(await member.json()).length)throw Error("Esta cuenta no está autorizada para la bitácora.");const r=await api("pawstral_contributions?select=person,month,checked");const rows=await r.json();const fresh=empty();for(const row of rows){if(Object.hasOwn(fresh,row.person)&&Number.isInteger(row.month)&&row.month>=0&&row.month<9)fresh[row.person][row.month]=row.checked===true}state=fresh;ready=true;setSync("Guardado compartido conectado · Datos sincronizados.");}
async function sync(){if(!session||busy)return;busy=true;render();try{await retrieve()}catch(e){setSync("Sin conexión a la base de datos. "+e.message)}finally{busy=false;render()}}
async function setChecked(person,month,value){if(!ready||busy)return;const old=state[person][month];state[person][month]=value;
 if(!shared){if(!saveLocal()){state[person][month]=old;setSync("No se pudo guardar. Habilita el almacenamiento del navegador.");}else setSync("Guardado en este navegador · Cambios conservados.");render();return}
 busy=true;render();
 try{await api("pawstral_contributions?on_conflict=person,month",{method:"POST",headers:{"Prefer":"resolution=merge-duplicates,return=minimal"},body:JSON.stringify({person,month,checked:value})});setSync("Cuota guardada en la base de datos compartida.");}
 catch(e){state[person][month]=old;setSync(e.message+" Vuelve a intentarlo.");}finally{busy=false;render()}
}
$("login").addEventListener("submit",async ev=>{ev.preventDefault();if(busy)return;busy=true;const button=$("login").querySelector("button");button.disabled=true;try{storeSession(await tokenRequest("password",{email:$("email").value.trim(),password:$("password").value}));$("password").value="";await retrieve()}catch(e){storeSession(null);ready=false;state=empty();setSync(e.message)}finally{busy=false;button.disabled=false;render()}});
$("refresh").addEventListener("click",sync);$("logout").addEventListener("click",async()=>{if(busy)return;try{await fetch(endpoint+"/auth/v1/logout",{method:"POST",headers:{"apikey":config.key,"Authorization":"Bearer "+session.access_token}})}catch{}storeSession(null);state=empty();ready=false;setSync("Sesión cerrada. Inicia sesión para ver la bitácora compartida.");render()});
$("export").addEventListener("click",()=>{const blob=new Blob([JSON.stringify({version:1,plan:"pawstral-2027",contributions:state},null,2)],{type:"application/json"});const link=document.createElement("a");link.href=URL.createObjectURL(blob);link.download="Camino_Pawstral_respaldo.json";link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)});
$("import").addEventListener("change",async ev=>{const f=ev.target.files[0];if(!f||shared)return;try{const data=JSON.parse(await f.text());if(data.plan!=="pawstral-2027"||!validate(data.contributions))throw Error("El archivo no corresponde a este plan.");if(confirm("¿Reemplazar las marcas de este navegador con el respaldo?")){const old=state;state=data.contributions;if(!saveLocal()){state=old;throw Error("No se pudo guardar el respaldo.")}setSync("Respaldo restaurado y guardado.");render()}}catch(e){setSync(e.message)}finally{ev.target.value=""}});
createUI();
if(shared){try{session=JSON.parse(localStorage.getItem(SESSION_KEY));if(!session?.access_token||!session?.refresh_token)session=null}catch{}setSync(session?"Conectando a la base de datos…":"Modo compartido · Inicia sesión para consultar y marcar las cuotas.");render();if(session)sync();setInterval(()=>{if(!document.hidden)sync()},20000)}else{const ok=readLocal();setSync(ok?"Modo local · Las cuotas se conservan al cerrar y abrir este navegador. Para sincronizar ambos dispositivos, configura Supabase.":"No se pudo leer el almacenamiento local.");render()}
