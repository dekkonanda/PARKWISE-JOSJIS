import { db, send, body, adminAuthorized } from "./_lib.js";
export default async function handler(req,res){
 if(req.method!=="POST")return send(res,405,{error:"Method not allowed"});
 if(!await adminAuthorized(req))return send(res,403,{error:"Akses admin ditolak"});
 try{const b=await body(req);if(!["open","close"].includes(b.action))return send(res,400,{error:"Perintah tidak valid"});
 const {error}=await db().from("servo_commands").insert({action:b.action,status:"pending"});if(error)throw error;return send(res,200,{ok:true});}
 catch(e){return send(res,500,{error:e.message});}
}
