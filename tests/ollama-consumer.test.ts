import {it,expect} from 'vitest';
import {execFileSync} from 'node:child_process';
import {copyFileSync,mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,isAbsolute,basename} from 'node:path';
it('qualifies actual packed transport/native HTTP/types and unchanged root without optional peers',()=>{
 const npm=process.env.npm_execpath;if(!npm||!isAbsolute(npm)||basename(npm)!=='npm-cli.js')throw Error('Run qualification through npm.');
 const root=process.cwd(),directory=mkdtempSync(join(tmpdir(),'ollama-consumer-'));let stage='pack';
 const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>!key.toLowerCase().startsWith('npm_')&&key.toLowerCase()!=='node_auth_token'));
 for(const name of ['user.npmrc','global.npmrc'])writeFileSync(join(directory,name),'');Object.assign(env,{NPM_CONFIG_USERCONFIG:join(directory,'user.npmrc'),NPM_CONFIG_GLOBALCONFIG:join(directory,'global.npmrc'),NPM_CONFIG_REGISTRY:'https://registry.npmjs.org'});
 const options={env,encoding:'utf8' as const,timeout:60000,maxBuffer:2*1024*1024};
 try{
  const pack=JSON.parse(execFileSync(process.execPath,[npm,'pack','--ignore-scripts','--json','--pack-destination',directory],{...options,cwd:root})) as {filename:string}[];
  const filename=pack[0]?.filename;if(!filename||!/^[a-z0-9][a-z0-9._-]*\.tgz$/u.test(filename))throw Error('Bad archive');copyFileSync(join(directory,filename),join(directory,'adapter.tgz'));
  for(const file of ['consumer.test.mjs','consumer.mts','default.test.mjs'])copyFileSync(join(root,'fixtures/ollama-chat',file),join(directory,file));
  const config=JSON.parse(readFileSync(join(root,'fixtures/ollama-chat/package.template.json'),'utf8'));
  const run=(name:string,args:readonly string[])=>{stage=name;execFileSync(process.execPath,args,{...options,cwd:directory});};
  writeFileSync(join(directory,'package.json'),JSON.stringify({...config,dependencies:{'@plasius/ai-providers':'file:./adapter.tgz'}}));
  run('default-install',[npm,'install','--ignore-scripts','--no-audit','--no-fund']);run('default-audit',[npm,'audit','--audit-level=low']);run('default-root',['--test','default.test.mjs']);
  writeFileSync(join(directory,'package.json'),JSON.stringify(config));run('transport-install',[npm,'install','--ignore-scripts','--no-audit','--no-fund']);run('transport-audit',[npm,'audit','--audit-level=low']);run('native-http',['--test','consumer.test.mjs']);run('types',[join(root,'node_modules/typescript/bin/tsc'),'--noEmit','--strict','--module','nodenext','--target','es2022','consumer.mts']);expect(stage).toBe('types');
 }catch{throw Error('Packed transport qualification failed at '+stage+'.');}finally{rmSync(directory,{recursive:true,force:true});}
},180000);
