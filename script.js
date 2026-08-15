// script.js — Main app logic
// Features added:
// - Default TODAY page
// - Theme persistence (system/light/dark)
// - Date navigation (Prev / Today / Next)
// - 90-day calendar with dynamic status
// - Per-day real checkboxes with unique IDs (from GENERATED_PLAN)
// - Live progress: daily, maths, science, overall
// - Chapters page and chapter progress
// - Notes, Mistake Notebook, Backlog, Mock tracker (basic UI + storage)
// - Reset Today
// - Timer restore (timestamp-based) — timers don't auto-check tasks
// - Export / Import and backup before migration

(function(){
  const LS_KEY = 'class10-planner-data-v1';
  const TIMERS_KEY = LS_KEY + '_timers';
  const BACKUP_KEY = LS_KEY + '_backup_' + new Date().toISOString().slice(0,10);

  // Generated plan must be present (data/study-plan.js).
  const GENERATED = window.GENERATED_PLAN || [];
  const META = window.GENERATED_METADATA || {};
  if(!GENERATED || GENERATED.length !== 90) console.warn('Generated plan not found or not 90 days');

  // Load existing state or initialize
  function loadState(){
    try{
      const raw = localStorage.getItem(LS_KEY);
      if(!raw){
        const initial = {
          plan: GENERATED,
          settings: { theme: 'system', accent: 'lavender', showMotivation: true, showTimers: true },
          notes: [],
          mistakes: [],
          backlog: [],
          mocks: [],
          streak: { longest:0 },
          meta: { createdAt: new Date().toISOString() }
        };
        localStorage.setItem(LS_KEY, JSON.stringify(initial));
        return initial;
      }
      const state = JSON.parse(raw);
      // migration: if state.plan exists but tasks lack unique ids, try to map by day & name
      if(state.plan && state.plan.length === GENERATED.length){
        // backup current data before migration
        if(!localStorage.getItem(BACKUP_KEY)) localStorage.setItem(BACKUP_KEY, JSON.stringify(state));
        // migrate checked flags to new plan if necessary
        let migrated = false;
        for(let i=0;i<GENERATED.length;i++){
          const genDay = GENERATED[i];
          const oldDay = state.plan[i];
          if(oldDay && oldDay.tasks && genDay.tasks){
            // build map by name for oldDay
            const map = {};
            oldDay.tasks.forEach(t=>{ if(t && t.name) map[t.name] = t.checked; });
            genDay.tasks.forEach(t=>{
              if(map.hasOwnProperty(t.name)){
                t.checked = !!map[t.name]; migrated = true;
              } else if(t.checked === undefined){ t.checked = false; }
            });
          }
        }
        if(migrated){
          // replace plan in state but preserve custom fields (notes, smartGoal, completed) from oldDay where possible
          GENERATED.forEach((g,idx)=>{
            const od = state.plan[idx] || {};
            g.smartGoal = od.smartGoal || g.smartGoal || '';
            g.notes = od.notes || g.notes || '';
            g.doubts = od.doubts || g.doubts || '';
            g.mistakes = od.mistakes || g.mistakes || [];
            g.completed = od.completed || false;
          });
          state.plan = GENERATED;
          saveState(state);
          return state;
        }
      }
      // if plan missing or differs, ensure it exists but do not overwrite user's plan
      if(!state.plan || state.plan.length !== 90){
        state.plan = GENERATED;
        saveState(state);
      }
      // ensure settings
      state.settings = state.settings || { theme:'system', accent:'lavender' };
      state.streak = state.streak || { longest:0 };
      state.notes = state.notes || [];
      state.mistakes = state.mistakes || [];
      state.backlog = state.backlog || [];
      state.mocks = state.mocks || [];
      return state;
    }catch(e){
      console.error('loadState error', e);
      const fallback = { plan: GENERATED, settings:{theme:'system'}, notes:[], mistakes:[], backlog:[], mocks:[], streak:{longest:0} };
      localStorage.setItem(LS_KEY, JSON.stringify(fallback));
      return fallback;
    }
  }

  function saveState(s){ localStorage.setItem(LS_KEY, JSON.stringify(s)); }

  let state = loadState();

  // Theme handling
  function applyTheme(pref){
    const sysDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    let effective = pref === 'system' ? (sysDark ? 'dark' : 'light') : pref;
    if(effective === 'dark') document.body.classList.add('theme-dark'); else document.body.classList.remove('theme-dark');
    state.settings.theme = pref; saveState(state);
    const sel = document.getElementById('themeSelector'); if(sel) sel.value = pref;
  }
  // Initialize theme on load
  document.addEventListener('DOMContentLoaded', ()=> applyTheme(state.settings.theme || 'system'));

  // DOM refs
  const page = document.getElementById('pageContent');
  const todayDateEl = document.getElementById('todayDate');
  function isoToday(){ return new Date().toISOString().slice(0,10); }

  // Navigation elements
  document.getElementById('todayBtn').addEventListener('click', openToday);
  document.getElementById('prevDayBtn').addEventListener('click', ()=> navigateRelative(-1));
  document.getElementById('nextDayBtn').addEventListener('click', ()=> navigateRelative(1));
  const themeSelector = document.getElementById('themeSelector');
  if(themeSelector) themeSelector.addEventListener('change', (e)=> applyTheme(e.target.value));

  // Utility helpers
  function findDayByIso(iso){ return state.plan.find(d => d.date === iso); }
  function findDayByNumber(n){ return state.plan.find(d => d.day === n); }
  function getDayIndexByIso(iso){ return state.plan.findIndex(d=>d.date===iso); }
  function clampDay(n){ return Math.max(1, Math.min(state.plan.length, n)); }
  function formatDate(iso){ if(!iso) return ''; const d = new Date(iso); const day = d.getDate(); const month = d.toLocaleString('default',{month:'short'}).toUpperCase(); const year = d.getFullYear(); return `${day} ${month} ${year}`; }

  // Progress computations
  function computeDayProgress(day){ if(!day || !day.tasks) return {percent:0, checked:0, total:0}; const total = day.tasks.length; const checked = day.tasks.filter(t=>t.checked).length; const percent = total ? Math.round(checked/total*100) : 0; return {percent, checked, total}; }

  function computeOverall(){ let total=0, done=0, mathTotal=0, mathDone=0, sciTotal=0, sciDone=0, daysComplete=0; state.plan.forEach(d=>{ if(d.tasks){ d.tasks.forEach(t=>{ total++; if(t.checked) done++; if(t.subject && t.subject.toLowerCase().includes('math')){ mathTotal++; if(t.checked) mathDone++; } if(t.subject && t.subject.toLowerCase().includes('science')){ sciTotal++; if(t.checked) sciDone++; } }); } if(d.completed) daysComplete++; }); const overall = total? Math.round(done/total*100):0; const mPct = mathTotal? Math.round(mathDone/mathTotal*100):0; const sPct = sciTotal? Math.round(sciDone/sciTotal*100):0; return { total, done, overall, maths:{done:mathDone,total:mathTotal,percent:mPct}, science:{done:sciDone,total:sciTotal,percent:sPct}, daysComplete }; }

  // Chapter progress: scan days 1..60 for chapter assignments
  function computeChapterProgress(){ const chapters = {}; state.plan.forEach(d=>{ if(d.day <= 60 && !d.revision){ if(d.mathChapter){ chapters[d.mathChapter] = chapters[d.mathChapter] || {subject:'Maths', total:0, done:0}; d.tasks.filter(t=>t.subject==='Maths').forEach(t=>{ chapters[d.mathChapter].total++; if(t.checked) chapters[d.mathChapter].done++; }); } if(d.scienceChapter){ chapters[d.scienceChapter] = chapters[d.scienceChapter] || {subject:'Science', total:0, done:0}; d.tasks.filter(t=>t.subject==='Science').forEach(t=>{ chapters[d.scienceChapter].total++; if(t.checked) chapters[d.scienceChapter].done++; }); } } }); Object.keys(chapters).forEach(k=>{ const c=chapters[k]; c.percent = c.total? Math.round(c.done/c.total*100):0; }); return chapters; }

  // Study streak computation
  function computeStreak(){ // current streak: count consecutive completed days ending at most-recent completed day <= today's index
    let todayIso = isoToday(); let idx = getDayIndexByIso(todayIso); if(idx === -1){ // if today outside range, use nearest index (end or start)
      const first = state.plan[0].date; const last = state.plan[state.plan.length-1].date; const today = new Date(); if(today < new Date(first)) idx = 0; else idx = state.plan.length-1;
    }
    // count backward from idx while days are completed
    let current = 0; for(let i=idx;i>=0;i--){ if(state.plan[i].completed) current++; else break; }
    // longest streak cached and recompute to be safe
    let longest = 0; let cur = 0; state.plan.forEach(d=>{ if(d.completed){ cur++; longest = Math.max(longest, cur); } else cur = 0; }); state.streak.longest = Math.max(state.streak.longest || 0, longest); saveState(state); return { current, longest: state.streak.longest }; }

  // UI rendering: main router
  function renderPage(key){ switch(key){ case 'today': return renderTodayPage(); case 'plan': return renderPlannerGrid(); case 'chapters': return renderChaptersPage(); case 'progress': return renderProgressPage(); case 'techniques': return renderTechniquesPage(); case 'notes': return renderNotesPage(); case 'settings': return renderSettingsPage(); default: return renderTodayPage(); } }

  // Open Today (nearest)
  function openToday(){ const iso = isoToday(); const idx = getDayIndexByIso(iso); if(idx !== -1) openDayByIndex(idx); else { // choose nearest
      const first = state.plan[0].date; const last = state.plan[state.plan.length-1].date; const today = new Date(); if(today < new Date(first)) openDayByIndex(0); else openDayByIndex(state.plan.length-1); } }

  // navigation by relative offset
  function navigateRelative(offset){ const currentIso = page.getAttribute('data-current-iso') || isoToday(); let idx = getDayIndexByIso(currentIso); if(idx === -1){ idx = 0; } const next = clampDay(idx+1+offset) - 1; openDayByIndex(next); }

  // open day by index (0-based)
  function openDayByIndex(idx){ const day = state.plan[idx]; if(!day) return; renderDay(day); }

  // Render helper: day status icon
  function dayStatusIcon(day){ const prog = computeDayProgress(day); if(day.revision) return '🔄'; if(prog.total === 0) return '○'; if(prog.checked === prog.total) return '✓'; if(prog.checked > 0) return '◐'; return '○'; }

  // Planner grid (90-day view)
  function renderPlannerGrid(){ page.innerHTML = `<div class="card"><h3 class="mini">90‑Day Planner</h3><div id="grid" class="day-grid"></div></div>`; const grid = page.querySelector('#grid'); state.plan.forEach(d=>{ const el = document.createElement('button'); el.className = 'day-pill' + (d.revision? ' revision':'') + (d.completed? ' done':''); el.innerHTML = `<div class="day-num">${d.day}</div><div class="day-meta">${d.date}</div><div class="mini">${d.phase}</div><div class="mini">${d.mathChapter || ''}</div><div class="mini">${d.scienceChapter || ''}</div><div style="margin-top:6px">${dayStatusIcon(d)}</div>`; el.addEventListener('click', ()=> openDayByIndex(d.day-1)); grid.appendChild(el); }); page.setAttribute('data-current-iso', state.plan[0].date); }

  // Today page / Day view rendering — follows PDF structure
  function renderDay(day){ document.title = `Day ${day.day} — ${day.date}`; page.setAttribute('data-current-iso', day.date); const prog = computeDayProgress(day); const mathTasks = day.tasks.filter(t=>t.subject==='Maths'); const sciTasks = day.tasks.filter(t=>t.subject==='Science'); const sr = day.spacedRepetition || []; page.innerHTML = '';

    const container = document.createElement('div'); container.className = 'card';
    container.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div>
          <div class="mini">DAY ${day.day}</div>
          <h3>${formatDate(day.date)}</h3>
          <div class="mini">PHASE: ${day.phase}</div>
        </div>
        <div style="text-align:right">
          <div class="mini">TODAY'S PROGRESS</div>
          <div style="font-weight:700">${prog.percent}%</div>
          <div class="mini">${prog.checked} / ${prog.total} TASKS</div>
        </div>
      </div>

      <hr style="margin:12px 0;border:none;border-top:1px solid var(--card-border)">

      <div style="display:flex;flex-direction:column;gap:12px">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div style="font-weight:700">TODAY'S SMART GOAL</div>
            <div><button id="resetTodayBtn" class="button ghost">RESET TODAY</button></div>
          </div>
          <input id="smartGoal" style="width:100%;padding:10px;border-radius:8px;border:1px solid var(--card-border);margin-top:8px" value="${escapeHtml(day.smartGoal||'')}" />
        </div>

        <div class="card task-card">
          <div style="font-weight:700">MATHEMATICS — 90 MINUTES</div>
          <div class="mini">Chapter: ${escapeHtml(day.mathChapter||'')}</div>
          <div id="mathList"></div>
        </div>

        <div class="card task-card">
          <div style="font-weight:700">SCIENCE — 90 MINUTES</div>
          <div class="mini">Chapter: ${escapeHtml(day.scienceChapter||'')}</div>
          <div id="sciList"></div>
        </div>

        <div class="card">
          <div style="font-weight:700">SPACED REPETITION</div>
          <div id="spacedList"></div>
        </div>

        <div class="card">
          <div style="font-weight:700">NOTES / DOUBTS</div>
          <textarea id="notesArea" class="textarea">${escapeHtml(day.notes||'')}</textarea>
        </div>

        <div class="card">
          <div style="font-weight:700">TODAY'S MISTAKES</div>
          <div id="mistakeList"></div>
          <button id="addMistake" class="button ghost" style="margin-top:8px">Add mistake</button>
        </div>

        <div class="card">
          <div style="font-weight:700">END‑OF‑DAY CHECK</div>
          <label><input type="checkbox" id="chkMathComplete"> Maths completed</label>
          <label><input type="checkbox" id="chkSciComplete"> Science completed</label>
          <label><input type="checkbox" id="chkRecall"> Active Recall done</label>
          <label><input type="checkbox" id="chkMistakes"> Mistakes recorded</label>
          <label><input type="checkbox" id="chkTomorrowGoal"> Tomorrow's SMART goal written</label>
          <div style="margin-top:8px"><button id="markDayComplete" class="button">Mark Day Complete</button></div>
        </div>
      </div>
    `;

    page.appendChild(container);

    // Smart goal save
    const sg = document.getElementById('smartGoal'); sg.addEventListener('input', (e)=>{ day.smartGoal = e.target.value; saveState(state); });

    // Reset Today
    document.getElementById('resetTodayBtn').addEventListener('click', ()=>{ if(confirm('Reset today\'s completed tasks?')){ day.tasks.forEach(t=> t.checked = false); day.completed = false; saveState(state); renderDay(day); } });

    // render math tasks
    const mathListEl = document.getElementById('mathList'); mathListEl.innerHTML = '';
    mathTasks.forEach(t=> mathListEl.appendChild(renderTaskRow(day, t)));
    const sciListEl = document.getElementById('sciList'); sciListEl.innerHTML = '';
    sciTasks.forEach(t=> sciListEl.appendChild(renderTaskRow(day, t)));

    // spaced repetition
    const spEl = document.getElementById('spacedList'); spEl.innerHTML = '';
    (sr||[]).forEach(s=>{ const div = document.createElement('div'); div.innerHTML = `<label><input type="checkbox" data-sr-id="${s.id}" ${s.done? 'checked':''}/> D+${s.offset} — ${s.date}</label>`; div.querySelector('input').addEventListener('change', (e)=>{ s.done = e.target.checked; saveState(state); }); spEl.appendChild(div); });

    // notes
    const notesArea = document.getElementById('notesArea'); notesArea.addEventListener('input', (e)=>{ day.notes = e.target.value; saveState(state); });

    // mistakes
    const mistakeList = document.getElementById('mistakeList'); function refreshMistakes(){ mistakeList.innerHTML = ''; (day.mistakes||[]).forEach((m,idx)=>{ const row = document.createElement('div'); row.style.marginBottom='8px'; row.innerHTML = `<input placeholder="Title" data-mi="${idx}" value="${escapeHtml(m.title||'')}" style="width:100%;margin-bottom:6px"/><textarea data-mi-text="${idx}" class="textarea">${escapeHtml(m.note||'')}</textarea><div style="display:flex;gap:8px;margin-top:6px"><button data-mi-del="${idx}" class="button ghost">Delete</button></div>`; mistakeList.appendChild(row); }); // attach listeners
        mistakeList.querySelectorAll('[data-mi]').forEach(inp=> inp.addEventListener('input', (e)=>{ const idx = Number(e.target.getAttribute('data-mi')); day.mistakes[idx].title = e.target.value; saveState(state); }));
        mistakeList.querySelectorAll('[data-mi-text]').forEach(inp=> inp.addEventListener('input', (e)=>{ const idx = Number(e.target.getAttribute('data-mi-text')); day.mistakes[idx].note = e.target.value; saveState(state); }));
        mistakeList.querySelectorAll('[data-mi-del]').forEach(btn=> btn.addEventListener('click', (e)=>{ const idx = Number(e.target.getAttribute('data-mi-del')); if(confirm('Delete this mistake?')){ day.mistakes.splice(idx,1); saveState(state); refreshMistakes(); } }));
    }
    refreshMistakes();
    document.getElementById('addMistake').addEventListener('click', ()=>{ day.mistakes = day.mistakes || []; day.mistakes.push({ title:'', note:'', date: day.date }); saveState(state); refreshMistakes(); });

    // end-of-day checks and mark complete
    document.getElementById('markDayComplete').addEventListener('click', ()=>{ // ensure tasks truly completed
      const dp = computeDayProgress(day);
      if(dp.total===0) return; if(dp.checked === dp.total){ day.completed = true; saveState(state); alert('✓ DAY COMPLETE'); renderPlannerGrid(); } else { if(confirm('Not all tasks are checked. Mark day complete anyway?')){ day.completed = true; saveState(state); renderPlannerGrid(); } }
    });

    // update header date display
    todayDateEl.textContent = formatDate(day.date);
  }

  function renderTaskRow(day, task){ const row = document.createElement('div'); row.className = 'task-row'; const checkbox = document.createElement('input'); checkbox.type = 'checkbox'; checkbox.className = 'task-checkbox'; checkbox.id = task.id; checkbox.checked = !!task.checked; checkbox.addEventListener('change', (e)=>{ task.checked = e.target.checked; // update day.completed automatically if all checked
    const dp = computeDayProgress(day); if(dp.checked === dp.total) day.completed = true; else day.completed = false; saveState(state); // rerender top progress - re-render the day to update percentages
    renderDay(day); }); const label = document.createElement('div'); label.className = 'task-name'; label.textContent = task.name; const meta = document.createElement('div'); meta.className = 'task-meta'; meta.textContent = task.duration? `${task.duration} min` : ''; row.appendChild(checkbox); row.appendChild(label); row.appendChild(meta); // timer control
    const timerWrap = document.createElement('div'); timerWrap.className = 'timer-controls'; const tbtn = document.createElement('button'); tbtn.className = 'button ghost'; tbtn.textContent = 'Start Timer'; tbtn.addEventListener('click', ()=> startTimerForTask(day.day, task.id, task.duration || 10)); timerWrap.appendChild(tbtn); row.appendChild(timerWrap); return row; }

  // Chapters page
  function renderChaptersPage(){ const chapters = computeChapterProgress(); let mathHtml = '<div class="card"><h4>Mathematics</h4>'; Object.keys(chapters).filter(k=> chapters[k].subject==='Maths').forEach(ch=>{ const c = chapters[ch]; mathHtml += `<div style="padding:8px 0"><div style="font-weight:700">${ch}</div><div class="mini">${c.done} / ${c.total} — ${c.percent}%</div></div>`; }); mathHtml += '</div>';
    let sciHtml = '<div class="card"><h4>Science</h4>'; Object.keys(chapters).filter(k=> chapters[k].subject==='Science').forEach(ch=>{ const c = chapters[ch]; sciHtml += `<div style="padding:8px 0"><div style="font-weight:700">${ch}</div><div class="mini">${c.done} / ${c.total} — ${c.percent}%</div></div>`; }); sciHtml += '</div>';
    page.innerHTML = `<div style="display:flex;gap:12px;flex-wrap:wrap">${mathHtml}${sciHtml}</div>`; }

  // Progress page
  function renderProgressPage(){ const o = computeOverall(); const html = `<div class="card"><h3>90‑DAY PROGRESS</h3><div style="display:flex;gap:12px;margin-top:12px"><div style="flex:1"><div style="font-weight:700">${o.overall}%</div><div class="mini">Overall</div></div><div style="flex:1"><div style="font-weight:700">${state.plan.filter(d=>d.completed).length} / 90</div><div class="mini">Days Completed</div></div></div><div style="margin-top:12px" class="card"><div style="font-weight:700">Maths ${o.maths.percent}%</div><div style="font-weight:700">Science ${o.science.percent}%</div></div></div>`;
    page.innerHTML = html; }

  function renderTechniquesPage(){ page.innerHTML = `<div class="card"><h3>Study Techniques</h3><div style="display:grid;gap:8px;margin-top:10px"><div><strong>Active Recall</strong><div class="mini">Close the book and retrieve what you remember without looking.</div></div><div><strong>Spaced Repetition</strong><div class="mini">D+1, D+3, D+7, D+15</div></div><div><strong>Mind Mapping</strong><div class="mini">Connect concepts visually using keywords and relationships.</div></div><div><strong>SMART GOALS</strong><div class="mini">Specific, Measurable, Achievable, Relevant, Time-bound. Example: \"Complete 20 NCERT questions in 35 minutes.\"</div></div><div><strong>Parkinson\'s Law</strong><div class="mini">Use fixed time limits. Never exceed 3 hours self-study.</div></div><div><strong>Mistake Notebook</strong><div class="mini">Record question, mistake, correct method, reason.</div></div></div></div>`; }

  function renderNotesPage(){ // simple notes listing
    let html = '<div class="card"><h3>Notes / Doubts / Mistake Notebook</h3><div id="notesList"></div><button id="addNote" class="button ghost" style="margin-top:12px">Add Note</button></div>';
    page.innerHTML = html; const list = document.getElementById('notesList'); function refresh(){ list.innerHTML = ''; state.notes.forEach((n,idx)=>{ const el = document.createElement('div'); el.className='card'; el.style.marginBottom='8px'; el.innerHTML = `<div style="display:flex;justify-content:space-between"><div><strong>${escapeHtml(n.title||'Untitled')}</strong><div class="mini">${n.date||''} • ${n.subject||''} • ${n.chapter||''}</div></div><div><button data-del="${idx}" class="button ghost">Delete</button></div></div><div style="margin-top:8px">${escapeHtml(n.content||'')}</div>`; list.appendChild(el); }); list.querySelectorAll('[data-del]').forEach(btn=> btn.addEventListener('click', (e)=>{ const i=Number(e.target.getAttribute('data-del')); if(confirm('Delete this note?')){ state.notes.splice(i,1); saveState(state); refresh(); } })); }
    document.getElementById('addNote').addEventListener('click', ()=>{ const n = { title:'', content:'', date: new Date().toISOString().slice(0,10), subject:'', chapter:'' }; state.notes.push(n); saveState(state); renderNotesPage(); }); refresh(); }

  function renderSettingsPage(){ page.innerHTML = `<div class="card"><h3>Settings</h3><div style="display:flex;flex-direction:column;gap:8px;margin-top:8px"><label>Theme <select id="setTheme"><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></label><label>Accent <select id="setAccent"><option value="lavender">Purple</option><option value="blue">Blue</option><option value="green">Green</option></select></label><div><button id="exportBtn2" class="button">Export Data</button><button id="importBtn2" class="button ghost">Import Data</button></div><div><button id="resetAll" class="button ghost">Reset All Data</button></div></div></div>`; document.getElementById('setTheme').value = state.settings.theme || 'system'; document.getElementById('setTheme').addEventListener('change',(e)=> applyTheme(e.target.value)); document.getElementById('setAccent').value = state.settings.accent || 'lavender'; document.getElementById('setAccent').addEventListener('change',(e)=>{ state.settings.accent = e.target.value; saveState(state); }); document.getElementById('exportBtn2').addEventListener('click', exportData); document.getElementById('importBtn2').addEventListener('click', ()=> document.getElementById('importFile').click()); document.getElementById('resetAll').addEventListener('click', ()=>{ if(confirm('This will delete ALL planner data. Continue?')){ localStorage.removeItem(LS_KEY); location.reload(); } }); }

  // Open a default page (Today)
  function initRouting(){ // attach sidebar nav
    document.querySelectorAll('[data-nav]').forEach(btn=> btn.addEventListener('click', (e)=>{ const key = e.target.getAttribute('data-nav'); renderPage(key); document.querySelectorAll('.sidebar button').forEach(b=> b.classList.toggle('active', b.getAttribute('data-nav')===key)); }));
    // show today by default
    openToday(); }

  // Export / Import
  function exportData(){ const blob = new Blob([JSON.stringify(state, null, 2)], {type:'application/json'}); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'planner-export.json'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url); }
  function importFile(ev){ const f = ev.target.files && ev.target.files[0]; if(!f) return; const r = new FileReader(); r.onload = ()=>{ try{ const json = JSON.parse(r.result); if(!json.plan || !Array.isArray(json.plan) || json.plan.length !== 90){ alert('Invalid import file'); return; } if(!confirm('Importing will replace current planner data. Continue?')) return; // backup current
        localStorage.setItem(BACKUP_KEY, JSON.stringify(state)); state = json; saveState(state); location.reload(); }catch(e){ alert('Import failed: '+e.message); } }; r.readAsText(f); }
  // wire import input
  const importInput = document.getElementById('importFile'); if(importInput) importInput.addEventListener('change', importFile);

  // Timer system (simplified restore)
  let timers = {};
  function startTimerForTask(day, taskId, minutes){ if(!minutes || minutes<=0) minutes = 10; const key = `${day}_${taskId}`; const end = Date.now() + minutes*60*1000; timers[key] = { end }; localStorage.setItem(TIMERS_KEY, JSON.stringify(timers)); showTimerOverlay(key); }
  function restoreTimers(){ try{ const raw = localStorage.getItem(TIMERS_KEY); if(!raw) return; timers = JSON.parse(raw); Object.keys(timers).forEach(k=> showTimerOverlay(k)); }catch(e){} }
  function showTimerOverlay(key){ // lightweight overlay
    let overlay = document.getElementById('timer_'+key); if(!overlay){ overlay = document.createElement('div'); overlay.id = 'timer_'+key; overlay.style.position='fixed'; overlay.style.right='18px'; overlay.style.bottom='18px'; overlay.style.background='var(--card)'; overlay.style.border='1px solid var(--card-border)'; overlay.style.padding='8px'; overlay.style.borderRadius='8px'; overlay.style.zIndex='9999'; document.body.appendChild(overlay); }
    function tick(){ const item = timers[key]; if(!item){ overlay.remove(); return; } const left = Math.max(0, Math.round((item.end - Date.now())/1000)); const mm = String(Math.floor(left/60)).padStart(2,'0'); const ss = String(left%60).padStart(2,'0'); overlay.innerHTML = `<div>${mm}:${ss}</div><div style="margin-top:6px"><button id="dismiss_${key}" class="button ghost">Dismiss</button></div>`; const btn = document.getElementById('dismiss_'+key); if(btn) btn.addEventListener('click', ()=>{ delete timers[key]; localStorage.setItem(TIMERS_KEY, JSON.stringify(timers)); overlay.remove(); }); if(left>0) requestAnimationFrame(tick); else { overlay.innerHTML = `<div style="font-weight:700">TIME COMPLETE</div><div style="margin-top:6px"><button id="dismiss_${key}" class="button">Dismiss</button></div>`; if(document.getElementById('dismiss_'+key)) document.getElementById('dismiss_'+key).addEventListener('click', ()=>{ delete timers[key]; localStorage.setItem(TIMERS_KEY, JSON.stringify(timers)); overlay.remove(); }); } }
    requestAnimationFrame(tick);
  }

  // Helpers
  function escapeHtml(s){ return (s||'').toString().replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

  // Initial boot
  document.addEventListener('DOMContentLoaded', ()=>{ initRouting(); restoreTimers(); // set today header initially
    todayDateEl.textContent = formatDate(isoToday()); // wire export/import buttons
    const exp = document.getElementById('exportBtn'); if(exp) exp.addEventListener('click', exportData);
    const imp = document.getElementById('importBtn'); if(imp) imp.addEventListener('click', ()=> importInput && importInput.click());
  });

  // Expose small API for debugging
  window.planner = { state, saveState, computeOverall, computeChapterProgress, computeStreak };

})();
