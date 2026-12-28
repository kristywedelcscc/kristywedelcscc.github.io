/**
 * SPARK response collector, version 4 (2026-12-10). Replaces version 3.
 * New in v4: answers arrive as each lesson is finished, not only at Submit. Each module tab keeps one row per
 * learner per attempt, with a status column ("in progress" until Submit, then "submitted"). Replaces version 2.
 * Receives answers from the SPARK module pages, the check-in page and Think First, and sorts them into tabs:
 *   - one tab per module (named by module id, e.g. "m1-thinking"); Think First rows go to "think-first",
 *     check-in rows go to "checkin" (with a round column: 4w, 3m, 6m)
 *   - "Progress": one small row each time a learner finishes a lesson (no answers), to see drop-off
 *   - "Learners": one row per SPARK code, updated as modules come in (see LEARNER COLUMNS below)
 *   - "Codes to check": a typed-in SPARK code that has no earlier row, which may be a typo
 *   - "Scoring": an empty tab for rubric scores, keyed by code and module, so scorers never edit raw rows
 *
 * From v3: comparison-group fields (armCases, armChange), codeSource and isTest on every row;
 * planted-case scores split into wrong facts found, missing context found and false alarms; where each
 * module's main reason came from; side-by-side results; the Module 8 revisit; and the check-in.
 * Test runs (pages opened with ?test=1) are kept, marked isTest = 1, so they can be filtered out.
 *
 * To update (keeps the same web address, so the site needs no change):
 * 1. Open the response Sheet > Extensions > Apps Script.
 * 2. Replace the old code with this whole file and click Save.
 * 3. Deploy > Manage deployments > pencil (Edit) on the existing deployment > Version: "New version" > Deploy.
 *    (Don't choose "New deployment": that makes a new address.)
 * Earlier rows stay where they are. New columns are added to the right as new fields arrive.
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const data = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    setupScoring_(ss);
    if (data.type === 'progress') {
      const answers = data.answers;
      delete data.answers;
      appendByHeader_(ss, 'Progress', data);
      if (answers && data.learnerCode) {
        answers.receivedAt = new Date().toISOString();
        upsertAttempt_(ss, String(data.module || 'think-first'), answers);
      }
    } else {
      const tab = data.module ? String(data.module) : 'think-first';
      data.receivedAt = new Date().toISOString();
      if (!data.status) data.status = 'submitted';
      upsertAttempt_(ss, tab, data);
      if (data.learnerCode) {
        if (data.codeSource === 'typed' && !learnerExists_(ss, data.learnerCode)) {
          appendByHeader_(ss, 'Codes to check', {
            receivedAt: data.receivedAt, learnerCode: data.learnerCode, module: tab,
            name: data.name, org: data.org, section: data.section, cohort: data.cohort,
            note: 'Typed code with no earlier row. Check for a typo before merging.'
          });
        }
        updateLearner_(ss, data);
      }
    }
    return ContentService.createTextOutput('ok');
  } finally {
    lock.releaseLock();
  }
}

function sheet_(ss, name) {
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

function clean_(v) {
  v = v === undefined || v === null ? '' : String(v);
  // Stop text that starts with = + - @ from being read as a formula.
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

function headers_(sh, keys) {
  let headers = sh.getLastColumn() > 0 ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0] : [];
  let changed = false;
  keys.forEach(function (k) { if (headers.indexOf(k) === -1) { headers.push(k); changed = true; } });
  if (changed || sh.getFrozenRows() === 0) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return headers;
}

function appendByHeader_(ss, name, data) {
  const sh = sheet_(ss, name);
  const headers = headers_(sh, Object.keys(data));
  sh.appendRow(headers.map(function (h) { return clean_(data[h]); }));
}

// One row per learner per attempt: update the learner's open ("in progress") row, or start a new one.
function upsertAttempt_(ss, name, data) {
  const sh = sheet_(ss, name);
  const keys = ['status', 'learnerCode'].concat(Object.keys(data));
  const headers = headers_(sh, keys);
  const codeCol = headers.indexOf('learnerCode'), statusCol = headers.indexOf('status');
  let rowIndex = -1;
  if (sh.getLastRow() > 1) {
    const vals = sh.getRange(2, 1, sh.getLastRow() - 1, headers.length).getValues();
    for (let i = vals.length - 1; i >= 0; i--) {
      if (String(vals[i][codeCol]).toUpperCase() === String(data.learnerCode).toUpperCase() &&
          String(vals[i][statusCol]) === 'in progress') { rowIndex = i + 2; break; }
    }
  }
  const row = headers.map(function (h) { return clean_(data[h]); });
  if (rowIndex === -1) sh.appendRow(row);
  else sh.getRange(rowIndex, 1, 1, headers.length).setValues([row]);
}

function setupScoring_(ss) {
  if (ss.getSheetByName('Scoring')) return;
  const sh = ss.insertSheet('Scoring');
  const h = ['learnerCode', 'module', 'item', 'score', 'scorer', 'scoredAt', 'notes'];
  sh.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight('bold');
  sh.setFrozenRows(1);
  sh.getRange(2, 1).setNote('Items: reconstruct (M8: does it match what they wrote in M5? 0-2), hadAssumed (surface or framing), ' +
    'shiftConfirmed (side-by-side pair really differs? 0/1), shiftKind (surface or framing), specificity (record names what was checked and why, 0-2). ' +
    'Score for specifics, not for being right.');
}

function learnerExists_(ss, code) {
  const sh = ss.getSheetByName('Learners');
  if (!sh || sh.getLastRow() < 2) return false;
  const headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  const col = headers.indexOf('learnerCode') + 1;
  if (!col) return false;
  const codes = sh.getRange(2, col, sh.getLastRow() - 1, 1).getValues();
  for (let i = 0; i < codes.length; i++) if (String(codes[i][0]).toUpperCase() === String(code).toUpperCase()) return true;
  return false;
}

/* LEARNER COLUMNS: one row per SPARK code. Later submissions of the same module overwrite that module's columns.
 * Who: code, name, organization, section, group, consent, the three comparison groups, test flag.
 * Per module (M1..M8, TF for Think First): submitted, quick checks, where the main reason came from,
 *   side-by-side pair, flag, what the learner noticed, and unnoticed (flagged but "They say the same thing").
 * Checking: M1 and M5 planted case, facts found, context found, false alarms, confidence.
 * Revisiting: M8 version shown, whether the M5 record was on the device, reopen action, reopen correct.
 * Lasting: check-in rounds (CI_4w, CI_3m, CI_6m): submitted, habit used most, confidence before and after.
 * Summary: keptWithoutChecking (number of modules where the main reason was AI's suggestion kept without
 *   checking) and unnoticedShifts (number of modules with an unnoticed shift).
 */
