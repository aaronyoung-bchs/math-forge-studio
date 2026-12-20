    /**
     * ============================================================================
     * APPLICATION STATE & RICH-MATH HTML BUILDERS (100% DETERMINISTIC)
     * ============================================================================
     */
    let showAnswerKey = true;
    let worksheetColumns = 1;
    let worksheetTextSize = 'standard';   // Aaron 2026-12-18: 'compact' = smaller text and tighter spacing, on screen and on paper
    let activeProblemId = 'prob-1';
    let lastActiveEditable = null;
    let savedSelectionRange = null;
    let lastFocusedDiagramInput = null;
    let toastTimer = null;
    let undoStack = [];
    const STORAGE_KEY = 'math_forge_studio_alpha_v2';

    // Tester feedback 2026-12-17: general directions under the Name / Date / Period line, saved with the worksheet
    function worksheetDirectionsHTML() {
      const el = document.getElementById('worksheet-directions');
      return el ? (typeof stripFractionParens === 'function' ? stripFractionParens(el.innerHTML) : el.innerHTML) : '';
    }

    function setWorksheetDirections(html) {
      const el = document.getElementById('worksheet-directions');
      if (el) el.innerHTML = sanitizeRichHTML(typeof html === 'string' ? html : '');
      refreshDirectionsPrintState();
    }

    // Empty directions take no room on paper; the screen keeps the box so there is somewhere to type
    function refreshDirectionsPrintState() {
      const el = document.getElementById('worksheet-directions');
      if (el) el.closest('#worksheet-directions-wrap')?.classList.toggle('directions-empty', !richHasContent(el.innerHTML));
    }

    // Title and directions from a save, a file or an undo snapshot
    function applyWorksheetMeta(saved, keepTitleIfMissing) {
      readWorksheetFormatParts(saved);
      const titleEl = document.getElementById('worksheet-title-input');
      if (titleEl) {
        if (typeof saved.title === 'string' && saved.title) titleEl.value = saved.title;
        else if (!keepTitleIfMissing) titleEl.value = 'Untitled Worksheet';
      }
      setWorksheetDirections(saved.directions || '');
      worksheetTextSize = saved.textSize === 'compact' ? 'compact' : 'standard';
      applyTextSizeUI();
    }

    function setWorksheetTextSize(size) {
      pushUndoState();
      worksheetTextSize = size === 'compact' ? 'compact' : 'standard';
      applyTextSizeUI();
      persistWorksheetToStorage();
      logAction(`text size → ${worksheetTextSize}`);
      showToast(worksheetTextSize === 'compact' ? 'Compact text: smaller type and tighter spacing' : 'Standard text size');
    }

    function applyTextSizeUI() {
      document.getElementById('worksheet-paper')?.classList.toggle('ws-compact', worksheetTextSize === 'compact');
      const on = 'bg-indigo-600 text-white', off = 'text-slate-600 hover:bg-white';   // in the Page menu (white)
      [['text-btn-standard', 'standard'], ['text-btn-compact', 'compact']].forEach(([btnId, size]) => {
        const b = document.getElementById(btnId);
        if (!b) return;
        on.split(' ').forEach(c => b.classList.toggle(c, worksheetTextSize === size));
        off.split(' ').forEach(c => b.classList.toggle(c, worksheetTextSize !== size));
      });
    }

    function pushUndoState() {
      undoStack.push(JSON.stringify(worksheetSnapshot()));
      if (undoStack.length > 30) undoStack.shift();
    }

    function undoLastAction() {
      if (undoStack.length === 0) {
        showToast('Nothing to undo');
        return;
      }
      const prev = JSON.parse(undoStack.pop());
      problems = normalizeProblems(prev.problems);
      worksheetColumns = prev.columns === 2 ? 2 : 1;
      applyWorksheetMeta(prev, false);
      applyWorksheetColumnsUI();
      renderProblems();
      persistWorksheetToStorage();
      showToast('Undid last change');
    }

    // Saving rewrites the whole worksheet, so wait until typing pauses (audit B2).
    // Anything still waiting is written right away when the tab is hidden, closed or reloaded.
    const SAVE_DELAY_MS = 500;
    let pendingSaveTimer = null;

    function persistWorksheetToStorage() {
      clearTimeout(pendingSaveTimer);
      pendingSaveTimer = setTimeout(saveWorksheetNow, SAVE_DELAY_MS);
      const badge = document.getElementById('autosave-status');
      if (badge && !badge.textContent.startsWith('⚠')) badge.textContent = 'Saving…';
    }

    function flushPendingSave() {
      if (pendingSaveTimer === null) return;
      saveWorksheetNow();
    }
    window.addEventListener('pagehide', flushPendingSave);
    window.addEventListener('beforeunload', flushPendingSave);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushPendingSave(); });

    let saveFailedWarned = false;
    function saveWorksheetNow() {
      clearTimeout(pendingSaveTimer);
      pendingSaveTimer = null;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(worksheetSnapshot()));
        const badge = document.getElementById('autosave-status');
        if (badge) {
          // Step 3.4: pictures fill storage fast, so warn before it runs out
          const used = storageUsedFraction();
          badge.textContent = used > 0.8 ? '⚠ Storage nearly full' : '✓ Auto-Saved';
          badge.title = used > 0.8 ? 'Browser storage is nearly full. Use ⋯ → Save File to keep a copy, or remove a picture.' : '';
        }
        saveFailedWarned = false;
      } catch (e) {
        // Storage full or blocked (e.g. private mode): tell the teacher instead of failing silently
        const badge = document.getElementById('autosave-status');
        if (badge) badge.textContent = '⚠ Not saved: use ⋯ → Save File';
        if (!saveFailedWarned) {
          saveFailedWarned = true;
          showToast('Autosave failed: browser storage is full or blocked. Use ⋯ → Save File, or remove a picture.');
        }
      }
    }

    function loadWorksheetFromStorage() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return false;
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.problems) && parsed.problems.length > 0) {
          problems = normalizeProblems(parsed.problems);
          if (problems.length === 0) problems = createBlankProblems();
          worksheetColumns = parsed.columns === 2 ? 2 : 1;
          applyWorksheetMeta(parsed, true);
          return true;
        }
      } catch (e) {
        return false;
      }
      return false;
    }

    function exportWorksheetFile() {
      const title = (document.getElementById('worksheet-title-input')?.value || 'worksheet').trim();
      const payload = { ...worksheetSnapshot({ app: 'Math Forge Studio Alpha', version: 2, build: APP_BUILD }), title };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'worksheet'}.mathforge`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Saved worksheet file (.mathforge)');
    }

