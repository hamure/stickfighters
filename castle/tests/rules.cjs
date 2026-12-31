// Evaluate the assembled gameplay scope in isolation, without starting Phaser.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const dir = path.join(__dirname, '..', 'out');
const html = fs.readFileSync(path.join(dir, '스틱파이터즈_캐슬브레이크_물리프로토타입.html'), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
assert.equal(scripts.length, 6);
assert(!/<script\s+src=/i.test(html));
for (const code of scripts) new vm.Script(code);
const game = scripts[4];
const boot = game.indexOf('// ---------------------------------------------------------------- boot');
assert(boot > 0);
const data = new Map();
const storage = {
  getItem: k => data.get(k) ?? null,
  setItem: (k,v) => data.set(k,String(v)),
  removeItem: k => data.delete(k)
};
function open(localStorage = storage) {
  const context = {window:{addEventListener(){}}, localStorage,
    Phaser:{Physics:{Matter:{Matter:{}}},Scene:class {}}};
  vm.runInNewContext(game.slice(0,boot) +
    'window.test={CH_KEYS,CH,BIND,menuState,saveOpts,loadRecords,saveRecords,waveList,baseBudget,sideCost,toFull,aiRepair};})();', context);
  return {...context.window.test,...context.window.SFCB};
}
const plain = value => JSON.parse(JSON.stringify(value));
const a = open();
assert.deepEqual(plain(a.CH_KEYS), ['pyro','stoner','ice','volt','mecha','hayate','bomber','nature','flare','gambler','water','replica','assassin']);
for (const id of a.CH_KEYS) assert(a.CH[id].name, id);
assert(a.waveList(10).includes('e_boss'));
assert(!a.waveList(9).includes('e_boss'));
let layout = plain(a.factoryLayout());
assert(a.validLayout(layout));
assert.equal(a.expandLayout(layout).blocks.length, 2 * layout.blocks.length);
assert(!a.validLayout({...layout,blocks:[{...layout.blocks[0],mat:'bad'}]}));
assert(a.baseBudget() >= a.sideCost(layout,0));
const ref = a.toFull(layout), damaged = plain(ref);
damaged.blocks[0].hp = 1;
a.aiRepair(damaged,0,ref,99999);
assert(damaged.blocks[0].hp > 1);
layout.blocks[0].a = 3;
assert(a.saveDefaultLayout(layout));
layout.id = 'legacy'; layout.name = '예전 배경';
delete layout.catapults; delete layout.rams;
assert(a.validLayout(layout));
storage.setItem('sfcb_layouts_v1',JSON.stringify([layout]));
a.setSel('legacy');
const bindings = plain(a.BIND);
bindings[0].l = 'KeyZ';
storage.setItem('sfg_keys_v1',JSON.stringify(bindings));
const opts = {build:false,ruins:false,party:2};
Object.assign(a.menuState,opts); a.saveOpts();
const records = {bossDmg:456,bossTime:789,wave:12};
a.saveRecords(records);
assert.deepEqual([...data.keys()].sort(),['sfcb_default_v1','sfcb_layout_sel','sfcb_layouts_v1','sfcb_opts','sfcb_records_v1','sfg_keys_v1']);
const snapshot = [...data.entries()];
const b = open();
assert.equal(b.getSel(),'legacy');
assert.equal(b.defaultLayout().blocks[0].a,3);
assert.equal(b.getLayout('legacy').name,'예전 배경');
assert.equal(b.expandLayout(b.getLayout('legacy')).rams.length,0);
assert.deepEqual(plain(b.loadRecords()),records);
assert.deepEqual(plain(b.BIND),bindings);
for(const [key,value] of Object.entries(opts)) assert.equal(b.menuState[key],value);
assert.deepEqual([...data.entries()],snapshot);
assert(b.saveUserLayout({...layout,name:'수정한 배경'}));
assert.equal(open().getLayout('legacy').name,'수정한 배경');
assert.equal(open().allLayouts().length,2);
const blocked = open({getItem(){throw Error('denied')},setItem(){throw Error('denied')}});
assert.equal(blocked.storageOK(),false);
assert.equal(blocked.getSel(),'default');
assert.equal(blocked.saveUserLayout(layout),false);
assert.equal(blocked.getLayout('legacy').name,layout.name);
console.log('PASS: script syntax, 13 characters, waves, repair, 6 save keys, legacy layouts, unavailable storage');
