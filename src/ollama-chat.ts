import {createSchema,field,type SchemaShape} from '@plasius/schema';
import {readBoundedJsonBody} from '@plasius/api/body-reader';

/** Trusted constructor policy. Calls cannot override the endpoint, model or resource limits. */
export interface LoopbackOllamaPolicy {
  readonly port:number;readonly model:string;readonly timeoutMs:number;readonly maxConcurrent:number;
  readonly contextTokens:number;readonly maxOutputTokens:number;readonly temperature:number;readonly keepAliveSeconds:number;
}
/** Closed text-only chat input; tools, images, endpoints and model overrides are unsupported. */
export interface OllamaChatMessage {readonly role:'system'|'user'|'assistant';readonly content:string;}
/** Untrusted generated text. The host must moderate it before delivery or speech synthesis. */
export interface OllamaChatResult {readonly text:string;readonly inputTokens?:number;readonly outputTokens?:number;}
export class OllamaChatInputError extends TypeError {constructor(){super('Invalid loopback chat input.');this.name='OllamaChatInputError';}}
export class OllamaChatUnavailableError extends Error {constructor(){super('Loopback chat unavailable.');this.name='OllamaChatUnavailableError';}}
export class OllamaChatBusyError extends Error {constructor(){super('Loopback chat busy.');this.name='OllamaChatBusyError';}}
const invalid=():never=>{throw new OllamaChatInputError();};
const unavailable=():never=>{throw new OllamaChatUnavailableError();};
const encoder=new TextEncoder();
const integer=(min:number,max:number)=>field.number().required().validator(value=>Number.isSafeInteger(value)&&value>=min&&value<=max);
const text=(max:number)=>field.string().required().validator(value=>value.length>=1&&value.length<=max&&encoder.encode(value).byteLength<=max);
const strict=(shape:SchemaShape,name:string)=>createSchema(shape,'PlasiusOllamaChat.'+name,{unknownFields:'reject',schemaValidator:(_value,context)=>Boolean(context&&!context.wasProvided('type')&&!context.wasProvided('version'))});
type Validator={validate(input:unknown):{valid:boolean;value?:unknown}};
function parse<T>(schema:Validator,value:unknown):T {try{const result=schema.validate(value);if(!result.valid)return invalid();return result.value as T;}catch{return invalid();}}
const policySchema=strict({port:integer(1,65535),model:field.string().required().validator(value=>value.length<=128&&/^(?:[a-z0-9][a-z0-9._-]{0,63}\/)?[a-z0-9][a-z0-9._-]{0,63}:[a-z0-9][a-z0-9._-]{0,31}$/u.test(value)),timeoutMs:integer(1,60000),maxConcurrent:integer(1,4),contextTokens:integer(512,32768),maxOutputTokens:integer(1,2048),temperature:field.number().required().validator(value=>Number.isFinite(value)&&value>=0&&value<=1),keepAliveSeconds:integer(0,300)},'Policy');
const messageFields=new Set(['role','content']);
const messagesSchema=strict({messages:field.array(field.object({role:field.string().required().enum(['system','user','assistant']),content:text(8192)}).required().validator(value=>Object.keys(value).every(key=>messageFields.has(key)))).required()},'Messages');
const count=()=>field.number().optional().validator(value=>Number.isSafeInteger(value)&&value>=0&&value<=1000000);
const responseSchema=createSchema({model:text(128),done:field.boolean().required().validator(value=>value===true),message:field.object({role:field.string().required().enum(['assistant']),content:text(16384)}).required(),done_reason:field.string().optional().enum(['stop']),prompt_eval_count:count(),eval_count:count()},'PlasiusOllamaChat.Response',{unknownFields:'strip',schemaValidator:(value,context)=>Boolean(context&&!context.wasProvided('type')&&!context.wasProvided('version')&&['prompt_eval_count','eval_count'].every(key=>!context.wasProvided(key)||typeof(value as Record<string,unknown>)[key]==='number')&&(!context.wasProvided('done_reason')||typeof(value as Record<string,unknown>).done_reason==='string'))});
function snapshotMessages(raw:readonly OllamaChatMessage[]):OllamaChatMessage[] {
  try{
    if(!Array.isArray(raw)||raw.length<1||raw.length>32)return invalid();
    const parsed=parse<{messages:OllamaChatMessage[]}>(messagesSchema,{messages:raw});
    return parsed.messages.map(message=>({role:message.role,content:message.content}));
  }catch{return invalid();}
}
function fetchPort(ports:{readonly fetch:typeof globalThis.fetch}|undefined):typeof globalThis.fetch {
  if(ports===undefined){if(typeof globalThis.fetch!=='function')return invalid();return globalThis.fetch;}
  try{
    const prototype=Object.getPrototypeOf(ports),descriptors=Object.getOwnPropertyDescriptors(ports);
    if(prototype!==Object.prototype&&prototype!==null||Reflect.ownKeys(descriptors).length!==1||!descriptors.fetch||!('value'in descriptors.fetch)||typeof descriptors.fetch.value!=='function')return invalid();
    return descriptors.fetch.value;
  }catch{return invalid();}
}
function project(raw:unknown,policy:LoopbackOllamaPolicy):OllamaChatResult {
  // The native JSON reader produced plain JSON. Reject tool actions before schema projection.
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return unavailable();
  const message=(raw as Record<string,unknown>).message;
  if(!message||typeof message!=='object'||Array.isArray(message))return unavailable();
  const tools=(message as Record<string,unknown>).tool_calls;
  if(tools!==undefined&&(!Array.isArray(tools)||tools.length!==0))return unavailable();
  const value=parse<{model:string;message:{content:string};prompt_eval_count?:number;eval_count?:number}>(responseSchema,raw);
  if(value.model!==policy.model||value.eval_count!==undefined&&value.eval_count>policy.maxOutputTokens)return unavailable();
  return Object.freeze({text:value.message.content,...(value.prompt_eval_count===undefined?{}:{inputTokens:value.prompt_eval_count}),...(value.eval_count===undefined?{}:{outputTokens:value.eval_count})});
}

