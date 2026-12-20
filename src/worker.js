const SUPABASE_URL = "https://blttlxjevcbxwhdvgmnz.supabase.co";
const AI_MODEL = "@cf/zai-org/glm-4.7-flash";
const DAILY_LIMIT = 20;
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"}});}
async function handleAI(request,env,url){
  if(request.method!=="POST")return json({error:"Method not allowed."},405);
  const origin=request.headers.get("Origin");if(origin&&origin!==url.origin)return json({error:"Request origin not allowed."},403);
  if(!env.AI||typeof env.AI.run!=="function")return json({error:"GRIN AI is not enabled on this deployment yet."},503);
  const contentLength=Number(request.headers.get("Content-Length")||0);if(contentLength>50000)return json({error:"That request is too large. Keep each message under 3,000 characters."},413);
  const authorization=request.headers.get("Authorization")||"",apiKey=request.headers.get("apikey")||"";
  if(!authorization.startsWith("Bearer ")||!apiKey)return json({error:"Please sign in to use GRIN AI."},401);
  let body;try{body=await request.json();}catch{return json({error:"Please send a valid message."},400);}
  const input=Array.isArray(body?.messages)?body.messages:[];
  if(!input.length||input.length>12)return json({error:"Send between 1 and 12 conversation messages."},400);
  const messages=[];
  for(const item of input){if(!item||!["user","assistant"].includes(item.role)||typeof item.content!=="string")return json({error:"Invalid conversation message."},400);const content=item.content.trim();if(!content||content.length>3000)return json({error:"Each message must contain 1–3,000 characters."},400);messages.push({role:item.role,content});}
  if(messages[messages.length-1].role!=="user")return json({error:"Send a new user message to continue."},400);
  const quotaResponse=await fetch(SUPABASE_URL+"/rest/v1/rpc/grin_consume_ai_quota",{method:"POST",headers:{"Authorization":authorization,"apikey":apiKey,"Content-Type":"application/json"},body:JSON.stringify({p_daily_limit:DAILY_LIMIT})});
  if(!quotaResponse.ok){if(quotaResponse.status===401||quotaResponse.status===403)return json({error:"Your GRIN session has expired. Sign in again to continue."},401);return json({error:"GRIN could not check your daily AI allowance. Please try again."},503);}
  const quotaData=await quotaResponse.json(),quota=Array.isArray(quotaData)?quotaData[0]:quotaData;
  if(!quota?.allowed)return json({error:"You've used your 20 GRIN AI requests for today. Your allowance resets at midnight UTC.",remaining:0,resetAt:quota?.reset_at},429);
  try{
    const result=await env.AI.run(AI_MODEL,{chat_template_kwargs:{enable_thinking:false},messages:[{role:"system",content:"You are GRIN AI, the friendly, creative assistant inside the GRIN social app. Be helpful, warm, concise, inclusive and practical. Help users write captions, brainstorm posts and memes, improve messages, and answer general questions. Do not claim to have accessed GRIN accounts, private chats, profiles or posts. Only use content the user includes in their prompt. Never ask for passwords, authentication codes or payment details. If a request is unsafe, refuse briefly and offer a safer direction. Use clear plain text; do not invent facts."},...messages],max_completion_tokens:512,temperature:0.7});
    const rawReply=result?.response??result?.choices?.[0]?.message?.content??result?.result?.response??result?.result?.choices?.[0]?.message?.content??"";
    const reply=Array.isArray(rawReply)?rawReply.map(part=>typeof part==="string"?part:part?.text||"").join(""):rawReply;
    if(typeof reply!=="string"||!reply.trim())throw new Error("Workers AI returned no text. Response keys: "+Object.keys(result||{}).join(","));
    return json({reply:reply.trim(),remaining:quota.remaining,resetAt:quota.reset_at});
  }catch(error){
    const detail=String(error?.message||error||"Unknown Workers AI error");
    console.error("GRIN AI request failed:",detail);
    try{await fetch(SUPABASE_URL+"/rest/v1/rpc/grin_refund_ai_quota",{method:"POST",headers:{"Authorization":authorization,"apikey":apiKey,"Content-Type":"application/json"},body:"{}"});}catch(refundError){console.error("GRIN AI quota refund failed:",String(refundError));}
    if(/quota|neuron|daily limit|billing|rate limit|too many requests/i.test(detail))return json({error:"GRIN AI has reached its shared free daily allowance. It will be available again after Cloudflare's daily reset."},429);
    return json({error:"GRIN AI is temporarily unavailable. Your failed request has not used up your daily allowance. Please try again shortly."},503);
  }
}

