import { db, send, body, deviceAuthorized } from "./_lib.js";
export default async function handler(req,res){
 if(req.method!=="POST") return send(res,405,{error:"Method not allowed"});
 if(!deviceAuthorized(req)) return send(res,401,{error:"Device unauthorized"});
 try{const b=await body(req);const {error}=await db().from("servo_commands").update({status:b.ok?"done":"failed"}).eq("id",b.id);if(error)throw error;return send(res,200,{ok:true});}
 catch(e){return send(res,500,{error:e.message});}
}
