const el=id=>document.getElementById(id);
const navItems=[['home','学习总览','<path d="M3 10 12 3l9 7v10h-6v-7H9v7H3z"/>'],['plan','学习计划','<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 11h18"/>'],['library','学习资料','<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>'],['practice','复习练习','<path d="m4 17 1-5L16 2l5 5-11 10-6 1zM13 5l5 5M3 21h18"/>']];
navItems.push(['dictionary','成分词典','<path d="M4 4h14a2 2 0 0 1 2 2v14H6a2 2 0 0 1-2-2zM8 4v16m3-11h6m-6 4h4"/>']);
const key='hibi-conversation-v2';
let done=new Set();
try{done=new Set(JSON.parse(localStorage.getItem(key)||'[]').filter(i=>Number.isInteger(i)&&i>=0&&i<totalLessons))}catch{}
let week=0,card=0,flipped=false,mode='cards',question=0,response=null,tab='words';
const units=course.map((u,i)=>'<option value="'+i+'">第 '+(i+1)+' 周 · '+u.title+'</option>').join('');
const weekSelect=()=>'<label>学习单元　<select id="week">'+units+'</select></label>';
const next=()=>course.flatMap((u,w)=>u.days.map((_,i)=>w*7+i)).find(i=>!done.has(i))??(totalLessons-1);
const pct=()=>Math.round(done.size/totalLessons*100);
const link=(href,label,cls='btn')=>'<a class="'+cls+'" href="#'+href+'">'+label+'</a>';
const title=(h,p)=>'<div class="intro"><div><h1>'+h+'</h1>'+(p?'<p>'+p+'</p>':'')+'</div></div>';
const btn=(label,act,cls='btn')=>'<button type="button" class="'+cls+'" data-action="'+act+'">'+label+'</button>';
const wordList=words=>'<div class="words">'+words.map(([jp,k,cn])=>'<div class="word"><strong lang="ja">'+jp+'</strong><small>'+k+' · '+cn+'</small></div>').join('')+'</div>';

const art='<div class="art" aria-hidden="true"><div class="sun"></div><div class="ridge"></div><div class="ridge snow"></div><div class="waves"></div></div>';
function home(){const n=next(),w=Math.floor(n/7),d=n%7,u=course[w];return title('学习总览')+'<section class="hero">'+art+'<div class="content"><div class="meta">今日课程　/　WEEK '+String(w+1).padStart(2,'0')+'</div><h2>'+u.title+'</h2><p>第 '+(d+1)+' 天 · '+u.days[d]+'</p>'+link('lesson/'+n,done.size===totalLessons?'重温课程':'进入今日课程')+'</div></section><div class="layout"><section class="panel"><div class="panelhead"><h2>今日学习清单</h2><span class="sub">共 30 分钟</span></div>'+[['温习与热身',n?'回忆上一次学过的内容':'试着用日语请对方再说一遍','5'],['学习新内容',u.days[d],'15'],['开口与自测','跟读、遮住答案并独立复述','10']].map(([a,b,c],i)=>'<a class="row" href="#lesson/'+n+'/'+i+'"><span class="left"><span class="num">0'+(i+1)+'</span><span><b>'+a+'</b><small>'+b+'</small></span></span><span class="sub">'+c+' 分钟</span></a>').join('')+'</section><section class="panel"><div class="panelhead"><h2>学习进度</h2><span class="sub">'+course.length+' 周计划</span></div><div class="big">'+done.size+' <span>/ '+totalLessons+' 天</span></div><div class="bar"><i style="width:'+pct()+'%"></i></div><div class="between"><span class="sub">课程完成度</span><b>'+pct()+'%</b></div><p style="margin-top:16px">'+link('plan','查看完整计划','back')+'</p></section></div><h2 class="section">学习工具</h2><div class="tiles">'+[['library/pairs','組','固定搭配','连同助词一起记'],['practice/cards','語','高频词卡','翻面回忆与跟读'],['practice/quiz','問','单元自测','检验本周所学'],['lesson/'+(totalLessons-1),'旅','出发前自测','车站、餐厅与失物求助']].map(([url,j,h,p])=>'<a href="#'+url+'" class="tile"><i>'+j+'</i><div><b>'+h+'</b><small>'+p+'</small></div></a>').join('')+'</div>'}
function plan(){return title('九周学习计划')+course.map((u,w)=>'<details '+(w===Math.floor(next()/7)?'open':'')+'><summary>第 '+(w+1)+' 周　'+u.title+'　<small style="display:inline">'+u.days.filter((_,d)=>done.has(w*7+d)).length+'/7 天</small></summary><p>'+u.goal+'</p><div class="daily">'+u.days.map((t,d)=>'<a href="#lesson/'+(w*7+d)+'"><small>DAY '+(d+1)+(done.has(w*7+d)?' · 已完成':'')+'</small>'+t+'</a>').join('')+'</div><p class="sub">周目标　'+u.test+'</p></details>').join('')}

