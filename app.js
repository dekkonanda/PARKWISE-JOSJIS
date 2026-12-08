const $=s=>document.querySelector(s);
let slots=[], selected=null;
const labels={free:"KOSONG",reserved:"DIPESAN",occupied:"TERISI",maintenance:"PERAWATAN"};
async function loadSlots(){
 try{
  const r=await fetch("/api/status");if(!r.ok)throw Error("API belum siap");const d=await r.json();slots=d.slots||[];
  $("#connectionText").textContent="Sistem terhubung · diperbarui otomatis";
  renderSlots();
 }catch(e){$("#connectionText").textContent="Belum terhubung ke database";$("#notice").textContent="Periksa konfigurasi Supabase dan deployment Vercel."}
}
function renderSlots(){
 const grid=$("#slotGrid");grid.innerHTML="";
 ["A1","A2","A3"].forEach(code=>{
  const s=slots.find(x=>x.slot_code===code)||{status:"offline",sensor_ok:false};
  const usable=s.status==="free"&&s.sensor_ok!==false;
  const card=document.createElement("article");card.className=`slot-card ${usable?"clickable":""} ${selected===code?"selected":""}`;
  card.innerHTML=`<div class="slot-top"><span class="slot-name">${code}</span><span class="status-chip status-${s.status||"offline"}">${labels[s.status]||"OFFLINE"}</span></div><div class="slot-illustration">${s.status==="occupied"?"🚘":s.status==="reserved"?"🔒":usable?"🅿️":"⚙️"}</div><div class="slot-bottom"><span>${s.sensor_ok===false?"Sensor tidak aktif":"Sensor ultrasonik"}</span><span>${s.distance_cm==null?"—":Number(s.distance_cm).toFixed(0)+" cm"}</span></div>`;
  if(usable)card.addEventListener("click",()=>{selected=code;$("#selectionTitle").textContent=`Slot ${code} dipilih`;$("#selectionDesc").textContent="Tekan ENTER untuk membuat tiket parkir.";$("#enterBtn").disabled=false;renderSlots()});
  grid.appendChild(card);
 });
 if(selected&&!slots.some(s=>s.slot_code===selected&&s.status==="free"&&s.sensor_ok!==false)){selected=null;$("#enterBtn").disabled=true;$("#selectionTitle").textContent="Slot tidak lagi tersedia";$("#selectionDesc").textContent="Silakan pilih slot hijau yang lain."}
}
$("#enterBtn").addEventListener("click",async()=>{
 if(!selected)return;const code=selected;$("#enterBtn").disabled=true;$("#notice").textContent="Membuat tiket parkir...";
 try{const r=await fetch("/api/create-ticket",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({slot_code:code})});const d=await r.json();if(!r.ok)throw Error(d.error||"Gagal membuat tiket");
 const t=d.ticket;const ticket=t.ticket_code||t.code||t;const url=`${location.origin}/ticket?code=${encodeURIComponent(ticket)}`;
 $("#ticketResult").classList.remove("hidden");$("#ticketResult").innerHTML=`<img alt="QR tiket parkir" src="https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(url)}"><div><span class="eyebrow">TIKET BERHASIL DIBUAT</span><h3>Slot ${code} berhasil dipesan</h3><p>Kode tiket: <b>${ticket}</b></p><p>Scan QR dengan HP untuk membuka navigasi.</p><a class="btn btn-primary" href="${url}">Buka navigasi →</a></div>`;
 $("#notice").textContent="";selected=null;await loadSlots();
 }catch(e){$("#notice").textContent=e.message;$("#enterBtn").disabled=false}
});
loadSlots();setInterval(loadSlots,3000);
