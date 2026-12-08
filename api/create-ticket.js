import { db, send, body } from "./_lib.js";
export default async function handler(req,res){
 if(req.method!=="POST") return send(res,405,{error:"Method not allowed"});
 try { const b=await body(req); if(!["A1","A2","A3"].includes(b.slot_code)) return send(res,400,{error:"Slot tidak valid"});
 const {data,error}=await db().rpc("create_parking_ticket",{p_slot_code:b.slot_code});
 if(error) throw error; return send(res,200,{ticket:data});
 } catch(e){return send(res,409,{error:e.message});}
}
