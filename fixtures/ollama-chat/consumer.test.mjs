import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import * as esm from '@plasius/ai-providers/ollama-chat';
const cjs=createRequire(import.meta.url)('@plasius/ai-providers/ollama-chat');
const policy={port:11434,model:'workshop:small',timeoutMs:5000,maxConcurrent:1,contextTokens:4096,maxOutputTokens:128,temperature:0.3,keepAliveSeconds:60};
for(const [name,api]of [['ESM',esm],['CJS',cjs]]){
 test(`${name}: actual native HTTP uses only captured model/route and projects speech`,async()=>{
  const requests=[],server=createServer(async(request,response)=>{let text='';for await(const chunk of request){text+=chunk;if(text.length>65536){response.writeHead(413).end();return;}}requests.push({path:request.url,method:request.method,body:JSON.parse(text)});response.setHeader('Content-Type','application/json');response.end(JSON.stringify({model:policy.model,done:true,done_reason:'stop',message:{role:'assistant',content:'Good morning.',thinking:'private'},eval_count:3,prompt_eval_count:4,other:'private diagnostic'}));});
  server.maxConnections=4;server.requestTimeout=5000;server.headersTimeout=5000;
  try{await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});const result=await api.createLoopbackOllamaChat({...policy,port:server.address().port}).chat([{role:'user',content:'Hello.'}]);assert.deepEqual(result,{text:'Good morning.',inputTokens:4,outputTokens:3});assert.deepEqual(requests,[{path:'/api/chat',method:'POST',body:{model:policy.model,messages:[{role:'user',content:'Hello.'}],stream:false,think:false,keep_alive:'60s',options:{num_ctx:4096,num_predict:128,temperature:0.3}}}]);}
  finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
 });
 test(`${name}: native HTTP body abort is bounded, no retry or delivery`,async()=>{
  let entered;const started=new Promise(resolve=>{entered=resolve;});let requests=0;
  const server=createServer((request,response)=>{requests++;response.writeHead(200,{'Content-Type':'application/json'});response.flushHeaders();request.resume();entered();});
  server.maxConnections=4;server.requestTimeout=5000;server.headersTimeout=5000;
  try{await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});const controller=new AbortController(),pending=api.createLoopbackOllamaChat({...policy,port:server.address().port}).chat([{role:'user',content:'Hello.'}],controller.signal);await started;controller.abort();await assert.rejects(pending,error=>error instanceof api.OllamaChatUnavailableError&&error.message==='Loopback chat unavailable.');assert.equal(requests,1);}
  finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
 });
 test(`${name}: unknown endpoint/model policy and invalid inputs never fetch`,async()=>{let requests=0;const fetch=async()=>{requests++;throw Error('private');};const transport=api.createLoopbackOllamaChat(policy,{fetch});await assert.rejects(transport.chat([{role:'tool',content:'unsafe'}]),api.OllamaChatInputError);assert.throws(()=>api.createLoopbackOllamaChat({...policy,url:'https://elsewhere/'},{fetch}),api.OllamaChatInputError);assert.equal(requests,0);});
}