/** Actual bounded text-only I/O to one configured loopback Ollama endpoint. No live call at construction. */
export function createLoopbackOllamaChat(input:LoopbackOllamaPolicy,ports?:{readonly fetch:typeof globalThis.fetch}):Readonly<{chat(messages:readonly OllamaChatMessage[],signal?:AbortSignal):Promise<OllamaChatResult>}> {
  const policy=parse<LoopbackOllamaPolicy>(policySchema,input),fetch=fetchPort(ports);
  const url=`http://127.0.0.1:${policy.port}/api/chat`;
  let active=0;
  return Object.freeze({async chat(raw:readonly OllamaChatMessage[],signal?:AbortSignal):Promise<OllamaChatResult>{
    const messages=snapshotMessages(raw);
    if(signal!==undefined&&!(signal instanceof AbortSignal))return invalid();
    const body=JSON.stringify({model:policy.model,messages,stream:false,think:false,keep_alive:policy.keepAliveSeconds===0?0:`${policy.keepAliveSeconds}s`,options:{num_ctx:policy.contextTokens,num_predict:policy.maxOutputTokens,temperature:policy.temperature}});
    if(encoder.encode(body).byteLength>65536)return invalid();
    if(signal?.aborted)return unavailable();
    if(active>=policy.maxConcurrent)throw new OllamaChatBusyError();
    active++;
    const controller=new AbortController(),deadline=performance.now()+policy.timeoutMs;
    let finished=false,settled=false,released=false,fetching:Promise<Response>|undefined;
    const release=()=>{if(!released){released=true;active--;}};
    let rejectStop!:(error:OllamaChatUnavailableError)=>void;
    const stopping=new Promise<never>((_resolve,reject)=>{rejectStop=reject;});void stopping.catch(()=>{});
    const stop=()=>{controller.abort();rejectStop(new OllamaChatUnavailableError());};
    const timer=setTimeout(stop,policy.timeoutMs);signal?.addEventListener('abort',stop,{once:true});
    const check=()=>{if(controller.signal.aborted||signal?.aborted||performance.now()>=deadline)return unavailable();};
    const onSettled=(response?:Response)=>{
      settled=true;
      if(finished){
        try{if(response instanceof Response)void response.body?.cancel().catch(()=>{});}catch{/* Late producer bodies are never exposed. */}
        release();
      }
    };
    try{
      check();
      fetching=Promise.resolve().then(()=>{check();return fetch(url,{method:'POST',redirect:'error',credentials:'omit',cache:'no-store',headers:{'Content-Type':'application/json',Accept:'application/json'},body,signal:controller.signal});});
      void fetching.then(onSettled,()=>onSettled());
      const response=await Promise.race([fetching,stopping]);check();
      if(!(response instanceof Response)||!response.ok||response.redirected||(response.headers.get('content-type')??'').split(';')[0]!.trim().toLowerCase()!=='application/json'){
        try{if(response instanceof Response)void response.body?.cancel().catch(()=>{});}catch{/* Fixed unavailable response below. */}
        return unavailable();
      }
      const value=await readBoundedJsonBody(response.body,{maxBytes:262144,maxChunks:1024,timeoutMs:Math.max(1,Math.ceil(deadline-performance.now()))},controller.signal);
      check();const result=project(value,policy);check();return result;
    }catch{return unavailable();}
    finally{
      finished=true;clearTimeout(timer);signal?.removeEventListener('abort',stop);controller.abort();
      // A timed-out uncooperative fetch keeps its permit until the port settles.
      if(!fetching||settled)release();
    }
  }});
}
