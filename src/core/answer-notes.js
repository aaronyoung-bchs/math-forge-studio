    /*
     * ANSWER DETAILS (roadmap Step 11.2d, Aaron 2026-12-19): why each wrong answer is tempting. Optional everywhere.
     *  - Multiple choice: mcChoiceNotes, a note for each choice, lined up with mcChoices ('' = none). Notes on the
     *    correct choice(s) aren't asked for. A shuffle moves each note with its choice (applyChoiceOrder), so a
     *    linked form's notes follow Form A's.
     *  - Grid-in: gridInWrong, expected wrong answers with a reason: [{ answer: '-3', note: "didn't flip the sign" }].
     *    A student's answer matches an expected one by value, the same way the key is checked (-3 = -3.0 = -6/2).
     * Plain text, never HTML. Used by the key print, the wrong-answer key sheet, and Assay's analysis.
     */
    const ANSWER_NOTE_MAX = 200;    // characters in one note
    const GRID_WRONG_MAX = 8;       // expected wrong answers on one grid-in

    function cleanAnswerNote(t) {
      return typeof t === 'string' || typeof t === 'number' ? String(t).replace(/\s+/g, ' ').trim().slice(0, ANSWER_NOTE_MAX) : '';
    }

    // Clean a question's notes as read from a file or typed (called by normalizeProblemList). Empty ones are left out.
    function normalizeAnswerNotes(prob) {
      if (prob.mcChoiceNotes !== undefined) {
        const n = Array.isArray(prob.mcChoices) ? prob.mcChoices.length : 0;
        const notes = Array.isArray(prob.mcChoiceNotes) ? prob.mcChoiceNotes.slice(0, n).map(cleanAnswerNote) : [];
        while (notes.length && !notes[notes.length - 1]) notes.pop();
        if (notes.length) prob.mcChoiceNotes = notes; else delete prob.mcChoiceNotes;
      }
      if (prob.gridInWrong !== undefined) {
        const list = (Array.isArray(prob.gridInWrong) ? prob.gridInWrong : [])
          .filter(w => w && typeof w === 'object' && !Array.isArray(w))
          .map(w => {
            const out = {};
            for (const k of Object.keys(w)) if (k !== 'answer' && k !== 'note') out[k] = w[k];   // newer details, kept
            out.answer = typeof w.answer === 'string' || typeof w.answer === 'number' ? String(w.answer).trim().slice(0, GRID_IN_MAX_TEXT) : '';
            out.note = cleanAnswerNote(w.note);
            return out;
          })
          .filter(w => w.answer || w.note)
          .slice(0, GRID_WRONG_MAX);
        if (list.length) prob.gridInWrong = list; else delete prob.gridInWrong;
      }
    }

    function choiceNote(prob, idx) {
      return (Array.isArray(prob && prob.mcChoiceNotes) && prob.mcChoiceNotes[idx]) || '';
    }

    function isKeyChoice(prob, idx) {
      return prob.mcSelectAll === true ? (prob.mcCorrectList || []).includes(idx) : prob.mcCorrect === idx;
    }

    // How many notes a question has (wrong choices only, and grid-in wrong answers that have a note)
    function answerNoteCount(prob) {
      if (!prob || isSection(prob)) return 0;
      let n = 0;
      if (prob.qType === 'mc') (prob.mcChoices || []).forEach((_, i) => { if (!isKeyChoice(prob, i) && choiceNote(prob, i)) n++; });
      if (prob.qType === 'open' && prob.gridIn && Array.isArray(prob.gridInWrong)) n += prob.gridInWrong.filter(w => w.answer && w.note).length;
      return n;
    }

    // Does this question take answer details? Multiple choice, and open response with a grid-in.
    function takesAnswerNotes(prob) {
      return !!prob && !isSection(prob) && (prob.qType === 'mc' || (prob.qType === 'open' && !!prob.gridIn));
    }

    // The expected wrong grid-in answer a student's answer matches, or null
    function gridWrongMatch(prob, studentText) {
      if (!prob || !Array.isArray(prob.gridInWrong)) return null;
      return prob.gridInWrong.find(w => w.answer && parseGridValue(w.answer) && gridAnswerCorrect(studentText, { answer: w.answer })) || null;
    }

    // The wrong answers with notes, as printed on the key: [{ label: 'B', note }] or [{ label: '-3', note }]
    function keyWrongNotes(prob) {
      if (!prob) return [];
      if (prob.qType === 'mc') return (prob.mcChoices || []).map((_, i) => ({ label: seqLetter(i), note: isKeyChoice(prob, i) ? '' : choiceNote(prob, i) })).filter(x => x.note);
      if (prob.qType === 'open' && prob.gridIn) return (prob.gridInWrong || []).filter(w => w.answer && w.note).map(w => ({ label: w.answer, note: w.note }));
      return [];
    }