const categories = [['words','高频词'],['pairs','固定搭配'],['grammar','语法'],['phrases','交流句式']];
function exchange(session) {
  return session.dialog.map(([ja,zh],i) =>
    '<div class="word"><small>'+ (i%2?'回应':'开口') +' · '+zh+'</small><span class="jp" lang="ja">'+sentenceView(ja)+'</span> '+speakButton(ja)+'</div>'
  ).join('');
}
function recall(session) {
  return '<p>'+session.dialog.map(([,zh])=>zh).join('　／　')+'</p><details><summary>核对日语说法</summary>'+exchange(session)+'</details>';
}

function travelAssessment() {
  const cards = travelChecks.map(scene => {
    const turns = scene.turns.map(([line,task,translation,reply,meaning],i) =>
      '<section class="travel-turn"><h3>第 '+(i+1)+' 轮</h3>'+
      speakButton(line).replace('>朗读<','>听对方说<')+
      '<details><summary>查看对方的日语原句</summary><p lang="ja">'+sentenceView(line)+'</p></details>'+
      '<p>'+task+'</p><details><summary>核对听到的信息和参考接话</summary><p>'+translation+'</p>'+
      '<p class="jp" lang="ja">'+sentenceView(reply)+'</p>'+speakButton(reply)+'<p>'+meaning+'</p></details></section>'
    ).join('');
    return '<details class="travel-check"><summary>'+scene.title+'</summary><p>'+scene.goal+'</p>'+
      '<details><summary>核对开场说法</summary><p class="jp" lang="ja">'+sentenceView(scene.open)+'</p>'+speakButton(scene.open)+'</details>'+
      turns+'<p><b>过关标准</b>　'+scene.pass+'</p></details>';
  }).join('');
  return '<h2>出发前三项自测</h2><p>先根据场景开口，再听对方的回答。每轮先自己接一句，再展开参考答案。设备没有日语语音时，可以展开日语原句练习接话。</p>'+cards;
}
function lesson(n) {
  const w=Math.floor(n/7), d=n%7, u=course[w], s=u.sessions[d];
  const previous=n?course[Math.floor((n-1)/7)].days[(n-1)%7]:'';
  const warm=n?'合上资料，回想「'+previous+'」。说出一个搭配，再用它说一句完整的话。':'想象对方说得太快。你会怎么请对方再说一遍？先试着开口。';
  const material=s?'<h2>高频词</h2>'+wordList(s.words)+'<h2>固定搭配</h2>'+wordList([s.collocation])+'<h2>'+annotatedExamples(s.pattern)+'</h2><p>'+annotatedExamples(s.note)+'</p>':'<h2>本周表达回顾</h2>'+wordList(u.sessions.map(item=>item.collocation))+'<p>从六个搭配中选三个，各造一句，再回看本周对应的语法说明。</p>';
  const task=n===totalLessons-1?travelAssessment():s?'<p>先看中文，分别说出两个人的台词，再核对参考说法。</p>'+recall(s)+'<p>把这段对话放到自己的生活里，再说一遍。可以换人物、物品、地点，或补上一句自己的回应。</p>':'<p>'+u.test+'</p><p>自己分饰两角，连续说至少四句。核对助词、动词形式和礼貌程度，再演一次。</p>'+u.sessions.map(item=>'<details><summary>'+item.title+'</summary>'+exchange(item)+'</details>').join('');
  return title(u.days[d],'第 '+(w+1)+' 周 · '+u.title+'　/　第 '+(d+1)+' 天')+
    '<section class="study" id="step0"><div class="meta">温习与热身　05 MIN</div><p>'+warm+'</p></section>'+
    '<section class="study" id="step1"><div class="meta">学习新内容　15 MIN</div>'+material+'</section>'+
    '<section class="study" id="step2"><div class="meta">开口与自测　10 MIN</div>'+task+'<div class="controls">'+
    btn(done.has(n)?'撤销本课完成标记':'标记本课已完成','done-'+n,'btn primary')+(done.has(n)&&n<totalLessons-1?link('lesson/'+(n+1),'进入下一课'):'')+link('plan','返回计划')+'</div></section>';
}
function speakButton(j){return '<button type="button" class="listen" data-say="'+j+'">朗读</button>'}
function library() {
  const u=course[week];
  const tabs=categories.map(([k,l])=>link('library/'+k,l,'btn '+(tab===k?'primary':''))).join('');
  const entries=u.sessions.map(s=>{
    const body={words:()=>wordList(s.words),pairs:()=>wordList([s.collocation])+exchange(s),grammar:()=>'<h3>'+annotatedExamples(s.pattern)+'</h3><p>'+annotatedExamples(s.note)+'</p>'+exchange(s),phrases:()=>recall(s)};
    return '<section class="study"><div class="meta">'+s.title+'</div>'+body[tab]()+'</section>';
  }).join('');
  return title('学习资料')+'<div class="pills">'+tabs+'</div><div class="controls">'+weekSelect()+'</div>'+entries;
}
function questions(u) {
  const fromSessions=u.sessions.map((s,i)=>{
    const type=i%3, choose=item=>type===0?item.words[0][2]:type===1?furigana(item.collocation[0]):sentenceView(item.dialog[0][0], false);
    const prompt=type===0?'「'+furigana(s.words[0][0])+'」是什么意思？':type===1?'哪个搭配表示「'+s.collocation[2]+'」？':'想表达「'+s.dialog[0][1]+'」，该怎么说？';
    return [prompt,choose(s),choose(u.sessions[(i+1)%6]),choose(u.sessions[(i+2)%6]),type===0?s.words[0].join(' · '):type===1?[furigana(s.collocation[0]),...s.collocation.slice(1)].join(' · '):annotatedExamples(s.note)];
  });
  const [prompt,correct,alternativeA,alternativeB,feedback] = u.quiz;
  return [[annotatedExamples(prompt), ...[correct,alternativeA,alternativeB].map(answer=>sentenceView(answer, false)), annotatedExamples(feedback)], ...fromSessions];
}
function practice(){const u=course[week],w=u.words[card],q=questions(u)[question],idx=(week+question+1)%3;return title('复习练习')+'<div class="pills">'+link('lesson/'+(totalLessons-1),'出发前自测')+link('practice/cards','词汇卡片','btn '+(mode==='cards'?'primary':''))+link('practice/quiz','单元自测','btn '+(mode==='quiz'?'primary':''))+'</div><section class="study">'+weekSelect()+(mode==='cards'?'<div class="flash"><div class="meta">词汇卡片　'+(card+1)+' / '+u.words.length+'</div><h2 lang="ja">'+w[0]+'</h2>'+speakButton(w[0])+'<p>'+(flipped?w[1]+'　·　'+w[2]:'试着说出读音和中文意思')+'</p>'+btn(flipped?'收起释义':'查看读音与释义','flip')+'</div><div class="between">'+btn('上一张','prev')+btn('下一张','next')+'</div>':'<div class="section meta">单元自测　'+(question+1)+' / 7</div><h2>'+q[0]+'</h2>'+[0,1,2].map((_,i)=>{let x=(i+idx)%3;return btn(q[x+1],'ans-'+x,'btn choice '+(response===x?'sel':''))}).join('')+(response!==null?'<p role="status" class="answer">'+(response===0?'答对了。':'正确答案是「'+q[1]+'」。')+q[4]+'</p>'+btn(question===6?'从头再练':'下一题','advance'):''))+'</section>'}
function render(){let [page,arg,step]=location.hash.slice(1).split('/');if(!['home','plan','library','practice','lesson','dictionary'].includes(page))page='home';
if(page==='dictionary'){try{dictionaryQuery=decodeURIComponent(arg||'')}catch{dictionaryQuery=''}dictionaryLimit=16}
if(page==='library'&&categories.some(([k])=>k===arg))tab=arg;
if(page==='practice'&&['cards','quiz'].includes(arg))mode=arg;
el('nav').innerHTML=navItems.map(([k,l,svg])=>'<a href="#'+k+'" class="'+((page==='lesson'?'plan':page)===k?'active':'')+'"><i class="ico"><svg viewBox="0 0 24 24" aria-hidden="true">'+svg+'</svg></i>'+l+'</a>').join('');
el('crumb').textContent='学习手帐　/　'+(navItems.find(x=>x[0]===page)?.[1]||'每日课程');
el('date').textContent=new Intl.DateTimeFormat('zh-CN',{month:'long',day:'numeric',weekday:'long'}).format(new Date());
const n=Number(arg);el('view').innerHTML=page==='lesson'?lesson(Number.isInteger(n)&&n>=0&&n<totalLessons?n:next()):({home,plan,library,practice,dictionary}[page])();if(el('week'))el('week').value=week;if(page==='dictionary')el('term-search').value=dictionaryQuery;
if(page==='lesson'&&['0','1','2'].includes(step))el('step'+step).scrollIntoView()}
document.addEventListener('change',e=>{if(e.target.id==='week'){week=Number(e.target.value);card=question=0;response=null;flipped=false;render()}});
document.addEventListener('click',e=>{const say=e.target.closest('[data-say]')?.dataset.say;if(say){const synth=window.speechSynthesis,voice=synth?.getVoices().find(v=>v.lang.startsWith('ja'));if(!voice){alert('当前浏览器未提供日语语音。可在设备的语音设置中添加日语后再试。');return}const line=new SpeechSynthesisUtterance(say);line.lang='ja-JP';line.voice=voice;line.rate=.85;synth.cancel();synth.speak(line);return}const action=e.target.closest('[data-action]')?.dataset.action;if(!action)return;
if(action.startsWith('done-')){const n=Number(action.slice(5));done.has(n)?done.delete(n):done.add(n);try{localStorage.setItem(key,JSON.stringify([...done]))}catch{alert('浏览器无法保存进度，本次学习记录暂存在当前页面。')}}
if(action==='flip')flipped=!flipped;if(action==='prev'||action==='next'){const count=course[week].words.length;card=(card+(action==='prev'?count-1:1))%count;flipped=false}if(action.startsWith('ans-'))response=Number(action.slice(4));if(action==='advance'){question=(question+1)%7;response=null}render()});
window.speechSynthesis?.getVoices();
window.addEventListener('hashchange',()=>{window.scrollTo(0,0);render()});render();
