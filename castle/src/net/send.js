// ---------------------------------------------------------------- 화면 보내기 (호스트)
function netActiveScene() {
  var list = game.scene.getScenes(true);
  for (var i = list.length - 1; i >= 0; i--) if (list[i].sys.settings.key !== 'NetView') return list[i];
  return null;
}
function netSerialize(sc) {
  var objs = [], nums = [], styles = {}, skeys = {}, sid = 0;
  sc.children.list.forEach(function (o) {
    if (o.type === 'Graphics') {
      var cb = o.commandBuffer, n = cb.length;
      for (var i = 0; i < n; i++) { var v = cb[i]; nums.push(v === true ? 1 : v === false ? 0 : v); }
      objs.push(['g', o.depth, o.cameraFilter, o.alpha, o.visible ? 1 : 0, n]);
    } else if (o.type === 'Text') {
      if (o.mask || !o.visible || o.alpha <= 0.01 || !o.text) return;
      var st = o.style, sj = JSON.stringify([st.fontFamily, st.fontSize, st.fontStyle, st.color, st.stroke, st.strokeThickness, st.align, o.lineSpacing, st.wordWrapWidth || 0]);
      if (skeys[sj] === undefined) { skeys[sj] = sid; styles[sid] = JSON.parse(sj); sid++; }
      objs.push(['t', o.depth, o.cameraFilter, o.text, Math.round(o.x * 10) / 10, Math.round(o.y * 10) / 10, o.originX, o.originY, Math.round(o.scaleX * 1000) / 1000, Math.round(o.scaleY * 1000) / 1000, Math.round(o.alpha * 100) / 100, Math.round(o.rotation * 1000) / 1000, skeys[sj]]);
    }
  });
  var cams = sc.cameras.cameras.map(function (c) { var se = c.shakeEffect; return [Math.round(c.scrollX * 10) / 10, Math.round(c.scrollY * 10) / 10, c.zoom, se && se.isRunning ? se._offsetX : 0, se && se.isRunning ? se._offsetY : 0]; });
  var meta = JSON.stringify({ k: sc.sys.settings.key, bg: sc === S || sc.sys.settings.key === 'Battle' ? '#fdfdfb' : '#222', cams: cams, o: objs, st: styles, a: NET.aud });
  NET.aud = [];
  var mb = new TextEncoder().encode(meta), f = new Float32Array(nums);
  var out = new Uint8Array(4 + mb.length + f.byteLength), dv = new DataView(out.buffer);
  dv.setUint32(0, mb.length); out.set(mb, 4); out.set(new Uint8Array(f.buffer), 4 + mb.length);
  return out;
}
function netZip(u8) {
  if (typeof CompressionStream === 'undefined') return Promise.resolve({ z: 0, b: u8 });
  var cs = new CompressionStream('deflate'), w = cs.writable.getWriter(); w.write(u8); w.close();
  return new Response(cs.readable).arrayBuffer().then(function (b) { return { z: 1, b: new Uint8Array(b) }; });
}
function netUnzip(z, u8) {
  if (!z) return Promise.resolve(u8);
  var ds = new DecompressionStream('deflate'), w = ds.writable.getWriter(); w.write(u8); w.close();
  return new Response(ds.readable).arrayBuffer().then(function (b) { return new Uint8Array(b); });
}
function netHostSend() {
  if (!netHost() || NET.busy) return;
  NET.sendT++; if (NET.sendT % 2) return;                     // 초당 30번
  var dc = NET.conn && NET.conn.dataChannel;
  if (dc && dc.bufferedAmount > 600000) return;                 // 회선이 밀리면 이번 화면은 건너뜀
  var sc = netActiveScene(); if (!sc) return;
  var raw;
  try { raw = netSerialize(sc); } catch (e) { return; }
  NET.busy = true;
  netZip(raw).then(function (r) {
    NET.busy = false;
    if (!netHost()) return;
    var pkt = new Uint8Array(r.b.length + 1); pkt[0] = r.z; pkt.set(r.b, 1);
    try { NET.conn.send(pkt.buffer); } catch (e) {}
  }, function () { NET.busy = false; });
}

