const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const built = path.join(root,'out','스틱파이터즈_캐슬브레이크_물리프로토타입.html');
const url = 'http://localhost/stickfighters/castle/';
const errors = [];
async function ready(page) {
  await page.waitForFunction(() => window.__sfGame?.scene?.isActive('Title') &&
    window.__sfGame.scene.getScene('Title').t > 1 && window.SFED && window.SFCB);
  assert(await page.locator('#wrap canvas').isVisible());
}
async function battle(page, mode) {
  await page.waitForFunction(m => window.__sf?.scene.mode === m &&
    window.__sf.scene.phase === 'fight' && window.__sf.scene.frame > 120, mode);
  const result = await page.evaluate(() => {
    const s = window.__sf.scene;
    return {blocks:s.blocks.length, players:s.fighters.length, kings:s.kings.length,
      cannons:s.cannons.length, ai:s.ctrl.map(Boolean), record:s.def?.rec};
  });
  assert(result.blocks > 0);
  const defense = mode === 'boss' || mode === 'wave';
  assert.equal(result.kings,defense ? 1 : 2);
  assert.equal(result.cannons,result.kings);
  assert.equal(result.players,2);
  if (defense) {
    assert.deepEqual(result.record,{bossDmg:123,bossTime:456,wave:7});
    await page.waitForFunction(() => window.__sf.scene.enemies.length > 0);
  } else assert.deepEqual(result.ai,[mode==='watch',mode!=='2p']);
  console.log('PASS: battle',mode);
}
async function run() {
  const browser = await chromium.launch({args:['--disable-gpu']});
  try {
    const context = await browser.newContext({viewport:{width:1366,height:850}});
    context.setDefaultTimeout(60000);
    context.on('page',p => p.on('pageerror',e => {errors.push(e.message);console.error(e.stack);}));
    let source = process.env.CASTLE_PREVIOUS_HTML || path.join(root,'index.html');
    await context.route('**/*', route => route.request().url()===url
      ? route.fulfill({path:source,contentType:'text/html; charset=utf-8'}) : route.abort());
    const page = await context.newPage();
    await page.goto(url);
    await ready(page);
    const snapshot = await page.evaluate(() => {
      const custom = SFCB.factoryLayout();
      custom.id='saved'; custom.name='저장된 성'; delete custom.builtIn;
      SFCB.saveUserLayout(custom);
      SFCB.setSel('saved');
      const def = SFCB.factoryLayout();
      def.blocks[0].a=1;
      SFCB.saveDefaultLayout(def);
      localStorage.setItem('sfcb_opts',JSON.stringify({build:true,ruins:false,party:2}));
      localStorage.setItem('sfcb_records_v1',JSON.stringify({bossDmg:123,bossTime:456,wave:7}));
      localStorage.setItem('sfg_keys_v1',JSON.stringify([
        {left:'KeyA',right:'KeyZ',up:'KeyW',down:'KeyS',l:'KeyF',h:'KeyG',s:'KeyH',sp:'KeyR'},
        {left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown',l:'Numpad1',h:'Numpad2',s:'Numpad3',sp:'Enter'}
      ]));
      return {...localStorage};
    });
    source=built;
    await page.reload(); await ready(page);
    assert.deepEqual(await page.evaluate(()=>({...localStorage})),snapshot);
    assert.deepEqual(await page.evaluate(()=>[SFCB.getSel(),SFCB.defaultLayout().blocks[0].a,
      __menu.build,__menu.ruins,__menu.party]),['saved',1,true,false,2]);
    await page.keyboard.press('KeyZ');
    await page.waitForFunction(()=>__menu.p1===2);
    await page.keyboard.press('KeyE');
    await page.locator('[data-id="saved"] [data-act="edit"]').click();
    await page.locator('#edName').fill('저장된 성 수정');
    // Reproduce readable old data plus a rejected write, then retry in this tab.
    await page.evaluate(() => {
      window.originalSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key,value) {
        if(key==='sfcb_layouts_v1') throw new DOMException('Storage full','QuotaExceededError');
        return window.originalSetItem.call(this,key,value);
      };
    });
    await page.locator('#edSave').click();
    assert.match(await page.locator('#edToast').textContent(), /이 탭에만.*JSON/);
    assert.equal(await page.evaluate(()=>SFCB.getLayout('saved').name),'저장된 성 수정');
    assert.equal(await page.evaluate(()=>localStorage.getItem('sfcb_layouts_v1')),snapshot.sfcb_layouts_v1);
    await page.evaluate(()=>{Storage.prototype.setItem = window.originalSetItem;});
    await page.locator('#edSave').click();
    console.log('PASS: quota warning, unchanged persisted value, in-tab edits and retry');
    assert.equal(await page.evaluate(()=>SFCB.getLayout('saved').name),'저장된 성 수정');
    await page.reload(); await ready(page);
    assert.equal(await page.evaluate(()=>SFCB.getLayout(SFCB.getSel()).name),'저장된 성 수정');
    await page.keyboard.press('Enter'); await page.locator('#bDone').click();
    await battle(page,'ai');
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>__sf.scene.paused);
    await page.keyboard.press('KeyQ'); await ready(page);
    console.log('PASS: same-origin saves, remapped key, Fabric editor, construction, pause/exit');
    for (const args of [['2p','volt','mecha','solo'],['watch','hayate','bomber','solo'],
      ['boss','nature','flare','ai'],['wave','replica','assassin','2p']]) {
      await page.reload(); await ready(page);
      await page.evaluate(args=>window.__sfStart(...args),args);
      await battle(page,args[0]);
    }
    await page.reload(); await ready(page);
    await page.keyboard.press('KeyN');
    await page.locator('#netUI').waitFor({state:'visible'});
    await page.locator('#netIn').fill('xx');
    await page.locator('#netJoin').click();
    assert.match(await page.locator('#netMsg').innerText(),/코드/);
    await page.locator('#netClose').click();
    // Substitute only the transport. The game's own packet encoder, decoder and input run.
    await page.reload(); await ready(page);
    const guest = await context.newPage();
    await guest.goto(url); await ready(guest);
    for (const p of [page,guest]) {
      await p.evaluate(() => {
        const bus = new BroadcastChannel('castle-test');
        const handlers = {};
        const c = {on(k,fn){handlers[k]=fn},send(d){bus.postMessage({data:d})},close(){}};
        window.Peer = class {
          constructor(id) {
            this.host=typeof id==='string';
            this.events={};
            bus.onmessage=({data})=>{
              if(data.join && this.host){
                this.events.connection(c); handlers.open(); bus.postMessage({accept:true});
              }else if(data.accept && !this.host) handlers.open();
              else if(data.data !== undefined) handlers.data?.(data.data);
            };
            setTimeout(()=>this.events.open(),0);
          }
          on(k,fn){this.events[k]=fn}
          connect(){bus.postMessage({join:true});return c}
          destroy(){bus.close()}
        };
      });
      await p.keyboard.press('KeyN');
      await p.locator('#netUI').waitFor({state:'visible'});
    }
    await page.locator('#netHost').click();
    await page.waitForFunction(()=>__NET.status==='waiting');
    const code = await page.locator('#netCode').innerText();
    assert.equal(code.length,6);
    await guest.locator('#netIn').fill(code); await guest.locator('#netJoin').click();
    await guest.waitForFunction(()=>__NET.connected && __sfGame.scene.isActive('NetView') &&
      __sfGame.scene.getScene('NetView').tPool.length>0);
    await page.waitForFunction(()=>!window.__SF_UI_OPEN);
    await guest.keyboard.press('ArrowRight');
    await page.waitForFunction(()=>__menu.p2===2);
    console.log('PASS: lobby validation and simulated two-page network frame/input transfer');
    await guest.close(); await page.close();
    const offline = await browser.newPage({viewport:{width:844,height:390},hasTouch:true,offline:true});
    offline.setDefaultTimeout(60000);
    offline.on('pageerror',e=>errors.push(e.message));
    await offline.goto(pathToFileURL(built).href); await ready(offline);
    assert.deepEqual(errors,[]);
    console.log('PASS: standalone offline startup at 844x390; no page errors');
  } finally { await browser.close(); }
}
run().catch(e=>{console.error(e);process.exitCode=1});
