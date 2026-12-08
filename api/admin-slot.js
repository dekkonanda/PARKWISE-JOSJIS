import { db, send, body, adminAuthorized } from "./_lib.js";
export default async function handler(req,res){
 if(req.method!=="POST")return send(res,405,{error:"Method not allowed"});
 if(!await adminAuthorized(req))return send(res,403,{error:"Akses admin ditolak"});
 try{const b=await body(req);if(!["A1","A2","A3"].includes(b.slot_code)||!["free","reserved","occupied","maintenance"].includes(b.status))return send(res,400,{error:"Input tidak valid"});
 const {error}=await db().from("parking_slots").update({status:b.status,updated_at:new Date().toISOString()}).eq("slot_code",b.slot_code);if(error)throw error;
 return send(res,200,{ok:true});}catch(e){return send(res,500,{error:e.message});}
}
