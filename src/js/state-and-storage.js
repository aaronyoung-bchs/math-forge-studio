    /**
     * ============================================================================
     * APPLICATION STATE & RICH-MATH HTML BUILDERS (100% DETERMINISTIC)
     * ============================================================================
     */
    let showAnswerKey = true;
    let worksheetColumns = 1;
    let activeProblemId = 'prob-1';
    let lastActiveEditable = null;
    let savedSelectionRange = null;
    let lastFocusedDiagramInput = null;
    let toastTimer = null;
    let undoStack = [];
    const STORAGE_KEY = 'math_forge_studio_alpha_v2';

    function pushUndoState() {
      undoStack.push(JSON.stringify({
        title: document.getElementById('worksheet-title-input')?.value || 'Untitled Worksheet',
        columns: worksheetColumns,
        problems
      }));
      if (undoStack.length > 30) undoStack.shift();
    }

    function undoLastAction() {
      if (undoStack.length === 0) {
        showToast('Nothing to undo');
        return;
      }
      const prev = JSON.parse(undoStack.pop());
      problems = prev.problems;
      worksheetColumns = prev.columns || 1;
      const titleEl = document.getElementById('worksheet-title-input');
      if (titleEl) titleEl.value = prev.title || 'Untitled Worksheet';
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

    function saveWorksheetNow() {
      clearTimeout(pendingSaveTimer);
      pendingSaveTimer = null;
      try {
        const payload = {
          title: document.getElementById('worksheet-title-input')?.value || 'Untitled Worksheet',
          columns: worksheetColumns,
          problems
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
        const badge = document.getElementById('autosave-status');
        if (badge) {
          badge.textContent = '✓ Auto-Saved';
        }
      } catch (e) {
        // Storage full or blocked (e.g. private mode): tell the teacher instead of failing silently
        const badge = document.getElementById('autosave-status');
        if (badge) badge.textContent = '⚠ Not saved: use ⋯ → Save File';
      }
    }

    function loadWorksheetFromStorage() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return false;
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.problems) && parsed.problems.length > 0) {
          problems = parsed.problems;
          worksheetColumns = parsed.columns || 1;
          const titleEl = document.getElementById('worksheet-title-input');
          if (titleEl && parsed.title) titleEl.value = parsed.title;
          return true;
        }
      } catch (e) {
        return false;
      }
      return false;
    }

    function exportWorksheetFile() {
      const title = (document.getElementById('worksheet-title-input')?.value || 'worksheet').trim();
      const payload = {
        app: 'Math Forge Studio Alpha',
        version: 2,
        build: APP_BUILD,
        title,
        columns: worksheetColumns,
        problems
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'worksheet'}.mathforge`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Saved worksheet file (.mathforge)');
    }

