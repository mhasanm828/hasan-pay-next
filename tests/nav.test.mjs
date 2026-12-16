import test from 'node:test'; import assert from 'node:assert/strict';
import {logoHref} from '../lib/nav.js';
test('logo: logged in -> dashboard, logged out -> home (never logout)',()=>{
 assert.equal(logoHref({id:1}),'/admin');
 assert.equal(logoHref(null),'/');
 assert.equal(logoHref(undefined),'/');});
