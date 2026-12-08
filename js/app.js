'use strict';

// Page Replacement Analyzer — simulation engines are kept separate from the UI.
const $ = id => document.getElementById(id);
const EXAMPLE = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2];
let refs = [...EXAMPLE], frames = 3, algorithm = 'FIFO', steps = [], cursor = 0, timer = null, lastEffect = -1;
let practiceIndex = 0, raceCursor = 0, raceTimer = null;

// FIFO: evict the page that entered memory earliest (queue order).
function runFIFO(reference, frameCount) {
  const memory = Array(frameCount).fill(null), queue = [], output = [];
  reference.forEach((page, index) => {
    const hit = memory.includes(page); let victim = null;
    let victimReason = '';
    if (!hit) {
      const empty = memory.indexOf(null);
      if (empty !== -1) memory[empty] = page;
      else { victim = queue.shift(); victimReason = `Page ${victim} entered memory before the other resident pages, so FIFO removes the oldest-loaded page.`; memory[memory.indexOf(victim)] = page; }
      queue.push(page);
    }
    output.push({ index, page, frames: [...memory], hit, victim, victimReason, algorithm: 'FIFO' });
  });
  return output;
}

// LRU: evict the resident page whose most recent access was farthest in the past.
function runLRU(reference, frameCount) {
  const memory = Array(frameCount).fill(null), lastUsed = new Map(), output = [];
  reference.forEach((page, index) => {
    const hit = memory.includes(page); let victim = null;
    let victimReason = '';
    if (!hit) {
      const empty = memory.indexOf(null);
      if (empty !== -1) memory[empty] = page;
      else {
        victim = memory.reduce((oldPage, candidate) => lastUsed.get(candidate) < lastUsed.get(oldPage) ? candidate : oldPage, memory[0]);
        victimReason = `Page ${victim} was last used at reference ${lastUsed.get(victim) + 1}, earlier than the other resident pages, so LRU removes it.`;
        memory[memory.indexOf(victim)] = page;
      }
    }
    lastUsed.set(page, index);
    output.push({ index, page, frames: [...memory], hit, victim, victimReason, algorithm: 'LRU' });
  });
  return output;
}

// Optimal: evict the resident page whose next use is farthest away (or never occurs again).
function runOptimal(reference, frameCount) {
  const memory = Array(frameCount).fill(null), output = [];
  reference.forEach((page, index) => {
    const hit = memory.includes(page); let victim = null;
    let victimReason = '';
    if (!hit) {
      const empty = memory.indexOf(null);
      if (empty !== -1) memory[empty] = page;
      else {
        const nextUses = memory.map(resident => reference.indexOf(resident, index + 1));
        let slot = nextUses.indexOf(-1);
        if (slot === -1) slot = nextUses.indexOf(Math.max(...nextUses));
        victim = memory[slot];
        victimReason = nextUses[slot] === -1 ? `Page ${victim} is never requested again, so Optimal removes it.` : `Page ${victim} is needed again at reference ${nextUses[slot] + 1}, later than the other resident pages, so Optimal removes it.`;
        memory[slot] = page;
      }
    }
    output.push({ index, page, frames: [...memory], hit, victim, victimReason, algorithm: 'Optimal' });
  });
  return output;
}

