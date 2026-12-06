/* 기존 게임과 독립된 일일 시험 저장. 부모 화면은 기존 관문을 통과한 뒤에만 그린다. */
(function(){
  'use strict';
  window.createDailyUI=function(config){
  var division=!!config.division,name=division?'나눗셈':'곱셈';
  var D=config.engine, KEY=config.key, records={}, active=null, input='', reviewing=false, hooks, inputCell;
  var $=function(id){return document.getElementById(division?id.replace(/^daily-/,'division-').replace('scr-daily','scr-division'):id);};
  function read(){
    try{var data=JSON.parse(localStorage.getItem(KEY)||'{}');if(data&&typeof data==='object'&&!Array.isArray(data))records=data;}catch(e){}
  }
  function save(){
    try{localStorage.setItem(KEY,JSON.stringify(records));$('daily-storage').textContent='';}
    catch(e){$('daily-storage').textContent='기록을 저장하지 못했어요. 이 화면을 닫기 전에 부모님께 알려 주세요.';}
  }
  function refresh(){
    read();
    var day=records[D.dateKey()];
    $('daily-status').textContent=!day?'오늘의 '+D.COUNT+'문제를 풀어 보자!':day.finished?
      (day.confirmedAt?'✅ 오늘 학습 · 부모님 확인 완료':'📋 오늘 학습 끝! 부모님께 확인받자'):
      (day.rounds.length+'라운드 이어서 풀기');
    $('daily-open').textContent=day&&day.finished?'오늘 결과 보기':'매일 '+name+' 풀기 ➜';
  }
  function open(){
    hooks.stop();read();
    var date=D.dateKey();
    active=records[date];
    if(!active){active=D.create(date,'one');records[date]=active;D.start(active);save();}
    if(!division&&!active.finished&&D.useOneDigit(active))save();
    // 이전 버전의 두 자리 복습은 십의 자리부터였다. 진행 중인 첫 단계만 새 순서로 다시 푼다.
    var old=D.current(active);
    if(!division&&!old.stepOrder){
      if(!active.finished)old.questions.forEach(function(q,i){if(q.b>=10&&old.review[i]===1)old.review[i]=0;});
      old.stepOrder='ones-first';save();
    }
    input='';reviewing=false;render();hooks.show(division?'scr-division':'scr-daily');
  }
  function showEntry(visible){$('daily-entry').hidden=!visible;$('daily-pad').hidden=!visible;$('daily-ok').disabled=!input;}
  function render(){
    var r=D.current(active), n=active.rounds.length;
    $('daily-heading').textContent=active.date+' · '+n+'라운드';
    $('daily-feedback').textContent='';
    $('daily-next').hidden=true;$('daily-review').hidden=true;$('daily-results').textContent='';
    if(!r.graded){
      showEntry(true);
      $('daily-progress').textContent=(r.answers.length+1)+' / '+D.COUNT+'문제 · 모두 풀면 채점해요';
      var q=r.questions[r.answers.length],phase=(r.pending||[]).length;
      $('daily-help').textContent=q.b<10?'암산해서 주황색 빈칸에 답을 넣고 OK를 눌러요.':
        ['① 일의 자리: '+q.a+' × '+(q.b%10),'② 십의 자리: '+q.a+' × '+Math.floor(q.b/10)+' (끝의 0은 빼고)','③ 입력한 두 부분곱을 자리 맞춰 합산하자'][phase];
      if(division){$('daily-help').textContent='나눗셈의 몫을 주황색 빈칸에 넣고 OK를 눌러요.';drawDivision(q);}else problem(q,q.b<10?undefined:phase,q.b<10?null:(r.pending||[]));return;
    }
    $('daily-progress').textContent=division?r.correctCount+'/15개 정답 · '+r.score+'점 · 통과 기준 14개 정답':r.score+'점 · 통과 기준 '+D.TARGETS[n-1]+'점';
    if(reviewing&&!D.reviewDone(r)){
      showEntry(true);
      var i=D.wrong(r).find(function(index){return (r.review[index]||0)<D.steps(r.questions[index]).length;});
      var step=r.review[i]||0;
      $('daily-help').textContent='오답 '+(i+1)+'번 · '+(step+1)+' / '+D.steps(r.questions[i]).length+'단계 · '+D.steps(r.questions[i])[step].label+' · 입력 후 OK';
      if(division)drawDivision(r.questions[i],step);else problem(r.questions[i],step);return;
    }
    showEntry(false);$('daily-grid').textContent='';inputCell=null;
    r.questions.forEach(function(q,i){
      var row=document.createElement('div'),correct=D.correct(r,i);
      row.className='daily-result';
      row.textContent=(correct?'○ ':'△ ')+(i+1)+'. '+q.a+(division?' ÷ ':' × ')+q.b+' = '+r.answers[i]+(correct?'':' · 정답 '+q.ans);
      if(r.parts&&r.parts[i])row.textContent+=' · 입력한 부분곱: '+r.parts[i][0]+' + '+r.parts[i][1]+' × 10';
      $('daily-results').appendChild(row);
    });
    if(!D.reviewDone(r)){
      $('daily-help').textContent='틀린 '+D.wrong(r).length+'문제를 차근차근 다시 풀어 보자. 풀이를 마치면 오늘의 결과를 정해요.';
      $('daily-review').hidden=false;
    }else if(active.finished){
      $('daily-help').textContent=(active.passed?'🎉 성공!':'오늘은 여기까지! 3라운드까지 수고했어. 내일 다시 해 보자.')+
        (active.confirmedAt?' 부모님 확인 완료 ✅':' 부모님 화면에서 오늘 학습을 확인받자.');
    }else{
      $('daily-help').textContent='오답 풀이 완료! 새 문제 '+D.COUNT+'개로 '+(n+1)+'라운드에 도전하자.';
      $('daily-next').hidden=false;
      $('daily-next').textContent=(n+1)+'라운드 시작 · '+(division?'14개 이상 정답':'통과 기준 90점');
    }
  }
  function drawDivision(q,step){
    var g=$('daily-grid'),v=hooks.grid,digits=String(q.a),end=digits.length+2;
    g.textContent='';g.style.gridTemplateColumns='34px 18px repeat('+digits.length+', 44px)';
    v.cell(g,2,1,q.b);v.digits(g,2,end,q.a);v.rule(g,2,2,end).style.alignSelf='start';
    var bracket=document.createElement('div');bracket.className='vbracket';bracket.style.gridRow=2;bracket.style.gridColumn=2;g.appendChild(bracket);
    if(step===undefined)inputCell=v.blank(g,1,end-String(q.ans).length+1,end);
    else D.steps(q).forEach(function(st,i){
      if(i>step)return;
      var col=3+st.col,row=st.kind==='quot'?1:3+st.group*3+(st.kind==='rem'?2:0);
      if(st.kind==='rem')v.rule(g,row-1,Math.max(3,col-String(D.steps(q)[i-1].value).length+1),col);
      if(i<step)v.digits(g,row,col,st.value,'fresh');else inputCell=st.kind==='quot'?v.cell(g,row,col,'','vblank'):v.blank(g,row,col-String(st.value).length+1,col);
    });
    inputCell.id=division?'division-answer':'daily-answer';inputCell.setAttribute('aria-label','입력한 몫');inputCell.classList.add('on');inputCell.textContent=input;
  }
  function problem(q,step,entered){
    // 모험과 같은 그리기 함수와 CSS를 쓴다. 숫자는 자리별 44px 열, 입력칸은 그 열에 걸친다.
    var g=$('daily-grid'),v=hooks.grid,end=q.b<10?4:5;
    g.textContent='';g.style.gridTemplateColumns='repeat('+end+', 44px)';
    v.cell(g,1,end-1,'');
    v.digits(g,2,end,q.a);v.cell(g,3,2,'×','op');v.digits(g,3,end,q.b);
    v.rule(g,4,2,end);
    if(step===undefined){
      inputCell=v.blank(g,5,2,end);
    }else{
      // 두 자리 곱셈은 일의 자리 부분곱 → 십의 자리 부분곱 → 합산 순서다.
      D.steps(q).forEach(function(st,i){
        var row=[5,6,8][i],shift=q.b<10?i===0:i===1,last=shift?end-1:end;
        if(i<step)v.digits(g,row,last,entered?entered[i]:st.value,entered?'':'fresh');
        else{
          var cell=v.blank(g,row,last-String(st.value).length+1,last);
          if(i===step)inputCell=cell;
        }
      });
      v.rule(g,7,2,end);
    }
    inputCell.id='daily-answer';inputCell.setAttribute('aria-label','입력한 답');
    inputCell.classList.add('on');inputCell.textContent=input;
  }
  function send(){
    if(!input)return;
    var r=D.current(active);
    if(!r.graded){D.submit(active,input);input='';save();render();}
    else if(reviewing){
      var i=D.wrong(r).find(function(index){return (r.review[index]||0)<D.steps(r.questions[index]).length;});
      var accepted=D.review(active,i,input);input='';save();render();
      if(!accepted)$('daily-feedback').textContent='조금만 더 생각해 보자. 위의 작은 계산부터 해 보세요.';
    }
  }
  function key(k){
    if(!active||!$('scr-daily').classList.contains('active')||$('daily-entry').hidden)return;
    if(k==='ok'){send();return;}
    if(k==='del')input=input.slice(0,-1);
    else if(/^\d$/.test(k)&&input.length<4)input+=k;
    inputCell.textContent=input;
    $('daily-ok').disabled=!input;
  }
  function parent(container){
    read();
    var panel=document.createElement('section'),title=document.createElement('h3');
    title.textContent='📅 매일 '+name+' · 날짜별 부모 확인';panel.appendChild(title);
    var dates=Object.keys(records).sort().reverse();
    if(!dates.length){var empty=document.createElement('p');empty.textContent='아직 매일 '+name+' 기록이 없어요.';panel.appendChild(empty);}
    dates.forEach(function(date){
      var day=records[date],row=document.createElement('div'),label=document.createElement('p');
      row.className='daily-result';
      label.textContent=date+' · '+({'division':'두·세 자리 ÷ 한 자리','one':'두 자리 × 한 자리','two':'두 자리 × 두 자리','mixed':'두 유형 섞기'}[day.mode])+' · '+
        day.rounds.map(function(r,i){return (i+1)+'R '+(r.graded?r.score+'점':r.answers.length+'/'+D.COUNT+'문제');}).join(' → ')+
        (day.finished?(day.passed?' · 성공':' · 3라운드 종료'):' · 학습 중');
      row.appendChild(label);
      if(day.confirmedAt){var stamp=document.createElement('p');stamp.textContent='✅ 부모님 확인: '+new Date(day.confirmedAt).toLocaleString('ko-KR');row.appendChild(stamp);}
      else if(day.finished){
        var button=document.createElement('button');button.className='x';button.textContent='이날 학습 확인하기';
        button.addEventListener('click',function(){
          if(D.confirm(day,new Date().toISOString())){save();container.removeChild(panel);parent(container);refresh();}
        });row.appendChild(button);
      }
      panel.appendChild(row);
    });
    container.prepend(panel);
  }
  return {refresh:refresh,parent:parent,init:function(options){
    hooks=options;refresh();
    $('daily-open').addEventListener('click',open);
    $('daily-home').addEventListener('click',function(){active=null;hooks.home();hooks.show('scr-home');});
    $('daily-next').addEventListener('click',function(){if(D.start(active)){input='';reviewing=false;save();render();}});
    $('daily-review').addEventListener('click',function(){reviewing=true;input='';render();});
    $('daily-pad').addEventListener('click',function(e){var k=e.target.getAttribute('data-daily-key');if(k)key(k);});
    document.addEventListener('keydown',function(e){
      if(!$('scr-daily').classList.contains('active')||e.target.tagName==='SELECT')return;
      if(e.key==='Enter'&&($('daily-entry').hidden||
        (e.target.tagName==='BUTTON'&&!e.target.hasAttribute('data-daily-key'))))return;
      if(/^\d$/.test(e.key)||e.key==='Backspace'||e.key==='Enter'){
        e.preventDefault();if(!e.repeat)key(e.key==='Backspace'?'del':e.key==='Enter'?'ok':e.key);
      }
    });
    document.addEventListener('visibilitychange',function(){if(!document.hidden&&!active)refresh();});
  }};
  };
  window.MulDailyUI=window.createDailyUI({engine:window.MulDaily,key:'mul-daily-v1'});
  window.DivDailyUI=window.createDailyUI({engine:window.DivDaily,key:'div-daily-v1',division:true});
})();
