/* 슝 지도를 페이지에 끼우고 페이지 손짓으로 움직인다.
   지도(iframe)는 직접 누를 수 없고, 위의 덮개가 손짓을 받아 자리(카메라)를 보낸다 — 세로 쓸기 · 휠은 페이지 스크롤 그대로 */
const MAP_URL='https://map.syung.novum-lab.com',CROP_TOP=64,CROP_BOTTOM=48,TILE=512,FOV=0.6435011087932844;
const REDUCED=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(value,low,high)=>Math.min(high,Math.max(low,value));
const rad=degree=>degree*Math.PI/180;
const mercator=(lng,lat)=>[(lng+180)/360,(1-Math.log(Math.tan(Math.PI/4+rad(lat)/2))/Math.PI)/2];
const unmercator=(east,south)=>[east*360-180,Math.atan(Math.sinh(Math.PI*(1-2*south)))*180/Math.PI];
const mixAngle=(from,to,amount)=>from+(((to-from)%360+540)%360-180)*amount;
const soon=step=>setTimeout(()=>step(performance.now()),4);
const FOLLOW_MS=24,LOAD_LIMIT_MS=20000;
const ease=amount=>amount<.5?4*amount**3:1-(-2*amount+2)**3/2;

class LiveMap{
  constructor(stage,start){
    this.stage=stage;this.camera={mode:'basic',...start};this.shown={...this.camera};this.chasing=0;this.ready=false;this.touched=false;this.listeners=[];
    this.grab=stage.querySelector('.grab');this.flight=null;
    if(REDUCED)this.offerStart();else this.load();
  }
  offerStart(){
    const button=document.createElement('button');button.type='button';button.className='wake';button.textContent=this.stage.dataset.wake;
    button.addEventListener('click',()=>{button.remove();this.load()});this.stage.append(button);
  }
  async load(){
    // 지도가 준비됐다는 알림을 페이지가 받을 수 없어, 주소가 닿는지 먼저 보고 띄운 뒤 잠시 기다려 멈춘 그림을 걷는다
    if(!document.createElement('canvas').getContext('webgl2'))return this.fail();
    this.showLoading();
    try{await fetch(MAP_URL+'/',{mode:'no-cors',signal:AbortSignal.timeout(8000)})}catch{return this.fail()}
    const frame=document.createElement('iframe');
    frame.src=MAP_URL+this.stage.dataset.map;frame.title=this.stage.dataset.title;frame.tabIndex=-1;frame.setAttribute('aria-hidden','true');
    this.frame=frame;this.fit();
    const limit=setTimeout(()=>this.fail(),LOAD_LIMIT_MS);
    frame.addEventListener('load',()=>{
      clearTimeout(limit);
      // 지도는 0.6초 멈춰 있어야 열차 자료를 받는다 — 그보다 드물게 보내고, 도는 화면은 받은 뒤에 시작한다
      const beat=setInterval(()=>{if(!this.flight)this.send()},1200);
      setTimeout(()=>{this.ready=true;this.loading.remove();this.stage.classList.add('on');this.changed()},3500);
      setTimeout(()=>{this.settled=true},6500);
      setTimeout(()=>clearInterval(beat),15000);
    },{once:true});
    this.stage.querySelector('.poster').after(frame);
  }
  /* lift 만큼 지도 가운데를 위로 올린다(아래에 글이 놓일 때) */
  fit(){const above=CROP_TOP+2*(this.lift??0);if(this.frame)this.frame.style.cssText=`top:${-above}px;height:calc(100% + ${above+CROP_BOTTOM}px)`}
  showLoading(){
    this.loading=document.createElement('p');this.loading.className='loading';this.loading.setAttribute('role','status');this.loading.textContent=this.stage.dataset.loading;
    this.stage.append(this.loading);
  }
  /* 못 불러오면 로딩 표시를 걷고 멈춘 그림만 남긴다 — 늦게 온 지도가 다시 켜지지 않게 틀도 뺀다 */
  fail(){this.loading?.remove();this.frame?.remove();this.frame=null;this.stage.classList.add('off')}
  send(){this.frame?.contentWindow?.postMessage(JSON.stringify({type:'restoreView',...this.shown}),MAP_URL)}
  onChange(listener){this.listeners.push(listener)}
  changed(){for(const listener of this.listeners)listener(this.camera)}
  set(next){
    Object.assign(this.camera,next);const camera=this.camera;
    camera.lat=clamp(camera.lat,37.2,37.85);camera.lng=clamp(camera.lng,126.5,127.5);camera.zoom=clamp(camera.zoom,10.5,16.8);
    if(REDUCED||!this.ready){Object.assign(this.shown,camera);this.send()}else this.chase();
    this.changed();
  }
  /* 지도와 페이지는 그리는 박자가 달라 한 장에 명령이 0번이나 2번 가면 끊겨 보인다 — 손을 따라가는 자리를 화면보다 촘촘히(4ms) 보낸다 */
  chase(){
    if(this.chasing)return;let before=performance.now();
    const step=now=>{
      const goal=this.camera,shown=this.shown,part=1-Math.exp((before-now)/FOLLOW_MS);before=now;
      for(const key of ['lat','lng','zoom','pitch'])shown[key]+=(goal[key]-shown[key])*part;
      shown.bearing=mixAngle(shown.bearing,goal.bearing,part);shown.mode=goal.mode;
      const rest=Math.hypot(goal.lng-shown.lng,goal.lat-shown.lat)*2**goal.zoom+Math.abs(goal.zoom-shown.zoom)*300+Math.abs(goal.pitch-shown.pitch)*10+Math.abs(mixAngle(0,goal.bearing-shown.bearing,1))*10;
      if(rest<.05)Object.assign(shown,goal);
      this.send();this.chasing=rest<.05?0:soon(step);
    };
    this.chasing=soon(step);
  }
  stop(){clearTimeout(this.flight);this.flight=null}
  fly(target,duration=2600){
    this.stop();
    if(REDUCED||!this.ready){this.set(target);return}
    const from={...this.camera},to={...from,...target},[eastA,southA]=mercator(from.lng,from.lat),[eastB,southB]=mercator(to.lng,to.lat);
    const screens=Math.hypot(eastB-eastA,southB-southA)*TILE*2**Math.min(from.zoom,to.zoom)/this.stage.clientWidth;
    const lift=clamp(Math.log2(screens+1)*.75,0,2.4),began=performance.now();
    const step=now=>{
      const amount=clamp((now-began)/duration,0,1),part=ease(amount),[lng,lat]=unmercator(eastA+(eastB-eastA)*part,southA+(southB-southA)*part);
      this.set({lng,lat,mode:target.mode??this.camera.mode,zoom:from.zoom+(to.zoom-from.zoom)*part-lift*Math.sin(Math.PI*part),pitch:from.pitch+(to.pitch-from.pitch)*part,bearing:mixAngle(from.bearing,to.bearing,part)});
      this.flight=amount<1?soon(step):null;
    };
    this.flight=soon(step);
  }
  pan(right,down){
    const {lng,lat,zoom,pitch,bearing}=this.camera,scale=TILE*2**zoom,turn=rad(bearing),far=down/Math.cos(rad(pitch)),[east,south]=mercator(lng,lat);
    const [nextLng,nextLat]=unmercator(east-(right*Math.cos(turn)-far*Math.sin(turn))/scale,south-(right*Math.sin(turn)+far*Math.cos(turn))/scale);
    this.set({lng:nextLng,lat:nextLat});
  }
  /* keep = 날아가던 이동은 끊지 않는다(모드만 바꿀 때 — 끊으면 고른 역에 닿기 전에 멈춘다) */
  touch(keep=false){if(!keep)this.stop();if(!this.touched){this.touched=true;this.stage.classList.add('touched')}}
  /* 끌기 = 옮기기 · 두 손가락 = 크기와 방향 · Ctrl(⌘)+휠 = 크기 · 화살표 = 옮기기 */
  handle(){
    const grab=this.grab,points=new Map();let speed=[0,0],last=0,glide=0;
    const pair=()=>{const [first,second]=[...points.values()];return {gap:Math.hypot(second.x-first.x,second.y-first.y),angle:Math.atan2(second.y-first.y,second.x-first.x)*180/Math.PI}};
    grab.addEventListener('pointerdown',event=>{if(event.button)return;clearTimeout(glide);this.stop();grab.setPointerCapture(event.pointerId);points.set(event.pointerId,{x:event.clientX,y:event.clientY});speed=[0,0];last=performance.now()});
    // 크롬은 화면 박자를 기다리지 않는 pointerrawupdate 가 있다(https 에서만)
    grab.addEventListener('onpointerrawupdate' in grab?'pointerrawupdate':'pointermove',event=>{
      const point=points.get(event.pointerId);if(!point)return;
      const right=event.clientX-point.x,down=event.clientY-point.y;
      if(points.size===2){const before=pair();point.x=event.clientX;point.y=event.clientY;const after=pair();this.touch();this.set({zoom:this.camera.zoom+Math.log2(after.gap/before.gap||1),bearing:mixAngle(this.camera.bearing,this.camera.bearing-(after.angle-before.angle),1)});return}
      if(!right&&!down)return;
      point.x=event.clientX;point.y=event.clientY;this.touch();this.pan(right,down);
      const now=performance.now(),span=Math.max(1,now-last),part=1-Math.exp(-span/30);speed=[speed[0]+(right/span-speed[0])*part,speed[1]+(down/span-speed[1])*part];last=now;
    });
    const release=event=>{
      if(!points.delete(event.pointerId)||points.size||REDUCED||performance.now()-last>60)return;
      let before=performance.now();
      const slide=now=>{const span=now-before,slow=Math.exp(-span/220);before=now;speed=speed.map(value=>value*slow);if(Math.hypot(...speed)<.025)return;this.pan(speed[0]*span,speed[1]*span);glide=soon(slide)};glide=soon(slide);
    };
    grab.addEventListener('pointerup',release);grab.addEventListener('pointercancel',event=>points.delete(event.pointerId));
    grab.addEventListener('wheel',event=>{if(!event.ctrlKey&&!event.metaKey)return;event.preventDefault();this.touch();this.set({zoom:this.camera.zoom-event.deltaY*.01})},{passive:false});
    grab.addEventListener('keydown',event=>{const move={ArrowLeft:[80,0],ArrowRight:[-80,0],ArrowUp:[0,80],ArrowDown:[0,-80]}[event.key];if(!move)return;event.preventDefault();this.touch();this.pan(...move)});
    for(const button of this.stage.querySelectorAll('[data-turn],[data-zoom]'))button.addEventListener('click',()=>{this.touch();this.fly({bearing:this.camera.bearing+Number(button.dataset.turn??0),zoom:clamp(this.camera.zoom+Number(button.dataset.zoom??0),10.5,16.8)},500)});
  }
  /* 손대기 전에는 천천히 돈다. 화면 밖 · 숨은 탭에서는 쉰다 */
  idle(perSecond=1.6){
    if(REDUCED)return;let seen=true,before=performance.now();
    new IntersectionObserver(([entry])=>{seen=entry.isIntersecting}).observe(this.stage);
    const step=now=>{const span=Math.min(50,now-before);before=now;if(this.touched)return;const awake=seen&&!document.hidden;if(awake&&this.settled&&!this.flight)this.set({bearing:this.camera.bearing+perSecond*span/1000});if(awake)soon(step);else setTimeout(()=>step(performance.now()),300)};
    soon(step);
  }
  /* 지도와 같은 원근으로 [경도, 위도] → 무대 안 화면 자리. 카메라 뒤면 null */
  project([lng,lat]){
    const {zoom,pitch,bearing}=this.camera,scale=TILE*2**zoom,[eastC,southC]=mercator(this.camera.lng,this.camera.lat),[east,south]=mercator(lng,lat);
    const width=this.frameWidth??this.stage.clientWidth,lift=this.lift??0,height=this.stage.clientHeight+CROP_TOP+CROP_BOTTOM+2*lift,far=height/2/Math.tan(FOV/2);
    const right=(east-eastC)*scale,down=(south-southC)*scale,turn=rad(bearing),tilt=rad(pitch);
    const across=right*Math.cos(turn)+down*Math.sin(turn),along=-right*Math.sin(turn)+down*Math.cos(turn),depth=far-along*Math.sin(tilt);
    if(depth<far*.12)return null;
    return [width/2+across*far/depth,height/2-CROP_TOP-2*lift+along*Math.cos(tilt)*far/depth];
  }
}
