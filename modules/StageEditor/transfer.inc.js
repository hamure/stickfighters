  // ------------------------------------------------------------ 가져오기·내보내기
  pickFile(accept) { const f = $(this.el, '[data-k=file]'); f.accept = accept || '.json,application/json,image/*,.svg'; f.value = ''; f.click(); }
  async importFiles(files) {
    let stages = 0, objs = 0;
    for (const file of Array.from(files)) {
      const name = file.name.toLowerCase();
      try {
        const isImg = file.type.startsWith('image/') || /\.(png|jpe?g|gif|webp|bmp|svg)$/.test(name);
        if (name.endsWith('.json') || file.type === 'application/json' || !isImg) {
          const list = parseStageFile(await file.text());
          list.forEach((s) => { if (loadCustom().some((q) => q.id === s.id)) s.id = newId(); upsertCustom(s); stages++; });
          if (list.length === 1 && !this.dirty) await this.loadStage(list[0]);
        } else if (name.endsWith('.svg') || file.type === 'image/svg+xml') {
          const { objects, options } = await loadSVGFromString(await file.text());
          const g = util.groupSVGElements(objects.filter(Boolean), options);
          this.fitInto(g, 700); g.set({ sfName: file.name.replace(/\.svg$/i, '').slice(0, 20), sfLayer: 'back' }); this.canvas.add(g); this.canvas.setActiveObject(g); objs++;
        } else if (file.type.startsWith('image/')) {
          const url = await this.shrinkImage(file);
          const img = await FabricImage.fromURL(url);
          this.fitInto(img, 800); img.set({ sfName: file.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 20), sfLayer: 'back' }); this.canvas.add(img); this.canvas.setActiveObject(img); objs++;
        }
      } catch (e) { console.warn(e); this.toast('"' + file.name + '"을(를) 불러오지 못했어요'); }
    }
    this.canvas.requestRenderAll();
    if (stages) { this.toast('배경 ' + stages + '개를 목록에 넣었어요'); if (this.libOpen) this.showLibrary(); }
    else if (objs) this.toast('그림 ' + objs + '개를 넣었어요');
  }
  fitInto(o, max) { const s = Math.min(1, max / Math.max(o.width * o.scaleX, o.height * o.scaleY)); const vc = this.viewCenter(); o.set({ scaleX: o.scaleX * s, scaleY: o.scaleY * s, originX: 'center', originY: 'center', left: vc.x, top: vc.y }); o.setCoords(); }
  shrinkImage(file) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => {
        const im = new Image();
        im.onload = () => {
          const s = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas');
          c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          res(c.toDataURL(file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', 0.88));
        };
        im.onerror = rej; im.src = fr.result;
      };
      fr.onerror = rej; fr.readAsDataURL(file);
    });
  }
  async exportAs(kind) {
    const st = await this.buildStageData();
    const nm = safeName(st.name);
    if (kind === 'json') { await saveFile(nm + '.json', stageFileText(st), 'application/json'); this.toast('JSON 파일로 내보냈어요 (게임·편집기의 가져오기로 불러와요)'); }
    else if (kind === 'png') {
      const r = await renderStage(st), c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d'); g.drawImage(baseCanvas(st.base, st.baseColor), 0, 0); g.drawImage(r.back, 0, 0); if (r.front) g.drawImage(r.front, 0, 0);
      await saveFile(nm + '.png', dataURLtoBlob(c.toDataURL('image/png')), 'image/png'); this.toast('PNG 그림으로 내보냈어요');
    } else if (kind === 'svg') {
      const c = this.canvas, v = c.viewportTransform.slice(), hidden = c.getObjects().filter((o) => o.sfKind === 'spawn');
      hidden.forEach((o) => { o.visible = false; });
      c.backgroundImage.excludeFromExport = false;
      const svg = c.toSVG({ width: W, height: H, viewBox: { x: 0, y: 0, width: W, height: H } });
      c.backgroundImage.excludeFromExport = true; hidden.forEach((o) => { o.visible = true; }); c.setViewportTransform(v);
      await saveFile(nm + '.svg', svg, 'image/svg+xml'); this.toast('SVG(벡터 그림)로 내보냈어요');
    }
  }
