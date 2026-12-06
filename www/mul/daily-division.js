/* 매일 나눗셈: 나머지 없는 15문제, 각 라운드 14개 정답이면 통과. */
(function(root){
  'use strict';
  var COUNT=15, MIN_CORRECT=14;
  function questions(random){
    var rng=random||Math.random,list=[];
    [2,3].forEach(function(width){
      var pool=[],min=width===2?10:100,max=width===2?99:999;
      for(var b=2;b<=9;b++)for(var a=min;a<=max;a++)if(a%b===0)pool.push({a:a,b:b,ans:a/b,op:'÷'});
      for(var i=0;i<(width===2?7:8);i++)list.push(pool.splice(Math.floor(rng()*pool.length),1)[0]);
    });
    for(var j=list.length-1;j>0;j--){var k=Math.floor(rng()*(j+1)),tmp=list[j];list[j]=list[k];list[k]=tmp;}
    return list;
  }
  function create(date){return {date:date,mode:'division',rounds:[],finished:false,passed:false,confirmedAt:null};}
  function current(day){return day.rounds[day.rounds.length-1];}
  function start(day,random){
    var prev=current(day);
    if(day.finished||day.rounds.length>=3||(prev&&(!prev.graded||!reviewDone(prev))))return false;
    day.rounds.push({questions:questions(random),answers:[],graded:false,score:null,review:{}});return true;
  }
  function correct(r,i){return r.answers[i]===r.questions[i].ans;}
  function wrong(r){return r.questions.map(function(_,i){return i;}).filter(function(i){return !correct(r,i);});}
  function steps(q){
    var digits=String(q.a).split('').map(Number),out=[],cur=0,started=false,group=0;
    digits.forEach(function(digit,col){
      cur=cur*10+digit;
      if(!started&&cur<q.b)return;
      started=true;
      var quot=Math.floor(cur/q.b),prod=quot*q.b,rem=cur-prod;
      out.push({kind:'quot',col:col,group:group,label:cur+' ÷ '+q.b+' · 몫의 이 자리',value:quot});
      out.push({kind:'prod',col:col,group:group,label:q.b+' × '+quot+' · 곱해서 뺄 수',value:prod});
      out.push({kind:'rem',col:col,group:group,label:cur+' − '+prod+' · 남은 수'+(col<digits.length-1?' (다음에는 '+digits[col+1]+'을 내려요)':''),value:rem});
      cur=rem;group++;
    });
    return out;
  }
  function reviewDone(r){return wrong(r).every(function(i){return (r.review[i]||0)>=steps(r.questions[i]).length;});}
  function settle(day){var r=current(day);if(!r||!r.graded||!reviewDone(r))return;day.passed=r.correctCount>=MIN_CORRECT;day.finished=day.passed||day.rounds.length===3;}
  function submit(day,value){
    var r=current(day);if(!r||r.graded||day.finished||!/^\d{1,4}$/.test(String(value)))return false;
    r.answers.push(Number(value));
    if(r.answers.length===COUNT){r.graded=true;r.correctCount=COUNT-wrong(r).length;r.score=Math.round(r.correctCount/COUNT*100);settle(day);}return true;
  }
  function review(day,index,value){
    var r=current(day);if(!r||!r.graded||day.finished||wrong(r).indexOf(index)<0||!/^\d+$/.test(String(value)))return false;
    var st=steps(r.questions[index])[r.review[index]||0];if(!st||Number(value)!==st.value)return false;
    r.review[index]=(r.review[index]||0)+1;settle(day);return true;
  }
  function confirm(day,at){if(!day.finished||day.confirmedAt)return false;day.confirmedAt=at;return true;}
  var api={COUNT:COUNT,MIN_CORRECT:MIN_CORRECT,TARGETS:[14,14,14],dateKey:root.MulDaily&&root.MulDaily.dateKey,questions:questions,create:create,current:current,start:start,correct:correct,wrong:wrong,steps:steps,reviewDone:reviewDone,submit:submit,review:review,confirm:confirm};
  if(typeof module!=='undefined')module.exports=api;else root.DivDaily=api;
})(typeof window!=='undefined'?window:globalThis);