const engines = { FIFO: runFIFO, LRU: runLRU, Optimal: runOptimal };
const names = Object.keys(engines);
const colors = { FIFO: '#f59e0b', LRU: '#38bdf8', Optimal: '#10b981' };
function stats(sequence) {
  const hit = sequence.filter(step => step.hit).length, fault = sequence.length - hit;
  return { hit, fault, total: sequence.length, ratio: sequence.length ? hit / sequence.length * 100 : 0, faultRate: sequence.length ? fault / sequence.length * 100 : 0 };
}
function stop() { if (timer) clearInterval(timer); timer = null; const playButton = $('playBtn'); if (playButton) playButton.textContent = '▶ Play'; }
function navigate(page) {
  document.querySelectorAll('.nav button').forEach(button => button.classList.toggle('active', button.dataset.page === page));
  document.querySelectorAll('.page').forEach(section => section.classList.toggle('active', section.id === page));
  const active = document.querySelector(`.nav button[data-page="${page}"]`);
  $('crumb').textContent = active ? active.textContent.trim() : page;
  $('sidebar').classList.remove('open');
  if (page === 'results') renderResults();
  if (page === 'race') renderRace();
}
function build() {
  stop(); stopRace(); raceCursor = 0; steps = engines[algorithm](refs, frames); cursor = 0; lastEffect = -1;
  $('frameGrid').style.setProperty('--frames', frames);
  $('frameGrid').innerHTML = Array.from({ length: frames }, (_, i) => `<div class="frame-cell empty" id="frame${i}"><span class="num">—</span><small>Frame ${i + 1}</small></div>`).join('');
  $('algoBadge').textContent = algorithm; $('notice').textContent = '';
  render(); renderResults(); renderRace(); makePracticeQuestion();
}
function renderTimeline() {
  const host = $('memoryTimeline');
  host.style.setProperty('--timeline-steps', steps.length);
  const header = `<div class="timeline-row timeline-header"><div class="timeline-label">Frame</div>${steps.map((step, i) => `<div class="timeline-step ${i === cursor - 1 ? 'timeline-current' : ''}" title="Step ${i + 1}: page ${step.page}">${i + 1}<small>${step.page}</small></div>`).join('')}</div>`;
  const rows = Array.from({ length: frames }, (_, frameIndex) => `<div class="timeline-row"><div class="timeline-label">Frame ${frameIndex + 1}</div>${steps.map((step, i) => {
    const page = step.frames[frameIndex];
    const changed = i === 0 ? page !== null : page !== steps[i - 1].frames[frameIndex];
    const kind = step.hit ? 'timeline-hit' : step.victim !== null ? 'timeline-replace' : 'timeline-load';
    return `<div class="timeline-cell ${page === null ? 'timeline-empty' : kind} ${i === cursor - 1 ? 'timeline-current' : ''}" title="Step ${i + 1}: ${page === null ? 'Empty' : `Page ${page}`} · ${step.hit ? 'Hit' : step.victim !== null ? `Replaced ${step.victim}` : 'Loaded'}">${page === null ? '–' : page}${changed ? '<i></i>' : ''}</div>`;
  }).join('')}</div>`).join('');
  host.innerHTML = `<div class="timeline-scroll">${header}${rows}</div>`;
}
function render() {
  const done = steps.slice(0, cursor), current = steps[cursor - 1];
  $('progress').textContent = `STEP ${cursor} / ${refs.length}`;
  $('referenceRow').innerHTML = refs.map((page, i) => `<div class="ref-chip ${i === cursor - 1 ? 'current' : i < cursor - 1 ? 'done' : ''}" title="Reference ${i + 1}: page ${page}">${page}</div>`).join('');
  const state = current ? current.frames : Array(frames).fill(null);
  state.forEach((page, i) => {
    const cell = $(`frame${i}`); cell.className = `frame-cell ${page === null ? 'empty' : ''}`;
    if (current && cursor - 1 === lastEffect && page === current.page) cell.classList.add(current.hit ? 'hit' : 'insert');
    cell.querySelector('.num').textContent = page === null ? '—' : page;
  });
  const summary = stats(done);
  $('totalStat').textContent = summary.total; $('faultStat').textContent = summary.fault; $('hitStat').textContent = summary.hit; $('ratioStat').textContent = `${summary.ratio.toFixed(1)}%`;
  $('traceBody').innerHTML = done.length ? done.map((step, i) => `<tr class="${i === cursor - 1 ? 'active-row' : ''}"><td>${i + 1}</td><td>${step.page}</td><td>[ ${step.frames.map(value => value === null ? '–' : value).join(' · ')} ]</td><td><span class="tag ${step.hit ? 'hit' : 'fault'}">${step.hit ? 'HIT' : 'FAULT'}</span></td><td>${step.victim === null ? '—' : step.victim}</td></tr>`).join('') : '<tr><td colspan="5" class="empty-state">Your simulation trace will appear here.</td></tr>';
  if (!current) $('explanation').textContent = 'Press Play or Step Forward to begin. A hit means the requested page is already in memory.';
  else if (current.hit) $('explanation').textContent = `Page ${current.page} is already in memory, so this is a page hit. No page needs to be removed.`;
  else if (current.victim === null) $('explanation').textContent = `Page ${current.page} is not in memory, so this is a page fault. An empty frame is available, so the page is loaded without removing another page.`;
  else $('explanation').textContent = `Page ${current.page} is not in memory, so this is a page fault. ${current.victimReason} Page ${current.page} is loaded into the freed frame.`;
  $('backBtn').disabled = cursor === 0; $('nextBtn').disabled = cursor === steps.length;
  renderTimeline();
}
function advance(amount) { stop(); cursor = Math.max(0, Math.min(steps.length, cursor + amount)); lastEffect = cursor - 1; render(); }
function play() {
  if (timer) { stop(); return; }
  if (cursor >= steps.length) cursor = 0;
  $('playBtn').textContent = 'Ⅱ Pause';
  timer = setInterval(() => { if (cursor < steps.length) { cursor++; lastEffect = cursor - 1; render(); } else stop(); }, Number($('speed').value));
}
function validateReferenceString(raw) {
  const value = String(raw ?? '').trim();
  if (!value) return { valid: false, error: 'Please enter a reference string.' };
  if (/^,|,$|,\s*,/.test(value)) return { valid: false, error: 'Avoid empty page entries. Separate page numbers with a single comma or spaces.' };
  const parts = value.split(/[\s,]+/);
  if (parts.length > 50) return { valid: false, error: 'The reference string can contain at most 50 page requests.' };
  if (parts.some(token => !/^\d+$/.test(token))) return { valid: false, error: 'Page IDs must be non-negative whole numbers (no letters, decimals, or minus signs).' };
  const values = parts.map(Number);
  if (values.some(page => !Number.isSafeInteger(page) || page > 999)) return { valid: false, error: 'Page IDs must be between 0 and 999.' };
  return { valid: true, values };
}
function parseInput() {
  const result = validateReferenceString($('reference').value);
  if (!result.valid) { $('notice').textContent = result.error; $('reference').setAttribute('aria-invalid', 'true'); return false; }
  refs = result.values; $('notice').textContent = ''; $('reference').removeAttribute('aria-invalid'); return true;
}
function svgText(x, y, text, anchor = 'middle') { return `<text x="${x}" y="${y}" text-anchor="${anchor}">${text}</text>`; }
function renderResults() {
  const results = names.map(name => ({ name, ...stats(engines[name](refs, frames)) }));
  const max = Math.max(1, ...results.map(result => result.total));
  let bar = '<line x1="45" y1="220" x2="500" y2="220" stroke="#475569"/>';
  results.forEach((result, i) => {
    const x = 110 + i * 145, scale = 155 / max, faultHeight = result.fault * scale, hitHeight = result.hit * scale;
    bar += `<rect x="${x}" y="${220 - faultHeight}" width="34" height="${faultHeight}" rx="5" fill="#f59e0b"/><rect x="${x + 39}" y="${220 - hitHeight}" width="34" height="${hitHeight}" rx="5" fill="#10b981"/>${svgText(x + 36, 242, result.name)}${svgText(x + 17, Math.max(18, 215 - faultHeight), result.fault)}${svgText(x + 56, Math.max(18, 215 - hitHeight), result.hit)}`;
  });
  bar += svgText(235, 263, 'Amber = faults     Green = hits'); $('barChart').innerHTML = bar;
  const series = names.map(name => ({ name, values: Array.from({ length: 10 }, (_, i) => stats(engines[name](refs, i + 1)).fault) }));
  const maxFaults = Math.max(1, ...series.flatMap(item => item.values));
  let line = '<line x1="45" y1="220" x2="495" y2="220" stroke="#475569"/>';
  for (let k = 0; k <= 4; k++) { const y = 220 - k * 43; line += `<line class="gridline" x1="45" y1="${y}" x2="495" y2="${y}"/>${svgText(31, y + 3, Math.round(maxFaults * k / 4), 'end')}`; }
  for (let i = 0; i < 10; i++) line += svgText(49 + i * 48, 240, i + 1);
  series.forEach(item => {
    const points = item.values.map((value, i) => `${49 + i * 48},${220 - value / maxFaults * 172}`).join(' ');
    line += `<polyline points="${points}" fill="none" stroke="${colors[item.name]}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    item.values.forEach((value, i) => { line += `<circle cx="${49 + i * 48}" cy="${220 - value / maxFaults * 172}" r="3.5" fill="${colors[item.name]}"/>`; });
  });
  const legendX = [135, 225, 315];
  series.forEach((item, i) => { line += `<line x1="${legendX[i]}" y1="262" x2="${legendX[i] + 17}" y2="262" stroke="${colors[item.name]}" stroke-width="3"/>${svgText(legendX[i] + 23, 266, item.name, 'start')}`; });
  // Belady's anomaly is a fault-count increase after adding a frame; report each affected algorithm and transition.
  const anomalies = [];
  series.forEach(item => item.values.forEach((value, i) => {
    if (i > 0 && value > item.values[i - 1]) anomalies.push({ algorithm: item.name, fromFrames: i, toFrames: i + 1, fromFaults: item.values[i - 1], toFaults: value });
  }));
  if (anomalies.length) line += '<text x="270" y="18" text-anchor="middle" fill="#f87171" style="font:700 10px system-ui">▲ Belady anomaly detected</text>';
  $('lineChart').innerHTML = line;
  const bestFaults = Math.min(...results.map(result => result.fault));
  $('comparisonBody').innerHTML = results.map(result => `<tr class="${result.fault === bestFaults ? 'compare-best' : ''}"><td>${result.name}</td><td>${result.fault}</td><td>${result.hit}</td><td>${result.ratio.toFixed(1)}%</td><td>${result.fault === bestFaults ? '<span class="tag hit">Best · Fewest faults</span>' : '<span style="color:#94a3b8">Compared</span>'}</td></tr>`).join('');
  const sorted = [...results].sort((a, b) => a.fault - b.fault);
  let conclusion = `${sorted[0].name} had the fewest page faults (${sorted[0].fault}) with ${frames} frame${frames === 1 ? '' : 's'}. ${sorted[1].name} was next with ${sorted[1].fault} faults.`;
  conclusion += anomalies.length ? ` Belady's anomaly: ${anomalies.map(item => `${item.algorithm} increased from ${item.fromFaults} faults with ${item.fromFrames} frames to ${item.toFaults} faults with ${item.toFrames} frames`).join('; ')}.` : ' No Belady anomaly appeared for FIFO, LRU, or Optimal in this 1–10 frame test.';
  $('conclusion').textContent = conclusion;
  const fifoFaults = results.find(result => result.name === 'FIFO').fault;
  $('faultRateInsight').textContent = `${results.find(result => result.name === 'Optimal').faultRate.toFixed(1)}%`;
  $('bestRatioInsight').textContent = `${Math.max(...results.map(result => result.ratio)).toFixed(1)}%`;
  $('faultsSavedInsight').textContent = Math.max(0, fifoFaults - bestFaults);
  $('frameInsight').textContent = frames;
  window.currentResults = results; window.currentAnomalies = anomalies; window.currentFaultSeries = series;
}
function stopRace() {
  if (raceTimer) clearInterval(raceTimer);
  raceTimer = null;
  const button = $('racePlay');
  if (button) button.textContent = '▶ Play race';
}
function stepRace(amount) {
  stopRace();
  raceCursor = Math.max(0, Math.min(refs.length, raceCursor + amount));
  renderRace();
}
function playRace() {
  if (raceTimer) { stopRace(); return; }
  if (raceCursor >= refs.length) raceCursor = 0;
  $('racePlay').textContent = 'Ⅱ Pause race';
  raceTimer = setInterval(() => {
    if (raceCursor < refs.length) { raceCursor++; renderRace(); }
    else stopRace();
  }, Number($('speed').value));
}
function renderRace() {
  if (!$('raceBoard')) return;
  const raceResults = names.map(name => ({ name, steps: engines[name](refs, frames) }));
  $('raceSummary').innerHTML = raceResults.map(result => {
    const summary = stats(result.steps);
    return `<article class="card race-summary"><div class="race-name" style="color:${colors[result.name]}">${result.name}</div><div class="race-number">${summary.fault}</div><div class="race-caption">page faults · ${summary.hit} hits</div><div class="race-track"><span style="width:${summary.total ? summary.fault / summary.total * 100 : 0}%;background:${colors[result.name]}" ></span></div><small>${summary.ratio.toFixed(1)}% hit ratio</small></article>`;
  }).join('');
  $('raceBoard').style.setProperty('--race-count', refs.length);
  $('raceBoard').innerHTML = raceResults.map(result => `<div class="race-lane"><div class="race-lane-title" style="color:${colors[result.name]}">${result.name}</div><div class="race-steps">${result.steps.map((step, i) => `<div class="race-step ${step.hit ? 'race-hit' : step.victim !== null ? 'race-replace' : 'race-load'} ${i === raceCursor - 1 ? 'race-step-current' : ''} ${i >= raceCursor ? 'race-step-future' : ''}" title="Step ${step.index + 1}: page ${step.page} · ${step.hit ? 'Hit' : step.victim !== null ? `Replaced ${step.victim}` : 'Fault'}"><b>${step.page}</b><small>${step.frames.map(value => value === null ? '–' : value).join(' ')}</small></div>`).join('')}</div></div>`).join('');
  const sorted = raceResults.map(result => ({ name: result.name, ...stats(result.steps) })).sort((a, b) => a.fault - b.fault);
  $('raceTable').innerHTML = sorted.map((result, index) => `<tr class="${index === 0 ? 'compare-best' : ''}"><td>${result.name}</td><td>${result.fault}</td><td>${result.hit}</td><td>${result.ratio.toFixed(1)}%</td><td>${index === 0 ? '<span class="tag hit">1st · Best</span>' : `${index + 1}${index === 1 ? 'nd' : 'rd'}`}</td></tr>`).join('');
  $('raceProgress').textContent = `STEP ${raceCursor} / ${refs.length}`;
  $('raceBack').disabled = raceCursor === 0; $('raceNext').disabled = raceCursor === refs.length;
  const current = raceCursor ? refs[raceCursor - 1] : null;
  $('raceExplanation').textContent = current === null ? 'Ready: all three algorithms are at the start. Advance one reference at a time or play the race.' : `All algorithms have processed ${raceCursor} of ${refs.length} requests. Current request: page ${current}. The highlighted column shows the same request across FIFO, LRU and Optimal.`;
}
function makePracticeQuestion() {
  const candidates = steps.map((step, index) => ({ ...step, index }));
  if (!candidates.length) return;
  const selected = candidates[practiceIndex % candidates.length]; practiceIndex++;
  const before = selected.index === 0 ? Array(frames).fill(null) : [...steps[selected.index - 1].frames];
  $('practiceStep').textContent = `STEP ${selected.index + 1} · ${algorithm}`;
  $('practicePrompt').textContent = `The next request is page ${selected.page}. Is it a hit or fault, and which page (if any) will be removed?`;
  $('practiceContext').textContent = `Before this request, memory contains ${before.map(value => value === null ? 'an empty slot' : `page ${value}`).join(', ')}. Predict the result using ${algorithm}.`;
  $('practiceMemory').style.setProperty('--practice-frames', frames);
  $('practiceMemory').innerHTML = before.map((value, index) => `<div class="practice-frame ${value === null ? 'empty' : ''}"><small>FRAME ${index + 1}</small><b>${value === null ? '–' : value}</b></div>`).join('');
  $('practiceResult').value = '';
  const victimOptions = ['<option value="none">No page is removed</option>', ...before.filter(value => value !== null).map(value => `<option value="${value}">Page ${value}</option>`)];
  $('practiceVictim').innerHTML = victimOptions.join('');
  $('practiceFeedback').textContent = 'Choose your prediction, then check your answer.'; $('practiceFeedback').className = 'practice-feedback';
  window.practiceQuestion = { ...selected, before };
}
function checkPractice(reveal = false) {
  const question = window.practiceQuestion; if (!question) { makePracticeQuestion(); return; }
  const correctResult = question.hit ? 'hit' : 'fault', correctVictim = question.victim === null ? 'none' : String(question.victim);
  const explanation = question.hit ? `Page ${question.page} is already in memory, so it is a hit.` : question.victim === null ? `Page ${question.page} causes a fault, but an empty frame is available. No victim is removed.` : `Page ${question.page} causes a fault. ${question.victimReason} The incoming page is then loaded.`;
  if (reveal) { $('practiceFeedback').textContent = `Correct answer: ${question.hit ? 'Page hit' : 'Page fault'} · ${question.victim === null ? 'No victim' : `Victim page ${question.victim}`}. ${explanation}`; $('practiceFeedback').className = 'practice-feedback'; return; }
  const correct = $('practiceResult').value === correctResult && $('practiceVictim').value === correctVictim;
  $('practiceFeedback').textContent = `${correct ? 'Correct! ' : 'Not quite. '} ${explanation}`;
  $('practiceFeedback').className = `practice-feedback ${correct ? 'good' : 'try-again'}`;
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
}
function reportChart(svgElement) {
  if (!svgElement) return '<p>Chart unavailable.</p>';
  const clone = svgElement.cloneNode(true);
  clone.setAttribute('width', '100%'); clone.setAttribute('height', 'auto');
  const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
  style.textContent = 'text{fill:#475569;font:10px Arial,sans-serif}.gridline{stroke:#cbd5e1;stroke-dasharray:3 5}.chart-label{fill:#475569}';
  clone.insertBefore(style, clone.firstChild);
  return clone.outerHTML;
}
function exportReport() {
  const results = names.map(name => ({ name, ...stats(engines[name](refs, frames)) }));
  const resultRows = results.map(result => `<tr><td>${result.name}</td><td>${result.fault}</td><td>${result.hit}</td><td>${result.ratio.toFixed(1)}%</td><td>${result.faultRate.toFixed(1)}%</td></tr>`).join('');
  const traceRows = names.map(name => {
    const trace = engines[name](refs, frames);
    return `<h2>${name} execution trace</h2><div class="table-scroll"><table><thead><tr><th>Step</th><th>Page</th><th>Frames after access</th><th>Result</th><th>Victim</th><th>Why this victim?</th></tr></thead><tbody>${trace.map(step => `<tr><td>${step.index + 1}</td><td>${step.page}</td><td>[ ${step.frames.map(value => value === null ? '–' : value).join(' · ')} ]</td><td>${step.hit ? 'HIT' : 'FAULT'}</td><td>${step.victim === null ? '—' : step.victim}</td><td>${escapeHTML(step.hit ? 'Already resident; no eviction.' : step.victimReason || 'An empty frame was available.')}</td></tr>`).join('')}</tbody></table></div>`;
  }).join('');
  const sweepRows = names.map(name => `<tr><td>${name}</td>${Array.from({ length: 10 }, (_, i) => `<td>${stats(engines[name](refs, i + 1)).fault}</td>`).join('')}</tr>`).join('');
  const anomalies = window.currentAnomalies || [];
  const anomalyText = anomalies.length ? anomalies.map(item => `${item.algorithm}: ${item.fromFaults} faults with ${item.fromFrames} frames → ${item.toFaults} faults with ${item.toFrames} frames`).join('<br>') : 'No Belady anomaly was detected for these algorithms and this reference string across 1–10 frames.';
  const sorted = [...results].sort((a, b) => a.fault - b.fault);
  const conclusion = `${sorted[0].name} had the fewest page faults (${sorted[0].fault}) using ${frames} frames. ${sorted[1].name} recorded ${sorted[1].fault} faults. Optimal is a theoretical benchmark because it requires future-reference knowledge.`;
  const barSvg = reportChart($('barChart')), lineSvg = reportChart($('lineChart'));
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page Replacement Analyzer — Performance Report</title><style>
  *{box-sizing:border-box}body{font:14px Arial,sans-serif;color:#172033;max-width:1120px;margin:32px auto;padding:0 22px;line-height:1.55}h1{color:#0f766e;margin-bottom:4px}h2{margin:30px 0 10px;color:#0f172a;font-size:19px}h3{font-size:15px;color:#0f172a}.muted{color:#64748b}.meta,.finding{background:#f1f5f9;padding:14px 16px;border-radius:10px;margin:16px 0}.charts{display:grid;grid-template-columns:1fr 1fr;gap:20px}.chart-card{border:1px solid #cbd5e1;border-radius:12px;padding:12px;min-width:0}.chart-card svg{width:100%;height:auto;display:block}.table-scroll{max-width:100%;overflow-x:auto}table{border-collapse:collapse;width:100%;margin:12px 0 24px;font-size:12px}th,td{border:1px solid #cbd5e1;padding:8px;text-align:left;vertical-align:top}th{background:#e2e8f0}td{overflow-wrap:anywhere}.best{background:#dcfce7}.anomaly{border-left:4px solid #dc2626;padding:12px;background:#fef2f2}.button{display:inline-block;padding:10px 16px;background:#0f766e;color:white;border:0;border-radius:8px;text-decoration:none;cursor:pointer;margin:16px 0}@media(max-width:720px){.charts{grid-template-columns:1fr}body{padding:0 12px}}@media print{body{margin:0 auto;padding:0 10mm}.button{display:none}.chart-card{break-inside:avoid}h2{break-after:avoid}table{font-size:9px}tr{break-inside:avoid}}
  </style></head><body><h1>Page Replacement Analyzer</h1><p class="muted">Operating Systems · Virtual Memory · Simulation performance report</p><div class="meta"><b>Reference string:</b> ${refs.join(', ')}<br><b>Frame count for main comparison:</b> ${frames}<br><b>Reference count:</b> ${refs.length}<br><b>Generated:</b> ${escapeHTML(new Date().toLocaleString())}</div>
  <h2>1. Algorithm comparison</h2><div class="table-scroll"><table><thead><tr><th>Algorithm</th><th>Faults</th><th>Hits</th><th>Hit ratio</th><th>Fault rate</th></tr></thead><tbody>${results.map(result => `<tr class="${result.fault === sorted[0].fault ? 'best' : ''}"><td>${result.name}</td><td>${result.fault}</td><td>${result.hit}</td><td>${result.ratio.toFixed(1)}%</td><td>${result.faultRate.toFixed(1)}%</td></tr>`).join('')}</tbody></table></div>
  <div class="finding"><b>Conclusion:</b> ${conclusion}</div><h2>2. Performance charts</h2><div class="charts"><div class="chart-card"><h3>Page faults and hits</h3>${barSvg}</div><div class="chart-card"><h3>Page faults by frame count</h3>${lineSvg}</div></div>
  <h2>3. Page faults for 1–10 frames</h2><div class="table-scroll"><table><thead><tr><th>Algorithm</th>${Array.from({length:10},(_,i)=>`<th>${i+1}</th>`).join('')}</tr></thead><tbody>${sweepRows}</tbody></table></div>
  <h2>4. Belady's anomaly analysis</h2><div class="anomaly">${anomalyText}</div><p class="muted">An anomaly is recorded when an algorithm has more page faults after increasing the frame count by one. FIFO can exhibit this behavior; LRU and Optimal are stack algorithms and should not exhibit it under the standard model.</p>
  <h2>5. Detailed execution traces</h2>${traceRows}<h2>6. Methodology note</h2><p>FIFO removes the earliest-loaded page. LRU removes the page whose last use is farthest in the past. Optimal removes the page whose next use is farthest in the future (or that is never used again). Optimal is a theoretical benchmark because future references are not normally known by a real operating system.</p><button class="button" onclick="window.print()">Print / Save as PDF</button></body></html>`;
  const blob = new Blob([html], { type: 'text/html' }), url = URL.createObjectURL(blob), link = document.createElement('a');
  link.href = url; link.download = 'Page_Replacement_Analyzer_Performance_Report.html'; document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function runProjectChecks() {
  const cases = [];
  const add = (name, expected, actual) => cases.push({ name, expected, actual, pass: expected === actual });
  const valid = raw => validateReferenceString(raw).valid;
  add('Empty reference string is rejected', false, valid(''));
  add('Negative page ID is rejected', false, valid('1, -2, 3'));
  add('Decimal page ID is rejected', false, valid('1, 2.5, 3'));
  add('Text token is rejected', false, valid('1, two, 3'));
  add('Page ID above 999 is rejected', false, valid('1000, 2'));
  add('Repeated comma creates an empty token and is rejected', false, valid('1,,2'));
  add('50 page requests are accepted', true, valid(Array.from({length:50},(_,i)=>i%10).join(',')));
  add('51 page requests are rejected', false, valid(Array.from({length:51},(_,i)=>i%10).join(',')));
  add('Single page with one frame gives one fault', '1/0', `${stats(runFIFO([0],1)).fault}/${stats(runFIFO([0],1)).hit}`);
  add('Repeated same page gives one fault then two hits', '1/2', `${stats(runFIFO([4,4,4],1)).fault}/${stats(runFIFO([4,4,4],1)).hit}`);
  add('FIFO classic Belady test: 3 frames', 9, stats(runFIFO([1,2,3,4,1,2,5,1,2,3,4,5],3)).fault);
  add('FIFO classic Belady test: 4 frames', 10, stats(runFIFO([1,2,3,4,1,2,5,1,2,3,4,5],4)).fault);
  add('LRU sample: 3 frames', 10, stats(runLRU([1,2,3,4,1,2,5,1,2,3,4,5],3)).fault);
  add('Optimal sample: 3 frames', 7, stats(runOptimal([1,2,3,4,1,2,5,1,2,3,4,5],3)).fault);
  const passed = cases.filter(item => item.pass).length;
  $('checksRun').textContent = cases.length; $('checksPassed').textContent = passed; $('checksFailed').textContent = cases.length - passed;
  $('testResults').innerHTML = cases.map(item => `<tr><td>${escapeHTML(item.name)}</td><td>${escapeHTML(item.expected)}</td><td><span class="tag ${item.pass ? 'hit' : 'fault'}">${item.pass ? 'PASS' : `FAIL · ${escapeHTML(item.actual)}`}</span></td></tr>`).join('');
  return { total: cases.length, passed, failed: cases.length - passed };
}

// UI events and navigation.
$('menuBtn').addEventListener('click', () => $('sidebar').classList.toggle('open'));
document.querySelectorAll('.nav button').forEach(button => button.addEventListener('click', () => navigate(button.dataset.page)));
$('startBtn').onclick = () => navigate('simulator');
$('algorithm').onchange = event => { algorithm = event.target.value; build(); };
$('minus').onclick = () => { frames = Math.max(1, frames - 1); $('frameCount').value = frames; build(); };
$('plus').onclick = () => { frames = Math.min(10, frames + 1); $('frameCount').value = frames; build(); };
$('exampleBtn').onclick = () => { $('reference').value = EXAMPLE.join(', '); if (parseInput()) build(); };
$('reference').addEventListener('change', () => { if (parseInput()) build(); }); $('reference').addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); if (parseInput()) build(); } });
$('playBtn').onclick = play; $('nextBtn').onclick = () => advance(1); $('backBtn').onclick = () => advance(-1);
$('resetBtn').onclick = () => { stop(); cursor = 0; lastEffect = -1; render(); };
$('speed').onchange = () => { if (timer) { stop(); play(); } };
$('refreshResults').onclick = renderResults; $('runRace').onclick = () => { raceCursor = 0; renderRace(); }; $('racePlay').onclick = playRace; $('raceBack').onclick = () => stepRace(-1); $('raceNext').onclick = () => stepRace(1); $('raceReset').onclick = () => { stopRace(); raceCursor = 0; renderRace(); }; $('newQuestion').onclick = makePracticeQuestion;
$('checkAnswer').onclick = () => checkPractice(false); $('showAnswer').onclick = () => checkPractice(true); $('exportReport').onclick = exportReport; $('runSelfTests').onclick = runProjectChecks;
$('frameCount').value = frames; build(); makePracticeQuestion();