function updateLearner_(ss, d) {
  const sh = sheet_(ss, 'Learners');
  const m = String(d.module || 'think-first');
  const short = m === 'checkin' ? 'CI_' + (d.round || '4w') : m === 'think-first' ? 'TF' : (m.match(/^m\d/) || [m])[0].toUpperCase();
  const vals = {
    learnerCode: d.learnerCode, name: d.name, org: d.org, section: d.section,
    cohort: d.cohort, consent: d.consent, armCases: d.armCases, armChange: d.armChange,
    isTest: d.isTest, lastUpdate: d.receivedAt
  };
  vals[short + '_submitted'] = d.receivedAt;
  vals[short + '_quickChecks'] = d.quickChecks;
  vals[short + '_reasonSource'] = d.reasonSource;
  if (d.shiftPair !== undefined) {
    vals[short + '_shiftPair'] = d.shiftPair;
    vals[short + '_shiftFlag'] = d.shiftFlag;
    vals[short + '_shiftNoticed'] = d.shiftNoticed;
    vals[short + '_unnoticed'] = (String(d.shiftFlag) === '1' && d.shiftNoticed === 'They say the same thing') ? 1 : 0;
  }
  if (d.plantedCase !== undefined && (short === 'M1' || short === 'M5')) {
    vals[short + '_plantedCase'] = d.plantedCase;
    vals[short + '_factFound'] = d.factFound;
    vals[short + '_contextFound'] = d.contextFound;
    vals[short + '_falseAlarms'] = d.falseAlarms;
    vals[short + '_plantedConfidence'] = short === 'M1' ? d.plantedConfM1 : d.plantedConfM5;
  }
  if (short === 'M5') vals.M5_verdictConfidence = d.verdictConf;
  if (short === 'M1') { vals.M1_confidenceBefore = d.conf1; vals.M1_confidenceAfter = d.conf2; }
  if (short === 'M8') {
    vals.M8_finalConfidence = d.confFinal;
    vals.M8_revisitVersion = d.revisitVersion;
    vals.M8_m5RecordOnDevice = d.m5Found;
    vals.M8_reopenAction = d.reopenAction;
    vals.M8_reopenCorrect = d.reopenCorrect;
  }
  if (m === 'checkin') {
    vals[short + '_habitMost'] = d.habitMost;
    vals[short + '_confidenceBefore'] = d.conf1;
    vals[short + '_confidenceAfter'] = d.conf2;
  }
  const keys = Object.keys(vals).concat(['keptWithoutChecking', 'unnoticedShifts']);
  const headers = headers_(sh, keys);
  const codeCol = headers.indexOf('learnerCode') + 1;
  let rowIndex = -1;
  if (sh.getLastRow() > 1) {
    const codes = sh.getRange(2, codeCol, sh.getLastRow() - 1, 1).getValues();
    for (let i = 0; i < codes.length; i++) if (String(codes[i][0]).toUpperCase() === String(d.learnerCode).toUpperCase()) { rowIndex = i + 2; break; }
  }
  if (rowIndex === -1) { rowIndex = sh.getLastRow() + 1; }
  const current = rowIndex <= sh.getLastRow()
    ? sh.getRange(rowIndex, 1, 1, headers.length).getValues()[0]
    : headers.map(function () { return ''; });
  if (current[codeCol - 1]) vals.learnerCode = current[codeCol - 1]; // keep the code as first written
  const row = headers.map(function (h, i) {
    return vals[h] === undefined || vals[h] === '' ? current[i] : clean_(vals[h]);
  });
  // Summary counts across modules
  let kept = 0, unnoticed = 0;
  headers.forEach(function (h, i) {
    if (/_reasonSource$/.test(h) && /without checking/i.test(String(row[i]))) kept++;
    if (/_unnoticed$/.test(h) && String(row[i]) === '1') unnoticed++;
  });
  row[headers.indexOf('keptWithoutChecking')] = kept;
  row[headers.indexOf('unnoticedShifts')] = unnoticed;
  sh.getRange(rowIndex, 1, 1, headers.length).setValues([row]);
}
