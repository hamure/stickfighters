const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const fs = require('node:fs');
(async () => {
  fs.mkdirSync('shots',{recursive:true});
  const browser = await chromium.launch({args:['--disable-gpu']});
  const failures = [];
  const saves = JSON.stringify({b:[{up:'KeyQ',left:'KeyA',right:'KeyD',l:'KeyF'},{up:'ArrowUp',l:'Comma'}],a:[{},{}]});
  const tasks = {
    castle:'castle/index.html', classic:'classic/index.html', v2:'game/dist/스틱파이터즈.html',
    stage:'game/dist/배경편집기.html', character:'game/dist/캐릭터편집기.html'
  };
  for (const [name,file] of Object.entries(tasks)) {
    const p = await browser.newPage({viewport:{width:1440,height:810}});
    const shot = k=>p.screenshot({path:'shots/'+name+'-'+k+'.jpg',quality:94});
    const mode = m=>p.waitForFunction(m=>window.__game?.mode===m,m);
    const press = k=>p.keyboard.press(k,{delay:100});
    p.on('pageerror',e=>{console.error(name,e);failures.push(e.message)});
    try {
      await p.context().setOffline(true);
      await p.goto(pathToFileURL(file).href);
      if (name==='castle') {
        await p.waitForFunction(()=>window.__sfGame?.scene?.isActive('Title') && window.__sfGame.scene.getScene('Title').t>10);
        await shot('menu');
        await p.evaluate(()=>window.__sfStart('watch','hayate','bomber','solo'));
        await p.waitForFunction(()=>window.__sf?.scene.phase==='fight' && window.__sf.scene.frame>215);
        await shot('play');
      } else if (['v2','classic'].includes(name)) {
        await mode('menu');
        await p.evaluate(s=>localStorage.sfg_keys_v2=s,saves);
        await p.reload();
        await mode('menu');
        await p.waitForTimeout(650);
        await shot('menu');
        await press('Enter');
        if (name==='v2') {await mode('diff');await press('Enter')}
        await mode('select');
        await p.waitForTimeout(450);
        await shot('select');
        await press('q');
        await p.waitForFunction(()=>window.__game.cs[0].done);
        if (name==='classic') await press('ArrowUp');
        else {await mode('stage');await p.waitForTimeout(400);await press('Enter')}
        await mode('fight');
        await p.keyboard.down('d');
        await p.waitForTimeout(750);
        await p.keyboard.up('d');
        await press('f');
        await shot('play');
        assert.equal(await p.evaluate(()=>localStorage.sfg_keys_v2),saves);
      } else {
        await p.locator('canvas').first().waitFor({state:'attached'});
        await p.waitForTimeout(500);
        await shot('editor');
      }
      console.log(name,'OK');
    } catch(e) {
      console.error(name,e.message,await p.evaluate(()=>window.__game?.mode));
      failures.push(name); await shot('error');
    } finally {await p.close()}
  }
  await browser.close();
  assert.deepEqual(failures,[]);
})().catch(e=>{console.error(e);process.exitCode=1});
