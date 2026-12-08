import { db, send } from "./_lib.js";
export default async function handler(req,res){
 if(req.method!=="GET") return send(res,405,{error:"Method not allowed"});
 try { const code=String(req.query.code||""); if(!code) return send(res,400,{error:"Kode tiket diperlukan"});
 const {data,error}=await db().from("parking_tickets").select("ticket_code,slot_code,status,created_at").eq("ticket_code",code).maybeSingle();
 if(error) throw error; if(!data) return send(res,404,{error:"Tiket tidak ditemukan"});
 return send(res,200,{ticket:data});
 }catch(e){return send(res,500,{error:e.message});}
}
