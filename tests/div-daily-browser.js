import {strict as assert} from 'node:assert';
import {mkdirSync,writeFileSync} from 'node:fs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const ctx=await browser.newContext({viewport:{width:390,height:844}}),p=await ctx.newPage(),errors=[];
p.on('pageerror',e=>errors.push(e.message));mkdirSync('_workspace/screenshots',{recursive:true});
const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('div-daily-v1'))[DivDaily.dateKey()]);
async function begin(){await p.goto('http://localhost:4173/mul/');await p.evaluate(()=>localStorage.removeItem('div-daily-v1'));await p.reload();await p.click('#division-open');}
async function send(v){await p.keyboard.type(String(v));await p.click('#division-ok');}
async function answer(n){const d=await state(),r=d.rounds.at(-1);for(let i=r.answers.length;i<15;i++){await p.keyboard.type(String(i<n?r.questions[i].ans:0));assert.equal((await state()).rounds.at(-1).answers.length,i);await p.click('#division-ok');if(i<14){assert.equal((await state()).rounds.at(-1).score,null);assert.equal(await p.locator('#division-results').textContent(),'');}}assert.equal((await state()).rounds.at(-1).correctCount,n);}
async function review(){if(!await p.locator('#division-review').isVisible())return;await p.click('#division-review');const r=(await state()).rounds.at(-1);for(let i=0;i<15;i++)if(r.questions[i].ans!==r.answers[i])for(const st of await p.evaluate(q=>DivDaily.steps(q),r.questions[i]))await send(st.value);}
try{
 await begin();const q=(await state()).rounds[0].questions[0];assert.equal(await p.locator('#division-ok').isDisabled(),true);
 await p.keyboard.press('Enter');assert.equal((await state()).rounds[0].answers.length,0);
 await p.keyboard.type(String(q.ans));assert.equal((await state()).rounds[0].answers.length,0);await p.keyboard.press('Backspace');await p.keyboard.type(String(q.ans).slice(-1));
 await p.screenshot({path:'_workspace/screenshots/division-exam-phone.png',fullPage:true});
 await p.keyboard.press('Enter');await p.reload();await p.click('#division-open');assert.equal((await state()).rounds[0].answers.length,1);
 await answer(14);assert.equal((await state()).finished,false);await review();assert.equal((await state()).passed,true);assert.equal((await state()).rounds[0].score,93);
 await p.click('#division-home');await p.click('#btn-parent');assert.equal(await p.locator('#p-body').isVisible(),false);await p.fill('#gate-in',String(17*23));await p.click('#gate-ok');
 await p.getByRole('button',{name:'이날 학습 확인하기'}).click();assert((await state()).confirmedAt);await p.reload();assert((await p.locator('#division-status').textContent()).includes('확인 완료'));
 console.log('PASS: OK/Enter·빈답·수정·15문제 뒤 채점·14개 성공·부모확인·새로고침');
 for(const last of [13,14]){await begin();await answer(13);await review();assert.equal((await state()).finished,false);await p.click('#division-next');await answer(13);await review();await p.click('#division-next');await answer(last);await review();assert.equal((await state()).passed,last===14);assert((await state()).finished);assert.equal(await p.locator('#division-next').isVisible(),false);}
 console.log('PASS: 13개 실패·라운드2/3 14개 통과·3라운드 실패 종료');
 await begin();await p.evaluate(()=>{const d=JSON.parse(localStorage.getItem('div-daily-v1')),k=DivDaily.dateKey();d[k].rounds[0].questions[14]={a:606,b:3,ans:202};localStorage.setItem('div-daily-v1',JSON.stringify(d));});await p.reload();await p.click('#division-open');await answer(14);await p.click('#division-review');await send(9);assert.equal((await state()).rounds[0].review[14]||0,0);assert((await p.locator('#division-feedback').textContent()).includes('생각'));await send(2);await p.reload();await p.click('#division-open');await p.click('#division-review');assert.equal((await state()).rounds[0].review[14],1);await p.screenshot({path:'_workspace/screenshots/division-review-phone.png',fullPage:true});for(const v of [6,0,0,0,0,2,6,0])await send(v);assert.equal((await state()).finished,true);
 console.log('PASS: 몫에0이 있는606÷3 단계별 풀이·오입력 거절·풀이 단계 저장');
 const before=await p.evaluate(()=>localStorage.getItem('div-daily-v1'));await p.click('#division-home');await p.click('#daily-open');assert.equal(await p.locator('#daily-grid').isVisible(),true);assert.equal(await p.evaluate(()=>localStorage.getItem('div-daily-v1')),before);await sendMul();
 async function sendMul(){const q=await p.evaluate(()=>JSON.parse(localStorage.getItem('mul-daily-v1'))[MulDaily.dateKey()].rounds[0].questions[0]);await p.keyboard.type(String(q.ans));await p.click('#daily-ok');}
 assert.equal(await p.evaluate(()=>localStorage.getItem('div-daily-v1')),before);
 await p.goto('http://localhost:4173/');await p.evaluate(async()=>{await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready;});await p.reload();await ctx.setOffline(true);await p.goto('http://localhost:4173/mul/');await p.click('#division-open');assert.equal(await p.locator('#scr-division').isVisible(),true);
 assert.deepEqual(errors,[]);console.log('PASS: 곱셈과 저장분리·오프라인·JS오류0');
}finally{writeFileSync('_workspace/runs/L3-division-console.txt',errors.join('\n')||'pageerror: 0');await browser.close();}
