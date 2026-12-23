/* 자주 묻는 질문(한 노선의 역 — 누른 역으로 슝이 달려가 서고 답이 펼쳐진다)과 맨 아래 구역(그 노선이 내려와 꺾이고 끝 역이 커지며 지도가 열린다).
   live.js(LiveMap) 뒤에 부른다. 스크립트가 꺼져 있으면 질문은 브라우저 기본 여닫기로 열린다 */
{
const still=matchMedia('(prefers-reduced-motion: reduce)').matches,phone=matchMedia('(max-width:820px)');
const faq=document.querySelector('.faq'),car=faq.querySelector('.car'),CLOSE_MS=320;

/* details/summary 는 그대로 두고 답만 감싼다. 여는 중 · 닫는 중은 is-open 이 맡고(CSS 전환이라 도중에 다시 눌러도 그 자리에서 되돌아간다), 닫힘이 끝난 뒤에야 open 을 뗀다 */
/* 슝은 누른 역으로 간다 — 답이 펼쳐지며 역 자리가 바뀌어도 매 프레임 따라간다 */
let goalItem=null,spot=null,until=0,frame=0,before=0;
const goal=()=>goalItem?goalItem.offsetTop+goalItem.querySelector('summary').offsetHeight/2:car.offsetHeight/2+2;
const step=now=>{
  const want=goal(),pull=still||spot===null?1:1-Math.exp(-(now-before)/85);before=now;
  spot=(spot??want)+(want-(spot??want))*pull;
  const near=Math.abs(want-spot)<1.5;
  car.style.translate=`0 ${spot}px`;
  if(now<until||!near)frame=requestAnimationFrame(step);else{spot=want;car.style.translate=`0 ${spot}px`}
};
const chase=()=>{until=performance.now()+700;before=performance.now();cancelAnimationFrame(frame);frame=requestAnimationFrame(step)};

for(const details of faq.querySelectorAll('details')){
  const summary=details.querySelector('summary'),answer=details.querySelector('p');
  const shell=document.createElement('div'),inner=document.createElement('div');shell.className='ans';inner.className='in';
  answer.replaceWith(shell);inner.append(answer);shell.append(inner);
  let timer=0;
  const set=want=>{
    clearTimeout(timer);
    if(want){details.open=true;details.offsetWidth;details.classList.add('is-open')}
    else{details.classList.remove('is-open');timer=setTimeout(()=>{details.open=false},still?0:CLOSE_MS)}
    goalItem=details;chase();
  };
  summary.addEventListener('click',event=>{event.preventDefault();set(!details.classList.contains('is-open'))});
  // 브라우저가 스스로 연 경우(페이지 안 찾기 등)
  details.addEventListener('toggle',()=>{if(details.open&&!details.classList.contains('is-open'))set(true)});
}
faq.classList.add('fold');

new ResizeObserver(chase).observe(faq);

/* 맨 아래 — 질문 노선(.rail)이 그대로 내려와 꺾여 끝 역으로 간다. 컴퓨터는 운영 지도, 휴대폰은 대기 그림만.
   지도 자리는 첫 화면의 첫 역과 같다 — 대기 그림(.live .poster)이 그 자리를 찍은 것이라 지도가 켜져도 같은 곳이 보인다 */
const port=document.querySelector('.port'),hole=port.querySelector('.hole'),way=port.querySelector('.way path'),rider=port.querySelector('.rider'),rail=faq.querySelector('.rail');
const lay=()=>{
  const base=port.getBoundingClientRect(),line=rail.getBoundingClientRect();
  const lineX=line.left+line.width/2-base.left,middleY=parseFloat(getComputedStyle(port).getPropertyValue('--midy')),middleX=hole.offsetLeft+hole.offsetWidth/2;
  const radius=Math.min(56,(middleX-lineX)/2),bend=`M${lineX} 0V${middleY-radius}Q${lineX} ${middleY} ${lineX+radius} ${middleY}`;
  way.setAttribute('d',`${bend}H${middleX}`);
  rider.style.offsetPath=`path('${bend}H${Math.max(lineX+radius,hole.offsetLeft+8)}')`;
};
new ResizeObserver(lay).observe(port);new ResizeObserver(lay).observe(faq);
let map=null;
new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting||map||phone.matches)return;
  const [lat,lng,zoom,pitch,bearing]=JSON.parse(document.querySelector('#places button').dataset.view);
  map=new LiveMap(hole,{lat,lng,zoom,pitch,bearing});map.idle(1.1);
},{rootMargin:'700px'}).observe(port);
/* 구역의 40% 가 보이면 연다. 창이 낮아 40% 가 다 들어올 수 없으면(구역 740px 에 창 296px 미만) 창 높이의 80% 만큼 보일 때 연다 */
let inside=false;
const STEPS=16;
new IntersectionObserver(([entry])=>{
  const need=Math.min(entry.boundingClientRect.height*.4,(entry.rootBounds?.height??innerHeight)*.8);
  if(entry.intersectionRect.height>=need-1&&!inside){inside=true;port.classList.add('go-in')}
  if(!entry.isIntersecting&&inside){inside=false;port.classList.remove('go-in')}
},{threshold:Array.from({length:STEPS+1},(unused,index)=>index*.4/STEPS)}).observe(port);
}
