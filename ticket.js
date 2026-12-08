const $=s=>document.querySelector(s);
const params=new URLSearchParams(location.search),code=params.get("code");
let voiceOn=true,lastText="",ticket=null;
const routeData={
 A1:{path:"M55 350 L645 350 L645 72 L550 72",text:"Dari gerbang, ikuti jalur utama ke depan. Lanjutkan mengikuti jalur biru, kemudian arahkan kendaraan ke slot A1.",short:"Ikuti jalur utama, lalu masuk ke area slot A1."},
 A2:{path:"M55 350 L645 350 L645 168 L550 168",text:"Dari gerbang, ikuti jalur utama ke depan. Tetap pada jalur biru, lalu arahkan kendaraan ke slot A2.",short:"Ikuti jalur utama, lalu masuk ke area slot A2."},
 A3:{path:"M55 350 L645 350 L645 264 L550 264",text:"Dari gerbang, ikuti jalur utama ke depan. Lanjutkan hingga area parkir, kemudian arahkan kendaraan ke slot A3.",short:"Ikuti jalur utama hingga slot A3."}
};
function say(text){
 lastText=text;if(!voiceOn||!("speechSynthesis"in window))return;
 speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang="id-ID";u.rate=Number($("#voiceRate").value||.9);u.pitch=1.05;u.volume=1;
 const voices=speechSynthesis.getVoices();const idVoices=voices.filter(v=>v.lang.toLowerCase().startsWith("id"));
 const female=idVoices.find(v=>/female|perempuan| wanita|gadis/i.test(v.name));
 if(female)u.voice=female;else if(idVoices[0])u.voice=idVoices[0];
 speechSynthesis.speak(u);
}
async function init(){
 if(!code){$("#ticketSub").textContent="Kode tiket tidak ditemukan.";return}
 try{const r=await fetch(`/api/ticket?code=${encodeURIComponent(code)}`);const d=await r.json();if(!r.ok)throw Error(d.error);ticket=d.ticket;
 const slot=ticket.slot_code;$("#destinationTitle").textContent=`Slot ${slot}`;$("#targetSlot").textContent=slot;$("#ticketCode").textContent=`Kode tiket: ${ticket.ticket_code}`;
 const route=routeData[slot];$("#routeLine").setAttribute("d",route.path);document.querySelectorAll(".parking-bay").forEach(x=>x.classList.toggle("active",x.id===`bay${slot}`));
 $("#instruction").textContent=route.short;lastText=route.text;
 say(`Tiket parkir berhasil dibuka. Tujuan parkir kamu adalah ${slot}. ${route.text}`);
 pollStatus();
 }catch(e){$("#ticketSub").textContent=e.message}
}
async function pollStatus(){
 try{const r=await fetch("/api/status");const d=await r.json();const s=d.slots.find(x=>x.slot_code===ticket.slot_code);
 if(s?.status==="occupied"){$("#arrivalStatus").textContent=`Kendaraan terdeteksi di ${ticket.slot_code}. Parkir kamu sudah tercatat. Terima kasih!`;say(`Kendaraan berhasil terdeteksi. Parkir kamu di ${ticket.slot_code} sudah tercatat. Terima kasih!`)}
 else if(s?.status==="free")$("#arrivalStatus").textContent="Slot masih kosong. Silakan ikuti jalur menuju lokasi parkir.";
 else $("#arrivalStatus").textContent=`Status slot ${ticket.slot_code}: ${s?.status||"menunggu sensor"}.`;
 }catch{}
}
$("#repeatVoice").addEventListener("click",()=>say(lastText));
$("#voiceToggle").addEventListener("click",()=>{voiceOn=!voiceOn;$("#voiceToggle").textContent=`Suara: ${voiceOn?"ON":"OFF"}`;if(!voiceOn)speechSynthesis.cancel();else say(lastText)});
$("#voiceRate").addEventListener("input",()=>{});
init();setInterval(()=>{if(ticket)pollStatus()},3500);
