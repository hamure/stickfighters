window.SFCB = {
  W: W, H: H, G: G, U: U, FONT: FONT, MAT: MAT, MATCOST: MATCOST, SIEGE_COST: SIEGE_COST, blockCost: blockCost,
  defaultLayout: defaultLayout, allLayouts: allLayouts, getLayout: getLayout, validLayout: validLayout, expandLayout: expandLayout,
  getSel: getSel, setSel: setSel,
  newId: function () { return 'L' + Date.now().toString(36) + Math.floor(Math.random() * 1e5).toString(36); },
  saveUserLayout: function (L) {
    var c = cleanLayout(L), arr = loadLayouts(), i = -1;
    for (var j = 0; j < arr.length; j++) if (arr[j].id === c.id) i = j;
    if (i >= 0) arr[i] = c; else arr.push(c);
    return saveLayouts(arr);
  },
  factoryLayout: factoryLayout,
  saveDefaultLayout: function (L) {
    var c = cleanLayout(L); c.id = 'default'; c.name = '기본';
    return writeLayoutValue(DEFAULT_KEY, JSON.stringify(c));
  },
  resetDefaultLayout: function () { return writeLayoutValue(DEFAULT_KEY, null); },
  deleteLayout: function (id) {
    var selected = getSel() === id;
    var ok = saveLayouts(loadLayouts().filter(function (x) { return x.id !== id; }));
    if (selected && !setSel('default')) ok = false;
    return ok;
  },
  storageOK: function () { try { localStorage.setItem('sfcb_t', '1'); localStorage.removeItem('sfcb_t'); return true; } catch (e) { return false; } }
};

