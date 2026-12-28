const headers={'Content-Type':'application/json','Cache-Control':'no-store'};
export async function onRequestPost({request,env}){
 if(!env.OPENAI_API_KEY)return Response.json({error:'AI tutor is not configured yet.'},{status:503,headers});
 let body;try{body=await request.json()}catch{return Response.json({error:'Invalid JSON request.'},{status:400,headers})}
 const message=typeof body.message==='string'?body.message.trim().slice(0,1200):'';
 const scenario=typeof body.scenario==='string'?body.scenario.slice(0,80):'general conversation';
 const history=Array.isArray(body.history)?body.history.slice(-8).map(x=>({role:x?.role==='assistant'?'assistant':'user',content:String(x?.content||'').slice(0,800)})):[];
 if(!message)return Response.json({error:'Please enter or say a Korean sentence.'},{status:400,headers});
 const instructions='You are Korean Mastery, a warm Korean tutor for a complete beginner who learns in Hindi and English. Scenario: '+scenario+'. Reply briefly, encourage speaking, correct gently, include natural Korean and simple Hindi + English explanations. Never claim to hear audio unless a transcription is supplied. Return only valid JSON with keys korean and explanation.';
 let upstream;try{upstream=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:'Bearer '+env.OPENAI_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({model:env.OPENAI_MODEL||'gpt-6.3-astra',instructions,input:[...history,{role:'user',content:message}],max_output_tokens:350})})}catch{return Response.json({error:'Tutor service is temporarily unavailable.'},{status:502,headers})}
 const data=await upstream.json().catch(()=>({}));if(!upstream.ok)return Response.json({error:'AI tutor request failed. Check API key and model configuration.'},{status:502,headers});
 const output=(data.output||[]).flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('\n').trim();
 try{const v=JSON.parse(output);return Response.json({korean:String(v.korean||''),explanation:String(v.explanation||'')},{headers})}catch{return Response.json({korean:output||'다시 말해 주세요.',explanation:'Please try once more. / कृपया फिर कोशिश करें।'},{headers})}
}