const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({args:['--disable-gpu']});
 try{
 const root='http://127.0.0.1:8123/arcade/play.html?game=';
 const pc=await browser.newPage({hasTouch:true});
 await pc.goto(root+'classic');
 await pc.waitForURL('**/classic/');
 assert.equal(await pc.locator('#pads').count(),0);
 await pc.close();
 for(const game of ['classic','castle','v2']){
  const p=await browser.newPage({viewport:{width:900,height:390},hasTouch:true,isMobile:true,userAgent:'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Mobile'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(root+game);
  await p.waitForSelector('.stick');
  const f=p.frames()[1];
  await f.waitForSelector('canvas:visible');
  await f.evaluate(()=>{window.log=[];for(const t of ['keydown','keyup'])addEventListener(t,e=>log.push(t+e.code))});
  assert.equal(await p.locator('.stick').count(),1);
  await p.getByText('2인용').tap();
  const c=await p.context().newCDPSession(p);
  async function touch(type,points){await c.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:points})}
  const points=[];
  for(const [i,sel] of ['.stick','.a','.stick','.b'].entries()){
   const b=await p.locator(sel).nth(i>>1).boundingBox();
   points.push({x:b.x+b.width*(sel==='.stick'?.83:.5),y:b.y+b.height/2,id:i+1});
  }
  await touch('Start',points);
  await touch('End',[]);
  const log=await f.evaluate(()=>window.log);
  for(const code of ['KeyD','KeyF','ArrowRight','Numpad2'])for(const t of ['keydown','keyup'])assert(log.includes(t+code),JSON.stringify(log));
  await touch('Start',[points[3]]);
  await touch('Cancel',[]);
  await p.waitForFunction(()=>!document.querySelector('.on'));
  await p.setViewportSize({width:360,height:780});
  const boxes=await p.locator('section button').evaluateAll(bs=>bs.map(b=>b.getBoundingClientRect().toJSON()));
  for(const [i,a] of boxes.entries()){
   assert(a.left>=0 && a.right<=360 && a.bottom<=780);
   for(const b of boxes.slice(i+1))assert(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom);
  }
  await p.getByText('1인용').tap();
  assert.equal(await p.locator('.stick').count(),1);
  assert.deepEqual(errors,[]);
  console.log(game,'canvas, multi-touch, release, cancel, portrait, mode switch OK');
  await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
