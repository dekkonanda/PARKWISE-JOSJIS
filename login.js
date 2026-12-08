(async()=>{
 const cfg=await fetch("/api/public-config").then(r=>r.json());
 const sb=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);
 document.querySelector("#loginForm").addEventListener("submit",async e=>{
  e.preventDefault();const msg=document.querySelector("#loginMessage");msg.textContent="Memeriksa akun...";
  const {data,error}=await sb.auth.signInWithPassword({email:document.querySelector("#email").value,password:document.querySelector("#password").value});
  if(error){msg.textContent="Login gagal. Periksa email dan password.";return}
  const check=await fetch("/api/admin-data",{headers:{Authorization:`Bearer ${data.session.access_token}`}});
  if(!check.ok){await sb.auth.signOut();msg.textContent="Akun ini tidak terdaftar sebagai admin PARKWISE.";return}
  location.href="/admin";
 });
})();
