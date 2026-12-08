import { db, send, body, deviceAuthorized } from "./_lib.js";
export default async function handler(req,res){
 if(req.method!=="POST") return send(res,405,{error:"Method not allowed"});
 if(!deviceAuthorized(req)) return send(res,401,{error:"Device unauthorized"});
 try {
  const b=await body(req); const allowed=["A1","A2","A3"];
  if(!Array.isArray(b.readings)) return send(res,400,{error:"readings harus berupa array"});
  const client=db();
  for(const r of b.readings){
   if(!allowed.includes(r.slot_code)) continue;
   const valid=Number.isFinite(Number(r.distance_cm)) && Number(r.distance_cm)>1 && Number(r.distance_cm)<400;
   const {error}=await client.rpc("apply_sensor_reading",{p_slot_code:r.slot_code,p_distance_cm:valid?Number(r.distance_cm):null,p_sensor_ok:valid});
   if(error) throw error;
  }
  return send(res,200,{ok:true});
 }catch(e){return send(res,500,{error:e.message});}
}
