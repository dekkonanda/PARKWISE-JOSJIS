import { db, send } from "./_lib.js";
export default async function handler(req,res){
 if(req.method!=="GET") return send(res,405,{error:"Method not allowed"});
 try { const {data,error}=await db().from("parking_slots").select("slot_code,status,distance_cm,sensor_ok,updated_at").order("slot_code");
 if(error) throw error; return send(res,200,{slots:data,server_time:new Date().toISOString()}); }
 catch(e){return send(res,500,{error:e.message});}
}
