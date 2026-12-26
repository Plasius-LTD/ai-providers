import {createLoopbackOllamaChat,type LoopbackOllamaPolicy,type OllamaChatMessage,type OllamaChatResult} from '@plasius/ai-providers/ollama-chat';
import common = require('@plasius/ai-providers/ollama-chat');
const policy:LoopbackOllamaPolicy={port:11434,model:'workshop:small',timeoutMs:1000,maxConcurrent:1,contextTokens:4096,maxOutputTokens:128,temperature:0.3,keepAliveSeconds:60};
const messages:readonly OllamaChatMessage[]=[{role:'user',content:'Good morning.'}];
const esm=createLoopbackOllamaChat(policy),cjs=common.createLoopbackOllamaChat(policy);
const run=async()=>{const result:OllamaChatResult=await esm.chat(messages,new AbortController().signal);await cjs.chat(messages);return result.text;};void run;
