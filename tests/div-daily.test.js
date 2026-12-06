import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const mod={exports:{}};new Function('module',readFileSync('www/mul/daily-division.js','utf8'))(mod);const D=mod.exports;
let seed=321;const rng=()=>((seed=(seed*1664525+1013904223)>>>0)/2**32);
const day=()=>{const d=D.create('2026-12-06');D.start(d,rng);return d;};
for(let k=0;k<100;k++){
 const qs=D.current(day()).questions;assert.equal(qs.length,15);assert.equal(qs.filter(q=>q.a<100).length,7);assert.equal(new Set(qs.map(q=>q.a+'/'+q.b)).size,15);
 for(const q of qs){assert(q.a>=10&&q.a<=999&&q.b>=2&&q.b<=9);assert.equal(q.a%q.b,0);assert.equal(q.ans,q.a/q.b);const st=D.steps(q);assert.equal(st.filter(s=>s.kind==='quot').map(s=>s.value).join(''),String(q.ans));assert.equal(st.at(-1).value,0);}
}
// 전체 범위의 세로셈을 산술로 대조한다.
for(let b=2;b<=9;b++)for(let a=10;a<=999;a++)if(a%b===0){const st=D.steps({a,b});assert.equal(st.filter(s=>s.kind==='quot').map(s=>s.value).join(''),String(a/b));for(let i=0;i<st.length;i+=3)assert.equal(st[i].value*b,st[i+1].value);}
function answer(d,n){const r=D.current(d);for(let i=0;i<15;i++){D.submit(d,i<n?r.questions[i].ans:0);if(i<14)assert.equal(r.score,null);}assert.equal(r.correctCount,n);}
function review(d){const r=D.current(d);for(const i of D.wrong(r))for(const st of D.steps(r.questions[i]).slice(r.review[i]||0)){assert.equal(D.review(d,i,st.value+1),false);assert.equal(D.review(d,i,st.value),true);}}
for(const n of [13,14,15]){const d=day();assert.equal(D.submit(d,''),false);assert.equal(D.confirm(d,'now'),false);answer(d,n);if(n<15){assert.equal(D.start(d,rng),false);assert.equal(d.finished,false);}review(d);assert.equal(d.passed,n>=14);assert.equal(d.finished,n>=14);assert.equal(D.current(d).score,Math.round(n/15*100));}
for(const last of [13,14]){let d=day();answer(d,13);review(d);D.start(d,rng);answer(d,13);review(d);d=JSON.parse(JSON.stringify(d));assert(D.start(d,rng));answer(d,last);review(d);assert.equal(d.passed,last===14);assert(d.finished);assert.equal(D.start(d,rng),false);assert(D.confirm(d,'now'));assert.equal(D.confirm(d,'again'),false);}
assert.deepEqual(D.steps({a:606,b:3}).filter(s=>s.kind==='quot').map(s=>s.value),[2,0,2]);
const sw=readFileSync('www/sw.js','utf8');assert(sw.includes('./mul/daily-division.js'));
console.log('PASS: 15문제 7+8 혼합·나머지0·범위·중복없음·전구간 세로셈·몫0·14개 통과·3R상한·저장·부모확인');
