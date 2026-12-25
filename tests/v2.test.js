import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectSensitive, assertSafePayload } from '../src/core/guard.js';
import { ContextStore } from '../src/core/context.js';
import { normalizeRecoveredState } from '../src/core/recovery.js';

test('sensitive pattern detector catches common token labels',()=>{assert.equal(inspectSensitive('api_key=abc123'),true);assert.equal(inspectSensitive('hello world'),false);});
test('guard rejects suspected secrets',()=>{assert.throws(()=>assertSafePayload({password:'abc'}),/密钥/);});
test('context is bounded by item count',()=>{const c=new ContextStore({maxItems:2,maxChars:100});c.add('user','1');c.add('assistant','2');c.add('user','3');assert.equal(c.items.length,2);assert.equal(c.items[0].content,'2');});
test('running snapshot is interrupted and not replayed',()=>{const s=normalizeRecoveredState({taskId:'t1',status:'running',toolCalls:[{status:'running'}]});assert.equal(s.status,'interrupted');assert.equal(s.toolCalls[0].status,'interrupted');assert.match(s.recoveryNote,/自动重放/);});
