    /*
     * PRESENT MODE (roadmap Step 9.1, Build 2026-12-18h)
     * Shows the worksheet full screen, one question at a time, sized to fill the screen. Each slide is the question's
     * own card, drawn the way it prints (no editing controls, no answer space), so it looks like the paper copy.
     *   → / Space / PageDown / Enter : next        ← / PageUp / Backspace : previous
     *   Home / End : first / last                   A : show or hide the answer (hidden again on every new slide)
     *   Esc : leave (leaving full screen also leaves present mode)
     * A section heading gets its own slide. The worksheet directions, if any, are the first slide.
     * Nothing on screen shows the answer key unless A is pressed; the answer slide is drawn only then.
     * Feedback 2026-12-18: 1–4 questions per slide (keys 1–4 or the "Per slide" button; remembered on this device).
     * Questions are grouped in order and a group never runs past a section heading. 2 sit side by side, 3 in a row,
     * 4 in a 2 × 2 grid.
     * Feedback 2026-12-18 (TV): + / − zoom in and out (A− and A+ on the bar, 0 resets; remembered on this device), for
     * reading from the back of the room. Zooming in narrows the page so text rewraps bigger; if it still doesn't fit,
     * the slide scrolls (↑ ↓ scroll first, then move to the next slide). Faint lines separate questions on a slide.
     */
    let presentState = null;
    const PRESENT_PER_SLIDE_KEY = 'math_forge_present_per_slide';

    /*
     * Feedback 2026-12-18 (second): slide layouts. 3 questions default to 2 on top and 1 wide below; L or the Layout
     * button cycles the arrangements for the number of questions on the slide (remembered on this device).
     * cols = grid columns; span = per question, [gridColumn, gridRow] ('' leaves it to the grid).
     */
    const PRESENT_LAYOUT_KEY = 'math_forge_present_layout';
    const PRESENT_LAYOUTS = {
      2: [
        { id: 'side', name: 'Side by side', cols: 2, span: [] },
        { id: 'stack', name: 'Stacked', cols: 1, span: [] },
      ],
      3: [
        { id: '2-1', name: '2 + 1 wide', cols: 2, span: [null, null, ['1 / -1', '']] },
        { id: '1-2', name: '1 wide + 2', cols: 2, span: [['1 / -1', ''], null, null] },
        { id: 'tall', name: '1 tall + 2', cols: 2, span: [['1', '1 / span 2'], ['2', '1'], ['2', '2']] },
        { id: 'row', name: 'In a row', cols: 3, span: [] },
      ],
      4: [{ id: 'grid', name: '2 × 2', cols: 2, span: [] }],
    };
    function presentLayoutChoices() {
      try { return JSON.parse(localStorage.getItem(PRESENT_LAYOUT_KEY)) || {}; } catch (err) { return {}; }
    }
    function presentLayoutFor(n) {
      const list = PRESENT_LAYOUTS[n];
      if (!list) return null;
      return list.find(l => l.id === presentLayoutChoices()[n]) || list[0];
    }
    function presentCycleLayout() {
      if (!presentState) return;
      const slide = presentState.slides[presentState.at];
      const n = slide.kind === 'question' ? slide.items.length : 0;
      const list = PRESENT_LAYOUTS[n];
      if (!list || list.length < 2) return;
      const cur = presentLayoutFor(n);
      const next = list[(list.indexOf(cur) + 1) % list.length];
      const choices = presentLayoutChoices();
      choices[n] = next.id;
      try { localStorage.setItem(PRESENT_LAYOUT_KEY, JSON.stringify(choices)); } catch (err) {}
      logAction(`present mode: layout ${next.id} for ${n}`);
      presentDraw();
    }

    function presentPerSlide() {
      const n = Number(localStorage.getItem(PRESENT_PER_SLIDE_KEY));
      return n >= 1 && n <= 4 ? n : 1;
    }

    function presentSlides(perSlide) {
      const slides = [];
      const dir = worksheetDirectionsHTML();
      if (richHasContent(dir)) slides.push({ kind: 'directions', items: [] });
      let group = null;
      problems.forEach((prob, index) => {
        if (isSection(prob)) { group = null; slides.push({ kind: 'section', items: [{ prob, index }] }); return; }
        if (!group || group.items.length >= perSlide) { group = { kind: 'question', items: [] }; slides.push(group); }
        group.items.push({ prob, index });
      });
      return slides;
    }

    // A card drawn as it prints, with or without the answer key
    function presentCardHTML(slide, withKey) {
      if (slide.kind === 'directions') {
        const title = (document.getElementById('worksheet-title-input')?.value || '').trim();
        return `<div class="present-title-slide">${title ? `<div class="present-title">${escapeXML(title)}</div>` : ''}
          <div class="present-directions math-doc"><span class="font-bold">Directions:</span> ${worksheetDirectionsHTML()}</div></div>`;
      }
      const savedKey = showAnswerKey, savedActive = activeProblemId;
      showAnswerKey = !!withKey;
      activeProblemId = null;
      let html;
      try {
        html = slide.items.length === 1 ? renderProblemCardHTML(slide.items[0].prob, slide.items[0].index)
          : slide.items.map(it => `<div class="present-cell">${renderProblemCardHTML(it.prob, it.index)}</div>`).join('');
      }
      finally { showAnswerKey = savedKey; activeProblemId = savedActive; }
      // The copy must not share the live figures' ids (drags and redraws look figures up by id) or be editable
      return html
        .replace(/\sid="svg-host-/g, ' data-present-host="')
        .replace(/contenteditable="true"/g, 'contenteditable="false"');
    }

    function startPresentMode() {
      if (presentState) return;
      if (typeof closeFigurePanel === 'function') closeFigurePanel();
      const perSlide = presentPerSlide();
      const slides = presentSlides(perSlide);
      if (!slides.length) { showToast('Add a question first'); return; }
      // Start on the question being edited, unless that's on the first question slide (then start at the beginning)
      let at = 0;
      if (activeProblemId) {
        const i = presentSlideOf(slides, activeProblemId);
        const firstQ = slides.findIndex(s => s.kind === 'question');
        if (i > firstQ) at = i;
      }
      const overlay = document.createElement('div');
      overlay.id = 'present-overlay';
      overlay.className = 'no-print';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-label', 'Present mode');
      overlay.innerHTML = `
        <div id="present-viewport"><div id="present-stage" class="present-stage"></div></div>
        <div id="present-bar">
          <button type="button" data-present="prev" title="Previous (←)">‹</button>
          <span id="present-count"></span>
          <button type="button" data-present="next" title="Next (→)">›</button>
          <button type="button" data-present="key" id="present-key-btn" title="Show or hide the answer (A)">Answer</button>
          <button type="button" data-present="per" id="present-per-btn" title="Questions on each slide: click to change, or press 1, 2, 3 or 4"></button>
          <button type="button" data-present="layout" id="present-layout-btn" title="How the questions are arranged: click to change, or press L"></button>
          <button type="button" data-present="zoomout" id="present-zoomout-btn" title="Smaller text and pictures (−)">A−</button>
          <span id="present-zoom"></span>
          <button type="button" data-present="zoomin" id="present-zoomin-btn" title="Bigger text and pictures, for the back of the room (+)">A+</button>
          <span class="present-hint">← → move · A answer · 1–4 per slide · L layout · + − zoom · Esc exit</span>
          <button type="button" data-present="exit" title="Leave present mode (Esc)">✕ Exit</button>
        </div>`;
      document.body.appendChild(overlay);
      document.body.classList.add('presenting');
      // Nothing typed while presenting may reach the worksheet: take focus off it
      if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
      window.getSelection()?.removeAllRanges();
      overlay.tabIndex = -1;
      overlay.focus();
      overlay.addEventListener('click', (e) => {
        const b = e.target.closest('[data-present]');
        if (!b) return;
        const act = b.getAttribute('data-present');
        if (act === 'prev') presentGo(presentState.at - 1);
        else if (act === 'next') presentGo(presentState.at + 1);
        else if (act === 'key') presentToggleKey();
        else if (act === 'per') presentSetPerSlide(presentState.perSlide % 4 + 1);
        else if (act === 'layout') presentCycleLayout();
        else if (act === 'zoomin') presentStepZoom(1);
        else if (act === 'zoomout') presentStepZoom(-1);
        else if (act === 'exit') stopPresentMode();
      });
      presentState = { slides, at, perSlide, showKey: false, wentFullscreen: false };
      window.addEventListener('resize', presentFit);
      // Full screen if the browser allows it; present mode works in the window too
      const root = document.documentElement;
      if (root.requestFullscreen && !document.fullscreenElement) {
        root.requestFullscreen().then(() => { if (presentState) presentState.wentFullscreen = true; }).catch(() => {});
      }
      logAction(`present mode started (${slides.length} slides)`);
      presentDraw();
    }

    function stopPresentMode() {
      if (!presentState) return;
      const wentFullscreen = presentState.wentFullscreen;
      presentState = null;
      window.removeEventListener('resize', presentFit);
      document.getElementById('present-overlay')?.remove();
      document.body.classList.remove('presenting');
      if (wentFullscreen && document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
      logAction('present mode ended');
    }

    function presentGo(i) {
      if (!presentState) return;
      const n = presentState.slides.length;
      const to = Math.max(0, Math.min(n - 1, i));
      if (to === presentState.at) return;
      presentState.at = to;
      presentState.showKey = false;   // a new slide always starts without the answer
      presentDraw();
    }

    function presentSlideOf(slides, probId) {
      return slides.findIndex(s => s.items.some(it => it.prob.id === probId));
    }

    // Regroup, keeping the first question now on screen on screen
    function presentSetPerSlide(n) {
      if (!presentState || n === presentState.perSlide) return;
      const cur = presentState.slides[presentState.at];
      const keepId = cur.items.length ? cur.items[0].prob.id : null;
      try { localStorage.setItem(PRESENT_PER_SLIDE_KEY, String(n)); } catch (err) {}
      presentState.perSlide = n;
      presentState.slides = presentSlides(n);
      const i = keepId ? presentSlideOf(presentState.slides, keepId) : -1;
      presentState.at = i >= 0 ? i : Math.min(presentState.at, presentState.slides.length - 1);
      presentState.showKey = false;
      logAction(`present mode: ${n} per slide`);
      presentDraw();
    }

    function presentToggleKey() {
      if (!presentState) return;
      const s = presentState.slides[presentState.at];
      if (s.kind !== 'question') return;
      presentState.showKey = !presentState.showKey;
      presentDraw();
    }

    function presentDraw() {
      const stage = document.getElementById('present-stage');
      if (!stage || !presentState) return;
      const { slides, at, showKey } = presentState;
      const slide = slides[at];
      const layout = slide.kind === 'question' ? presentLayoutFor(slide.items.length) : null;
      const cols = layout ? layout.cols : 1;
      stage.classList.toggle('present-key', showKey);
      stage.classList.toggle('present-grid', !!layout);
      stage.style.gridTemplateColumns = layout ? `repeat(${cols}, minmax(0, 1fr))` : '';
      stage.dataset.cols = cols;
      stage.innerHTML = presentCardHTML(slide, showKey);
      if (layout) stage.querySelectorAll(':scope > .present-cell').forEach((cell, i) => {
        const sp = layout.span[i];
        cell.style.gridColumn = sp ? sp[0] : '';
        cell.style.gridRow = sp ? sp[1] : '';
      });
      growFractionParens(stage);
      const layoutBtn = document.getElementById('present-layout-btn');
      const many = layout && PRESENT_LAYOUTS[slide.items.length].length > 1;
      layoutBtn.textContent = `Layout: ${layout ? layout.name : '—'}`;
      layoutBtn.disabled = !many;
      const qCount = problems.filter(p => !isSection(p)).length;
      const nums = slide.items.map(it => questionNumber(it.prob));
      const label = slide.kind === 'question'
        ? (nums.length === 1 ? `Question ${nums[0]} of ${qCount}` : `Questions ${nums[0]}–${nums[nums.length - 1]} of ${qCount}`)
        : slide.kind === 'section' ? 'Section' : 'Directions';
      document.getElementById('present-per-btn').textContent = `Per slide: ${presentState.perSlide}`;
      document.getElementById('present-count').textContent = `${label} · ${at + 1} / ${slides.length}`;
      const keyBtn = document.getElementById('present-key-btn');
      keyBtn.disabled = slide.kind !== 'question';
      keyBtn.textContent = showKey ? 'Hide answer' : 'Answer';
      keyBtn.classList.toggle('present-key-on', showKey);
      presentFit();
    }

    /*
     * Zoom (feedback 2026-12-18, TV): a multiplier on top of the fit-to-screen size. 100% = the whole slide fits.
     */
    const PRESENT_ZOOM_KEY = 'math_forge_present_zoom';
    const PRESENT_ZOOMS = [1, 1.25, 1.5, 1.75, 2, 2.5, 3];
    function presentZoom() {
      const z = Number(localStorage.getItem(PRESENT_ZOOM_KEY));
      return PRESENT_ZOOMS.includes(z) ? z : 1;
    }
    function presentStepZoom(dir) {
      if (!presentState) return;
      const i = PRESENT_ZOOMS.indexOf(presentZoom());
      const next = dir === 0 ? 1 : PRESENT_ZOOMS[Math.max(0, Math.min(PRESENT_ZOOMS.length - 1, i + dir))];
      try { localStorage.setItem(PRESENT_ZOOM_KEY, String(next)); } catch (err) {}
      logAction(`present mode: zoom ${Math.round(next * 100)}%`);
      presentFit();
    }

    // Faint lines between the questions on a slide, halfway across the gaps, worked out from where each one landed
    function presentMarkCells(stage) {
      const cells = [...stage.querySelectorAll(':scope > .present-cell')];
      if (cells.length < 2) return;
      const box = cells.map(c => ({ l: c.offsetLeft, t: c.offsetTop, r: c.offsetLeft + c.offsetWidth, b: c.offsetTop + c.offsetHeight }));
      const minL = Math.min(...box.map(b => b.l)), minT = Math.min(...box.map(b => b.t));
      const maxR = Math.max(...box.map(b => b.r));
      cells.forEach((c, i) => {
        const b = box[i];
        const rowBelow = box.some(o => o !== b && o.t > b.t + 1 && o.l < b.r && o.r > b.l);
        c.classList.toggle('pc-left', b.l > minL + 1);
        c.classList.toggle('pc-top', b.t > minT + 1);
        c.classList.toggle('pc-notright', b.r < maxR - 1);
        c.classList.toggle('pc-notbottom', rowBelow);
      });
    }

    // Size the slide to fill the screen (text stays sharp with zoom). A tall slide is also tried wider, since longer
    // lines make it shorter; the width that gives the biggest text wins.
    const PRESENT_WIDTHS = [760, 900, 1040, 1180];
    const PRESENT_CELL_WIDTHS = [520, 620, 720, 820];   // each question's width when several share a slide
    const PRESENT_CELL_GAP = 48;
    function presentFit() {
      const stage = document.getElementById('present-stage');
      const vp = document.getElementById('present-viewport');
      if (!stage || !vp) return;
      const availW = vp.clientWidth * 0.94, availH = vp.clientHeight * 0.92;
      const cols = Number(stage.dataset.cols) || 1;
      const widths = cols === 1 ? PRESENT_WIDTHS : PRESENT_CELL_WIDTHS.map(w => w * cols + PRESENT_CELL_GAP * (cols - 1));
      let best = null;
      stage.style.zoom = 1;
      for (const width of widths) {
        stage.style.width = width + 'px';
        const z = Math.min(2.6, availW / stage.scrollWidth, availH / stage.scrollHeight);
        if (!best || z > best.z + 0.02) best = { width, z };
        if (availH / stage.scrollHeight >= availW / stage.scrollWidth) break;   // width already limits it: wider won't help
      }
      let width = best.width, z = Math.max(0.5, best.z);
      const m = presentZoom();
      if (m > 1) {
        // Bigger: narrow the page so lines rewrap and the text grows; whatever is still too tall scrolls
        const target = z * m;
        const minW = cols === 1 ? 440 : cols * 360 + PRESENT_CELL_GAP * (cols - 1);
        width = Math.max(minW, Math.min(best.width, Math.floor(availW / target)));
        stage.style.zoom = 1;
        stage.style.width = width + 'px';
        z = Math.min(target, availW / stage.scrollWidth);
      }
      stage.style.width = width + 'px';
      stage.style.zoom = z.toFixed(3);
      presentMarkCells(stage);
      vp.scrollTop = 0;
      const label = document.getElementById('present-zoom');
      if (label) label.textContent = `Zoom ${Math.round(m * 100)}%`;
      const out = document.getElementById('present-zoomout-btn'), inn = document.getElementById('present-zoomin-btn');
      if (out) out.disabled = m === PRESENT_ZOOMS[0];
      if (inn) inn.disabled = m === PRESENT_ZOOMS[PRESENT_ZOOMS.length - 1];
    }

    // ↑ ↓ scroll a slide that's taller than the screen (zoomed in) before moving to the next or previous slide
    function presentScrollOr(dir) {
      const vp = document.getElementById('present-viewport');
      const room = vp ? vp.scrollHeight - vp.clientHeight : 0;
      if (vp && room > 2 && (dir > 0 ? vp.scrollTop < room - 2 : vp.scrollTop > 2)) {
        vp.scrollBy({ top: dir * vp.clientHeight * 0.6, behavior: 'smooth' });
        return;
      }
      presentGo(presentState.at + dir);
      if (dir < 0 && vp) requestAnimationFrame(() => { vp.scrollTop = vp.scrollHeight; });   // back up: land on the bottom
    }

    document.addEventListener('keydown', (e) => {
      if (!presentState) return;
      const k = e.key;
      if (k === 'ArrowDown') { e.preventDefault(); presentScrollOr(1); }
      else if (k === 'ArrowUp') { e.preventDefault(); presentScrollOr(-1); }
      else if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(k)) { e.preventDefault(); presentGo(presentState.at + 1); }
      else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); presentGo(presentState.at - 1); }
      else if ((k === '+' || k === '=') && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); presentStepZoom(1); }
      else if ((k === '-' || k === '_') && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); presentStepZoom(-1); }
      else if (k === '0' && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); presentStepZoom(0); }
      else if (k === 'Home') { e.preventDefault(); presentGo(0); }
      else if (k === 'End') { e.preventDefault(); presentGo(presentState.slides.length - 1); }
      else if (k === 'a' || k === 'A') { e.preventDefault(); presentToggleKey(); }
      else if ((k === 'l' || k === 'L') && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); presentCycleLayout(); }
      else if (['1', '2', '3', '4'].includes(k) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); presentSetPerSlide(Number(k)); }
      else if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); stopPresentMode(); }
      else if (!e.ctrlKey && !e.metaKey && !e.altKey && k.length === 1) e.preventDefault();   // typing never reaches the worksheet
      e.stopPropagation();
    }, true);

    // Belt and braces: any text input or paste while presenting is dropped
    ['beforeinput', 'paste', 'drop'].forEach(type => document.addEventListener(type, (e) => {
      if (presentState) { e.preventDefault(); e.stopPropagation(); }
    }, true));

    // Esc in full screen is taken by the browser to leave full screen: leave present mode with it
    document.addEventListener('fullscreenchange', () => {
      if (presentState && presentState.wentFullscreen && !document.fullscreenElement) stopPresentMode();
    });
