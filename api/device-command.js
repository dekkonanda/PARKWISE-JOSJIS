import { db, send, deviceAuthorized } from "./_lib.js";
export default async function handler(req,res){
 if(req.method!=="GET") return send(res,405,{error:"Method not allowed"});
 if(!deviceAuthorized(req)) return send(res,401,{error:"Device unauthorized"});
 try{
  const client=db(); const {data,error}=await client.from("servo_commands").select("id,action").eq("status","pending").order("created_at").limit(1).maybeSingle();
  if(error) throw error;
  if(!data) return send(res,200,{command:null});
  const {error:updateError}=await client.from("servo_commands").update({status:"processing"}).eq("id",data.id);
  if(updateError) throw updateError;
  return send(res,200,{command:{id:data.id,action:data.action}});
 }catch(e){return send(res,500,{error:e.message});}
}