async function handleAIImage(request,env,url){
  if(request.method!=="POST")return json({error:"Method not allowed."},405);
  const origin=request.headers.get("Origin");if(origin&&origin!==url.origin)return json({error:"Request origin not allowed."},403);
  if(!env.AI||typeof env.AI.run!=="function")return json({error:"GRIN image creation is not enabled on this deployment yet."},503);
  const contentLength=Number(request.headers.get("Content-Length")||0);if(contentLength>12000)return json({error:"That image prompt is too large."},413);
  const authorization=request.headers.get("Authorization")||"",apiKey=request.headers.get("apikey")||"";
  if(!authorization.startsWith("Bearer ")||!apiKey)return json({error:"Please sign in to create images."},401);
  let body;try{body=await request.json();}catch{return json({error:"Please send a valid image prompt."},400);}
  const prompt=String(body?.prompt||"").trim();
  if(!prompt||prompt.length>1800)return json({error:"Describe your image in 1–1,800 characters."},400);
  const quotaResponse=await fetch(SUPABASE_URL+"/rest/v1/rpc/grin_consume_ai_quota",{method:"POST",headers:{"Authorization":authorization,"apikey":apiKey,"Content-Type":"application/json"},body:JSON.stringify({p_daily_limit:DAILY_LIMIT})});
  if(!quotaResponse.ok){if(quotaResponse.status===401||quotaResponse.status===403)return json({error:"Your GRIN session has expired. Sign in again to continue."},401);return json({error:"GRIN could not check your daily AI allowance. Please try again."},503);}
  const quotaData=await quotaResponse.json(),quota=Array.isArray(quotaData)?quotaData[0]:quotaData;
  if(!quota?.allowed)return json({error:"You've used your 20 GRIN AI requests for today. Your allowance resets at midnight UTC.",remaining:0,resetAt:quota?.reset_at},429);
  try{
    const result=await env.AI.run("@cf/black-forest-labs/flux-1-schnell",{prompt,steps:4,seed:Math.floor(Math.random()*2147483647)});
    if(typeof result?.image!=="string"||!result.image)throw new Error("FLUX returned no image data. Response keys: "+Object.keys(result||{}).join(","));
    return json({image:"data:image/jpeg;charset=utf-8;base64,"+result.image,remaining:quota.remaining,resetAt:quota.reset_at});
  }catch(error){
    const detail=String(error?.message||error||"Unknown image generation error");
    console.error("GRIN image generation failed:",detail);
    try{await fetch(SUPABASE_URL+"/rest/v1/rpc/grin_refund_ai_quota",{method:"POST",headers:{"Authorization":authorization,"apikey":apiKey,"Content-Type":"application/json"},body:"{}"});}catch(refundError){console.error("GRIN image quota refund failed:",String(refundError));}
    if(/quota|neuron|daily limit|billing|rate limit|too many requests/i.test(detail))return json({error:"GRIN's shared image-generation allowance is busy or exhausted. Please try again later."},429);
    return json({error:"GRIN could not create that image just now. Your failed request has not used up your daily allowance. Please try again."},503);
  }
}
export default {async fetch(request,env){const url=new URL(request.url);if(url.pathname==="/api/ai/chat")return handleAI(request,env,url);if(url.pathname==="/api/ai/image")return handleAIImage(request,env,url);const lastSegment=url.pathname.split("/").pop()||"";const isPageRequest=request.method==="GET"&&(request.mode==="navigate"||url.pathname==="/"||!lastSegment.includes("."));if(isPageRequest){url.pathname="/index.html";return env.ASSETS.fetch(new Request(url.toString(),{headers:request.headers}));}return env.ASSETS.fetch(request);}};
