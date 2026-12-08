(async()=>{
 const cfg=await fetch("/api/public-config").then(r=>r.json());const sb=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);
 const {data:{session}}=await sb.auth.getSession();if(!session){location.href="/admin-login";return}
 const headers={"Authorization":`Bearer ${session.access_token}`,"Content-Type":"application/json"};
 async function load(){
  const r=await fetch("/api/admin-data",{headers});if(!r.ok){document.querySelector("#adminMessage").textContent="Sesi admin tidak valid.";return}
  const d=await r.json();const counts={free:0,reserved:0,occupied:0,maintenance:0};d.slots.forEach(s=>counts[s.status]=(counts[s.status]||0)+1);
  document.querySelector("#adminStats").innerHTML=[["Kosong",counts.free],["Dipesan",counts.reserved],["Terisi",counts.occupied],["Perawatan",counts.maintenance]].map(x=>`<div class="stat-card"><span>${x[0]}</span><strong>${x[1]}</strong></div>`).join("");
  document.querySelector("#adminSlots").innerHTML=d.slots.map(s=>`<div class="admin-slot-row"><b>${s.slot_code}</b><span>${s.status.toUpperCase()}</span><span>${s.sensor_ok?"Sensor aktif":"Sensor bermasalah"}</span><span>${s.distance_cm??"—"} cm</span></div>`).join("");
  document.querySelector("#manualControls").innerHTML=d.slots.map(s=>`<article><b>${s.slot_code}</b><select id="sel-${s.slot_code}"><option value="free">Kosong</option><option value="reserved">Dipesan</option><option value="occupied">Terisi</option><option value="maintenance">Perawatan</option></select><button class="btn btn-light" data-slot="${s.slot_code}">Simpan status</button></article>`).join("");
  d.slots.forEach(s=>document.querySelector(`#sel-${s.slot_code}`).value=s.status);
  document.querySelectorAll("[data-slot]").forEach(btn=>btn.addEventListener("click",async()=>{const slot=btn.dataset.slot;const status=document.querySelector(`#sel-${slot}`).value;const resp=await fetch("/api/admin-slot",{method:"POST",headers,body:JSON.stringify({slot_code:slot,status})});document.querySelector("#adminMessage").textContent=resp.ok?"Status slot diperbarui.":"Gagal memperbarui status.";load()}));
 }
 document.querySelector("#refreshAdmin").addEventListener("click",load);
 document.querySelector("#logoutBtn").addEventListener("click",async()=>{await sb.auth.signOut();location.href="/admin-login"});
 await load();setInterval(load,5000);
})();
