    /*
     * BUBBLE SHEET DIALOG (roadmap Step 11.1)
     * Print / PDF → Bubble Sheet opens this: the teacher names the test and picks its version, sees what goes on the
     * sheet, and prints it. The layout and drawing live in core/bubble-sheet.js, shared with the reader to come.
     * The test details are saved with the worksheet (worksheetTest), so the sheet and the file always agree.
     */
    function bubbleDialogTest() {
      const id = (document.getElementById('bubble-test-id')?.value || '').trim().slice(0, 64);
      const version = document.getElementById('bubble-test-version')?.value || 'A';
      return { id, version };
    }

    function worksheetTitleText() {
      return (document.getElementById('worksheet-title-input')?.value || '').trim() || 'Untitled Worksheet';
    }

    function openBubbleSheetDialog() {
      const modal = document.getElementById('bubble-sheet-modal');
      if (!modal) return;
      const idIn = document.getElementById('bubble-test-id');
      const verIn = document.getElementById('bubble-test-version');
      idIn.value = (worksheetTest && worksheetTest.id) || worksheetTitleText().slice(0, 64);
      verIn.value = (worksheetTest && worksheetTest.version) || 'A';
      if (!verIn.value) verIn.value = 'A';   // a saved letter past the list's end
      // Step 11.2b: with forms, the version is the form on screen
      verIn.disabled = worksheetForms.length > 0;
      verIn.title = verIn.disabled ? 'The form on screen. Switch form tabs for another, or use Print / PDF → Print All Forms.' : '';
      if (verIn.disabled) verIn.value = activeFormLetter;
      refreshBubbleSheetDialog();
      modal.classList.remove('hidden');
      idIn.focus();
      idIn.select();
    }

    function closeBubbleSheetDialog() {
      document.getElementById('bubble-sheet-modal')?.classList.add('hidden');
    }

    function refreshBubbleSheetDialog() {
      const layout = bubbleSheetLayout(problems, bubbleDialogTest());
      const summary = document.getElementById('bubble-sheet-summary');
      const lines = [];
      if (!layout.rows.length) {
        lines.push('<p class="text-rose-700 font-semibold">Nothing on this worksheet can go on a bubble sheet yet. Multiple choice (including select all that apply), matching, and open response set to a grid-in answer go on the sheet.</p>');
      } else {
        const grids = layout.rows.filter(r => r.kind === 'grid').length;
        lines.push(`<p><b>${layout.rows.length} answer${layout.rows.length === 1 ? '' : 's'}:</b> ${escapeXML(bubbleSheetRowSummary(layout.rows))}${grids ? ` <span class="text-slate-500">(${grids} grid-in${grids === 1 ? '' : 's'})</span>` : ''}</p>`);
        if (!layout.fits) {
          lines.push(`<p class="text-rose-700 font-semibold">Too much for one page. With ${layout.gridCols} grid-in column${layout.gridCols === 1 ? '' : 's'}, this sheet holds ${layout.capacity} lettered rows and at most ${layout.gridCapacity} grid-ins. Split the test into two worksheets.</p>`);
        }
        const bad = answerKeyProblemCount();
        lines.push(bad
          ? `<p class="text-rose-700 font-semibold">${bad} answer key problem${bad === 1 ? '' : 's'}. <button type="button" onclick="openAnswerKeyCheck()" class="underline cursor-pointer">Check answer key</button></p>`
          : `<p><button type="button" onclick="openAnswerKeyCheck()" class="text-indigo-700 underline cursor-pointer">Check answer key</button></p>`);
      }
      if (layout.teacherGraded.length) {
        lines.push(`<p><b>Graded by you, not on the sheet:</b> ${layout.teacherGraded.join(', ')}. Students answer these on the test itself.</p>`);
      }
      if (worksheetForms.length) lines.push(`<p class="text-slate-600">This is Form ${activeFormLetter}'s sheet. Print / PDF → Print All Forms prints every form's.</p>`);
      if (!bubbleDialogTest().id) lines.push('<p class="text-rose-700 font-semibold">Give the test a name or ID.</p>');
      summary.innerHTML = lines.join('');
      document.getElementById('bubble-sheet-preview').innerHTML = bubbleSheetSVG(layout, worksheetTitleText());
      const btn = document.getElementById('bubble-sheet-print-btn');
      btn.disabled = !layout.rows.length || !layout.fits || !bubbleDialogTest().id;
    }

    function printBubbleSheet() {
      const test = bubbleDialogTest();
      if (!test.id) { showToast('Give the test a name or ID first'); return; }
      // Keep the test details with the worksheet (undoable), along with any newer details a later version stored
      // With forms (Step 11.2b) the letter comes from the tab, so only the test's name is kept
      const next = normalizeTestInfo({ ...(worksheetTest || {}), id: test.id, ...(worksheetForms.length ? {} : { version: test.version }) });
      if (JSON.stringify(next) !== JSON.stringify(worksheetTest)) {
        // Saved straight away, not with commitChange, so a linked form (which can't be edited) can still print its sheet
        pushUndoState();
        worksheetTest = next;
        persistWorksheetToStorage();
      }
      const layout = bubbleSheetLayout(problems, { ...(worksheetTest || {}), version: test.version });
      if (!layout.rows.length || !layout.fits) return;
      closeBubbleSheetDialog();
      printBubblePages([bubbleSheetSVG(layout, worksheetTitleText())]);
    }

    // Print one or more bubble sheets, one per page
    function printBubblePages(svgs) {
      const holder = document.getElementById('bubble-sheet-print');
      holder.innerHTML = svgs.map(svg => `<div class="bubble-page">${svg}</div>`).join('');
      // The sheet is drawn edge to edge at true size, so the page has no margins while it prints
      const pageStyle = document.createElement('style');
      pageStyle.id = 'bubble-sheet-page-style';
      pageStyle.textContent = '@page { size: letter; margin: 0; }';
      document.head.appendChild(pageStyle);
      document.body.classList.add('printing-bubble-sheet');
      let restored = false;
      const restore = () => {
        if (restored) return;
        restored = true;
        document.body.classList.remove('printing-bubble-sheet');
        pageStyle.remove();
        holder.innerHTML = '';
      };
      window.addEventListener('afterprint', restore, { once: true });
      window.print();
    }

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const modal = document.getElementById('bubble-sheet-modal');
      if (modal && !modal.classList.contains('hidden')) closeBubbleSheetDialog();
    });
