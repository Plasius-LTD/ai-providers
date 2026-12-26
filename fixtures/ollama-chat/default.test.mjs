import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import * as esm from '@plasius/ai-providers';
const require=createRequire(import.meta.url),cjs=require('@plasius/ai-providers');
test('older root ESM/CJS APIs load with no optional transport peers',()=>{for(const api of [esm,cjs]){assert.equal(typeof api.createAiProviderRegistry,'function');assert.equal(typeof api.createFakeAiProviderAdapter,'function');assert.equal(api.AI_PROVIDERS_PACKAGE,'@plasius/ai-providers');}for(const name of ['@plasius/api','@plasius/schema'])assert.throws(()=>require.resolve(name));});
