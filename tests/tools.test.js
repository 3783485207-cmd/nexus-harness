import test from 'node:test';import assert from 'node:assert/strict';import {executeTool} from '../src/tools.js';
test('calculator precedence and parentheses',async()=>assert.equal((await executeTool('calculator',{expression:'(128 * 37) + 945'})).result,5681));
test('calculator rejects code injection',async()=>await assert.rejects(()=>executeTool('calculator',{expression:'globalThis.process.exit()'})));
test('calculator rejects division by zero',async()=>await assert.rejects(()=>executeTool('calculator',{expression:'9 / 0'})));
test('calculator supports exponentiation',async()=>assert.equal((await executeTool('calculator',{expression:'2 ** 5'})).result,32));
test('text stats',async()=>assert.deepEqual(await executeTool('text_stats',{text:'hello world\nNexus'}),{characters:17,words:3,lines:2}));
test('unknown tools rejected',async()=>await assert.rejects(()=>executeTool('shell',{cmd:'id'})));
test('time tool returns ISO timestamp',async()=>assert.ok((await executeTool('get_current_time',{})).iso.includes('T')));
