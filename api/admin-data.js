import { db, send, adminAuthorized } from "./_lib.js";
export default async function handler(req,res){
 if(req.method!=="GET") return send(res,405,{error:"Method not allowed"});
 if(!await adminAuthorized(req)) return send(res,403,{error:"Akses admin ditolak"});
 try{const client=db();const [s,t]=await Promise.all([client.from("parking_slots").select("*").order("slot_code"),client.from("parking_tickets").select("*").order("created_at",{ascending:false}).limit(20)]);
 if(s.error)throw s.error;if(t.error)throw t.error;return send(res,200,{slots:s.data,tickets:t.data});}
 catch(e){return send(res,500,{error:e.message});}
}
