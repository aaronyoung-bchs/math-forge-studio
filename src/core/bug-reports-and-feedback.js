    /**
     * ============================================================================
     * BUG-REPORT DIAGNOSTICS: build stamp, recent-actions log, error log, device info
     * Everything stays in this browser tab until the tester chooses Copy Bug Report State.
     * ============================================================================
     */
    // Bump this whenever a new version is published, so every bug report says which build it came from
    const APP_BUILD = 'Alpha v2 · Build 2026-12-19e';
    const PAGE_START = performance.now();
    const recentActions = [];   // last 40 user actions
    const recentErrors = [];    // last 10 script errors

    function describeArg(a) {
      if (a === null || a === undefined) return String(a);
      if (typeof a === 'string') {
        const idx = problems.findIndex(p => p.id === a);
        if (idx !== -1) return `#${idx + 1}`;                 // problem ids → problem numbers
        const ref = a.startsWith('fig-') ? findFigure(a) : null;
        if (ref) return `#${problems.indexOf(ref.prob) + 1}${ref.partIndex >= 0 ? ref.label : (ref.label ? ' ' + ref.label : '')} fig ${ref.index + 1}`;   // figure ids → problem, part or matching item, and figure numbers
        return a.length > 40 ? JSON.stringify(a.slice(0, 40) + '…') : JSON.stringify(a);
      }
      if (typeof a === 'number' || typeof a === 'boolean') return String(a);
      if (typeof Event !== 'undefined' && a instanceof Event) return `[${a.type}]`;
      return '[obj]';
    }

    function logAction(text, dedupeKey) {
      const t = `+${((performance.now() - PAGE_START) / 1000).toFixed(1)}s`;
      const last = recentActions[recentActions.length - 1];
      // Collapse repeats (e.g. typing into a label box fires on every keystroke) into one line with a count
      if (dedupeKey && last && last.key === dedupeKey) {
        last.text = text; last.t = t; last.count = (last.count || 1) + 1;
        return;
      }
      recentActions.push({ t, text, key: dedupeKey || null });
      if (recentActions.length > 40) recentActions.shift();
    }

    function recordError(kind, message, where) {
      const entry = { t: `+${((performance.now() - PAGE_START) / 1000).toFixed(1)}s`, kind, message: String(message).slice(0, 300), where: where || '' };
      recentErrors.push(entry);
      if (recentErrors.length > 10) recentErrors.shift();
      logAction(`⚠ ${kind}: ${entry.message}`);
    }
    window.addEventListener('error', (e) => recordError('error', e.message, e.filename ? `${(e.filename.split('/').pop() || '')}:${e.lineno}:${e.colno}` : ''));
    window.addEventListener('unhandledrejection', (e) => recordError('promise', e.reason && e.reason.message ? e.reason.message : e.reason));

    // Wrap the app's user-facing actions so each call is logged (the originals run unchanged)
    [
      'addProblemBlock', 'duplicateProblem', 'moveProblem', 'deleteProblem', 'changeQuestionType', 'updateProblemProp',
      'addTemplateItem', 'removeTemplateItem', 'toggleProofBlank', 'setMatchAnswer', 'resetToBlankWorksheet', 'undoLastAction',
      'addFigureToProblem', 'addFigureToPart', 'addFigureToMatchItem', 'removeFigure', 'toggleDiagramControls', 'insertDiagramInProblem', 'insertSimilarityDiagramInProblem',
      'updateDiagramProp', 'updateTableOrMatrixCell', 'addIrregularVertex', 'removeIrregularVertex', 'adjustParallelLines',
      'adjustTransversals', 'selectParallelIntersection', 'updateParallelIntersectionAngle', 'addCoordPoint', 'updateCoordPoint',
      'removeCoordPoint', 'addCoordCurve', 'removeCoordCurve', 'updateCoordCurve', 'updateGraphScaleProp', 'setWorksheetColumns',
      'printWorksheet', 'exportWorksheetFile', 'importWorksheetFile', 'copyDiagramAsPNG', 'switchPaletteTab',
      'insertGeoNotation', 'insertFraction', 'insertScript', 'insertAbs', 'insertRoot', 'insertLog', 'insertPiecewise',
      'insertLimit', 'insertBigOp', 'insertEvalBar', 'insertVector', 'insertVectorArrow', 'insertSystem', 'setMcAnswerMode', 'toggleMcCorrect', 'toggleTableBlankPicking', 'toggleTableBlank', 'setTableTotal', 'calculateTableTotals', 'applyMultiPartPreset', 'updateBoxplot', 'updateVenn', 'fitCoordWindowToData', 'addSignPoint', 'removeSignPoint', 'applyRegressionTablePreset', 'toggleTableBlankKey', 'updateTreeBranch', 'addBoxplot', 'removeBoxplot', 'updateCoordWindow', 'updateGraphScaleProp', 'insertNthDerivative', 'insertTextAtCursor', 'shuffleMatchingChoices',
      'chooseImageForProblem', 'setImageSize', 'removeImage'
    ].forEach((name) => {
      const original = window[name];
      if (typeof original !== 'function') return;
      window[name] = function (...args) {
        const shown = args.map(describeArg);
        // Repeated edits to the same field (same function + first two args) collapse into one line
        logAction(`${name}(${shown.join(', ')})`, `${name}|${shown[0] || ''}|${shown[1] || ''}`);
        return original.apply(this, args);
      };
    });

    // Drags get their own log lines: what was grabbed, with what (trackpad/mouse vs touchscreen), and how the drag went
    {
      const originalStart = window.startSVGDrag;
      window.startSVGDrag = function (evt, figId, handleKey) {
        const viaTouch = evt.type.startsWith('touch') || !!(evt.sourceCapabilities && evt.sourceCapabilities.firesTouchEvents);
        const shapeType = findFigure(figId)?.fig.diagram.shapeType || '?';
        logAction(`drag start: ${describeArg(figId)} ${shapeType} handle ${handleKey} via ${viaTouch ? 'touch' : 'mouse/trackpad'} (${evt.type})`);
        const result = originalStart.apply(this, arguments);
        if (activeSVGDrag) { activeSVGDrag.moves = 0; activeSVGDrag.missedMoves = 0; activeSVGDrag.startedAt = performance.now(); }
        return result;
      };
      const originalEnd = window.endSVGDrag;
      window.endSVGDrag = function (...args) {
        if (activeSVGDrag) {
          const dr = activeSVGDrag;
          const secs = ((performance.now() - (dr.startedAt || performance.now())) / 1000).toFixed(1);
          logAction(`drag end: handle ${dr.handleKey}, ${dr.moves || 0} moves applied, ${dr.missedMoves || 0} ignored, ${secs}s`);
        }
        return originalEnd.apply(this, args);
      };
    }

    function getDeviceInfo() {
      const mq = (q) => { try { return matchMedia(q).matches; } catch (e) { return null; } };
      return {
        userAgent: navigator.userAgent,
        platform: (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '',
        isChromeOS: /CrOS/.test(navigator.userAgent),
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        screen: `${screen.width}x${screen.height}`,
        devicePixelRatio: window.devicePixelRatio,                         // includes browser zoom in Chrome
        pinchZoom: window.visualViewport ? Number(window.visualViewport.scale.toFixed(2)) : null,
        touchPoints: navigator.maxTouchPoints || 0,
        primaryPointer: mq('(pointer: coarse)') ? 'coarse (touch)' : (mq('(pointer: fine)') ? 'fine (mouse/trackpad)' : 'none'),
        anyTouchscreen: mq('(any-pointer: coarse)'),
        language: navigator.language,
        storageWorks: (() => { try { localStorage.setItem('__mf_test', '1'); localStorage.removeItem('__mf_test'); return true; } catch (e) { return false; } })()
      };
    }

    function buildBugReport() {
      return {
        app: 'Math Forge Studio Alpha',
        version: 2,
        build: APP_BUILD,
        reportedAt: new Date().toISOString(),
        minutesOpen: Number(((performance.now() - PAGE_START) / 60000).toFixed(1)),
        device: getDeviceInfo(),
        recentActions: recentActions.map(a => `${a.t} ${a.text}${a.count > 1 ? ` (×${a.count})` : ''}`),
        recentErrors,
        title: document.getElementById('worksheet-title-input')?.value || 'Untitled Worksheet',
        columns: worksheetColumns,
        directions: worksheetDirectionsHTML(),
        answerKeyOn: showAnswerKey,
        // Pictures would make the report too long to paste, so each is listed by size only
        problems: compactProblems(problems).map(p => (p.images && p.images.length)
          ? { ...p, images: p.images.map(im => ({ id: im.id, size: im.size, kb: imageKB(im.src || '') })) }
          : p)
      };
    }

    // Synchronous copy so it still counts as part of the click (an async copy fails once the form's tab takes focus)
    function copyTextNow(text) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      return ok;
    }

    function copyDiagnosticBundle() {
      const ok = copyTextNow(JSON.stringify(buildBugReport()));
      showToast(ok
        ? 'Bug report copied (build, device, recent steps, worksheet). Paste it into the Feedback Form!'
        : 'Could not copy the bug report on this device');
    }

    // Google Form wiring (district-restricted form; testers are signed in on school Chromebooks)
    const FEEDBACK_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSfhUlohozZbSqOHMTLx6NGYeO6yF-Kr1wM70qpRxrx7kGPyCA/viewform';
    // "Bug report data" gets a short pre-filled summary; the full JSON report is copied for pasting below it
    const FEEDBACK_FIELDS = { build: 'entry.112575472', device: 'entry.627231226', report: 'entry.1193121517' };
    const FEEDBACK_URL_LIMIT = 2000;   // stay under the length every browser and Google's servers accept
    let lastFeedbackReport = '';

    // Plain-text summary for the form link. No { or } in it, so a full JSON report pasted anywhere inside still parses out cleanly.
    function buildCompactReport(maxSteps) {
      const clean = (s) => String(s).replace(/[{}]/g, '');
      const mins = ((performance.now() - PAGE_START) / 60000).toFixed(1);
      const probs = problems.map((p, i) => `${i + 1}:${p.qType || 'open'}${figureLists(p).map(o => o.list.map(f => '/' + (o.label ? o.label.replace(/[() ]/g, '') + ':' : '') + f.diagram.shapeType).join('')).join('')}`).join(' ');
      const errs = recentErrors.length ? recentErrors.map(e => `${e.t} ${e.kind}: ${e.message.slice(0, 120)} ${e.where}`).join('\n') : 'none';
      const steps = recentActions.slice(-maxSteps).map(a => `${a.t} ${a.text}${a.count > 1 ? ` (x${a.count})` : ''}`).join('\n');
      return clean([
        'SHORT SUMMARY (auto-filled). Paste the full report below this line with Ctrl+V.',
        `Open ${mins} min · ${problems.length} problems: ${probs}`,
        `Errors: ${errs}`,
        `Last ${Math.min(maxSteps, recentActions.length)} steps:`,
        steps,
        '----- full report below -----',
        ''
      ].join('\n'));
    }

    function buildFeedbackURL() {
      const make = (report) => {
        const params = new URLSearchParams({ usp: 'pp_url' });
        params.set(FEEDBACK_FIELDS.build, APP_BUILD);
        params.set(FEEDBACK_FIELDS.device, getDeviceSummary());
        if (report) params.set(FEEDBACK_FIELDS.report, report);
        return `${FEEDBACK_FORM_URL}?${params.toString()}`;
      };
      // Drop the oldest steps until the link fits
      for (let n = 15; n >= 0; n--) {
        const url = make(buildCompactReport(n));
        if (url.length <= FEEDBACK_URL_LIMIT) return url;
      }
      return make('');
    }

    function hideFeedbackRecopy() {
      document.getElementById('feedback-recopy')?.classList.add('hidden');
    }

    function recopyFeedbackReport() {
      const text = lastFeedbackReport || JSON.stringify(buildBugReport());
      const ok = copyTextNow(text);
      logAction('copied full report again');
      showToast(ok
        ? 'Full report copied. In the form, click under the summary in "Bug report data" and press Ctrl+V.'
        : 'Could not copy on this device. Use ⋯ → Copy Bug Report State.');
    }

    function getDeviceSummary() {
      const d = getDeviceInfo();
      const ua = navigator.userAgent;
      const os = d.isChromeOS ? 'ChromeOS' : (/Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'Mac' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : (d.platform || 'Unknown OS'));
      const browserMatch = ua.match(/Edg\/(\d+)/) ? ['Edge', ua.match(/Edg\/(\d+)/)[1]] : ua.match(/Firefox\/(\d+)/) ? ['Firefox', ua.match(/Firefox\/(\d+)/)[1]] : ua.match(/Chrome\/(\d+)/) ? ['Chrome', ua.match(/Chrome\/(\d+)/)[1]] : ua.match(/Version\/(\d+).*Safari/) ? ['Safari', ua.match(/Version\/(\d+).*Safari/)[1]] : ['Browser', '?'];
      const input = d.anyTouchscreen ? (d.primaryPointer.startsWith('fine') ? 'trackpad/mouse + touchscreen' : 'touchscreen') : 'trackpad/mouse';
      return `${os} · ${browserMatch[0]} ${browserMatch[1]} · ${input} · screen ${d.screen.replace('x', '×')} · window ${d.viewport.replace('x', '×')} · pixel ratio ${Number(d.devicePixelRatio).toFixed(2)}`;
    }

    // Runs as the Feedback link is clicked: copy the full report, then point the link at the pre-filled form
    function prepareFeedbackLink(linkEl) {
      logAction('opened Feedback form');
      lastFeedbackReport = JSON.stringify(buildBugReport());
      const copied = copyTextNow(lastFeedbackReport);
      linkEl.href = buildFeedbackURL();
      document.getElementById('feedback-recopy')?.classList.remove('hidden');
      showToast(copied
        ? 'Full report copied. In the form, click under the summary in "Bug report data" and press Ctrl+V.'
        : 'Opening the form with a short summary. (Full copy didn\'t work here: use ⋯ → Copy Bug Report State.)');
    }

    function importWorksheetFile(evt) {
      const file = evt.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const parsed = JSON.parse(e.target.result);
          if (!parsed || !Array.isArray(parsed.problems)) throw new Error('Invalid file');
          const loaded = normalizeProblems(parsed.problems);
          if (loaded.length === 0) throw new Error('No problems in file');
          pushUndoState();
          problems = loaded;
          worksheetColumns = parsed.columns === 2 ? 2 : 1;
          applyWorksheetMeta(parsed, true);
          applyWorksheetColumnsUI();
          renderProblems();
          persistWorksheetToStorage();
          showToast(worksheetFormatVersion(parsed) > MATHFORGE_FORMAT_VERSION
            ? 'Loaded. This file was made with a newer version of Math Forge: some parts may not show here, but they are kept when you save.'
            : 'Loaded worksheet file');
        } catch (err) {
          showToast('Could not read worksheet file');
        }
        evt.target.value = '';
      };
      reader.readAsText(file);
    }

    function setWorksheetColumns(cols) {
      worksheetColumns = cols === 2 ? 2 : 1;
      applyWorksheetColumnsUI();
      persistWorksheetToStorage();
      showToast(worksheetColumns === 2 ? 'Switched to 2-Column Layout' : 'Switched to 1-Column Layout');
    }

    function applyWorksheetColumnsUI() {
      const list = document.getElementById('problems-list');
      const b1 = document.getElementById('layout-btn-1col');
      const b2 = document.getElementById('layout-btn-2col');
      if (list) {
        if (worksheetColumns === 2) {
          list.classList.remove('grid-cols-1');
          list.classList.add('grid-cols-1', 'md:grid-cols-2');
        } else {
          list.classList.remove('md:grid-cols-2');
          list.classList.add('grid-cols-1');
        }
      }
      if (b1 && b2) {
        if (worksheetColumns === 2) {
          b2.classList.add('bg-indigo-600', 'text-white');
          b2.classList.remove('text-slate-300');
          b1.classList.remove('bg-indigo-600', 'text-white');
          b1.classList.add('text-slate-300');
        } else {
          b1.classList.add('bg-indigo-600', 'text-white');
          b1.classList.remove('text-slate-300');
          b2.classList.remove('bg-indigo-600', 'text-white');
          b2.classList.add('text-slate-300');
        }
      }
    }

