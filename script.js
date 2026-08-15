// script.js - main interactivity, renders pages and persists to localStorage
(function(){
  const LS_KEY = "class10-planner-data-v1";
  const plan = window.GENERATED_PLAN || [];
  const meta = window.GENERATED_METADATA || {};
  // Initialize storage if empty
  function loadState(){
    try{
      const raw = localStorage.getItem(LS_KEY);
      if(!raw){
        const state = { generatedAt: new Date().toISOString(), plan };
        localStorage.setItem(LS_KEY, JSON.stringify(state));
        return state;
      }
      return JSON.parse(raw);
    }catch(e){
      console.error("loadState",e);
      return { generatedAt: new Date().toISOString(), plan };
    }
  }
  let state = loadState();

  // Helpers: save state
  function saveState(){
    localStorage.setItem(LS_KEY, JSON.stringify(state));
  }

  // DOM refs
  const page = document.getElementById("pageContent");
  const todayDateEl = document.getElementById("todayDate");
  const navButtons = document.querySelectorAll('[data-nav]');
  navButtons.forEach(b => b.addEventListener('click', navClick));
  document.getElementById('exportBtn').addEventListener('click', exportData);
  document.getElementById('importBtn').addEventListener('click', ()=>document.getElementById('importFile').click());
  document.getElementById('importFile').addEventListener('change', importFile);
  document.getElementById('printBtn').addEventListener('click', ()=>window.print());

  // mobile nav
  document.querySelectorAll('.mobile-nav [data-nav]').forEach(b=>b.addEventListener('click',navClick));

  function navClick(e){
    const key = e.currentTarget.getAttribute('data-nav');
    document.querySelectorAll('.sidebar button').forEach(bt => bt.classList.toggle('active', bt.getAttribute('data-nav')===key));
    renderPage(key);
  }

  function isoToday(){
    const d = new Date();
    return d.toISOString().slice(0,10);
  }

  function findTodayIndex(){
    const iso = isoToday();
    return state.plan.findIndex(p => p.date === iso) || 0;
  }

  // Progress computation
  function computeProgress(){
    const totalTasks = state.plan.reduce((acc,d)=>acc + (d.tasks?d.tasks.length:0),0);
    const doneTasks = state.plan.reduce((acc,d)=>acc + (d.tasks?d.tasks.filter(t=>t.checked).length:0),0);
    const completedDays = state.plan.filter(d=>d.completed).length;
    const percent = totalTasks ? Math.round(doneTasks/totalTasks*100) : 0;
    return { totalTasks, doneTasks, completedDays, percent };
  }

  // Rendering pages
  function renderPage(key){
    if(key === 'home') return renderHome();
    if(key === 'plan') return renderPlan();
    if(key === 'today') return renderToday();
    if(key === 'revision') return renderRevisionDays();
    if(key === 'chapters') return renderChapters();
    if(key === 'progress') return renderProgress();
    if(key === 'techniques') return renderTechniques();
    if(key === 'notes') return renderNotes();
    if(key === 'settings') return renderSettings();
    // default
    renderHome();
  }

  function renderHome(){
    const p = computeProgress();
    page.innerHTML = `
      <div class="dashboard-grid">
        <div>
          <div class="card">
            <div class="today-hero">
              <div class="mini">DAY ${getDayNumberForDate(isoToday()) || 1}</div>
              <h3 id="homeDate">${formatDate(isoToday())}</h3>
              <div class="mini">${meta.start} → ${meta.end}</div>
            </div>
            <div class="progress-big">
              <div class="progress-ring" style="--p:${p.percent}deg">
                <span>${p.percent}%</span>
                <div class="mini">Overall</div>
              </div>
              <div>
                <div style="font-weight:700">${p.doneTasks} / ${p.totalTasks} tasks</div>
                <div class="mini">${p.completedDays} / 90 days complete</div>
                <div style="margin-top:12px" class="mini">Today's motivational tip: <strong>${randomMotivation()}</strong></div>
              </div>
            </div>
          </div>

          <div class="card" style="margin-top:12px">
            <h4 class="mini">90-Day Progress Tracker</h4>
            <div class="day-grid" id="dayGrid"></div>
          </div>
        </div>

        <div>
          <div class="card">
            <h4 class="mini">Today's Snapshot</h4>
            <div style="display:flex;gap:12px;align-items:center;margin-top:8px">
              <div style="flex:1">
                <div style="font-weight:700">Maths — 90 minutes</div>
                <div class="mini">Chapter: <span id="homeMathChapter"></span></div>
                <div style="height:8px"></div>
                <div style="font-weight:700">Science — 90 minutes</div>
                <div class="mini">Chapter: <span id="homeScienceChapter"></span></div>
              </div>
              <div>
                <button class="button" data-nav="today">Open Today</button>
              </div>
            </div>
          </div>

          <div class="card" style="margin-top:12px">
            <h4 class="mini">Quick Actions</h4>
            <div style="display:flex;gap:8px;margin-top:10px">
              <button class="button" id="openToday">Open Today</button>
              <button class="button ghost" id="openPlan">View 90-Day Plan</button>
            </div>
          </div>
        </div>
      </div>
    `;
    // fill day grid
    const grid = page.querySelector('#dayGrid');
    state.plan.forEach(d=>{
      const el = document.createElement('button');
      el.className = 'day-pill' + (d.revision? ' revision':'') + (d.completed? ' done':'');
      el.textContent = `Day ${String(d.day).padStart(2,'0')}`;
      el.title = d.date + (d.revision? ' — REVISION DAY':'');
      el.addEventListener('click', ()=> openDay(d.day));
      grid.appendChild(el);
    });
    page.querySelector('#homeMathChapter').textContent = todayPlan()?.mathChapter || '—';
    page.querySelector('#homeScienceChapter').textContent = todayPlan()?.scienceChapter || '—';
    document.getElementById('openToday').addEventListener('click', ()=>renderPage('today'));
    document.getElementById('openPlan').addEventListener('click', ()=>renderPage('plan'));
  }

  function renderPlan(){
    page.innerHTML = `<div class="card"><h3 class="mini">90-Day Calendar</h3><div id="calendarGrid" class="day-grid"></div></div>`;
    const grid = page.querySelector('#calendarGrid');
    state.plan.forEach(d=>{
      const el = document.createElement('button');
      el.className = 'day-pill' + (d.revision? ' revision':'') + (d.completed? ' done':'');
      el.innerHTML = `<div style="font-weight:700">Day ${String(d.day).padStart(2,'0')}</div><div class="mini">${d.date}</div>`;
      el.addEventListener('click', ()=> openDay(d.day));
      grid.appendChild(el);
    });
  }

  function renderRevisionDays(){
    const revs = state.plan.filter(d => d.revision);
    page.innerHTML = `<div class="card"><h3 class="mini">Revision Days (${revs.length})</h3><div id="revList"></div></div>`;
    const list = page.querySelector('#revList');
    revs.forEach(d=>{
      const el = document.createElement('div');
      el.style.padding='8px 0';
      el.innerHTML = `<div style="display:flex;gap:8px;align-items:center"><div style="font-weight:700">Day ${d.day}</div><div class="mini">${d.date}</div><div style="margin-left:auto"><button class="button ghost" onclick="openDay(${d.day})">Open</button></div></div>`;
      list.appendChild(el);
    });
    window.openDay = openDay;
  }

  function renderChapters(){
    // show chapter trackers for maths and science
    const mathList = {};
    const sciList = {};
    state.plan.forEach(d=>{
      if(d.mathChapter && !d.revision && d.day <= 60) mathList[d.mathChapter] = mathList[d.mathChapter] ? mathList[d.mathChapter]+1:1;
      if(d.scienceChapter && !d.revision && d.day <= 60) sciList[d.scienceChapter] = sciList[d.scienceChapter] ? sciList[d.scienceChapter]+1:1;
    });
    page.innerHTML = `<div style="display:flex;gap:18px;flex-wrap:wrap"><div class="card" style="flex:1"><h4 class="mini">Maths Chapter Tracker</h4><div id="mathTracker"></div></div><div class="card" style="flex:1"><h4 class="mini">Science Chapter Tracker</h4><div id="sciTracker"></div></div></div>`;
    const m = page.querySelector('#mathTracker'), s = page.querySelector('#sciTracker');
    Object.keys(mathList).forEach(ch => {
      const daysFor = mathList[ch];
      const el = document.createElement('div');
      el.style.padding='8px 0';
      el.innerHTML = `<div style="display:flex;gap:8px;align-items:center"><div style="font-weight:700">${ch}</div><div class="mini" style="margin-left:auto">${daysFor} day(s)</div></div>`;
      m.appendChild(el);
    });
    Object.keys(sciList).forEach(ch => {
      const daysFor = sciList[ch];
      const el = document.createElement('div');
      el.style.padding='8px 0';
      el.innerHTML = `<div style="display:flex;gap:8px;align-items:center"><div style="font-weight:700">${ch}</div><div class="mini" style="margin-left:auto">${daysFor} day(s)</div></div>`;
      s.appendChild(el);
    });
  }

  function renderProgress(){
    const p = computeProgress();
    page.innerHTML = `<div class="card"><h3 class="mini">Progress Dashboard</h3>
      <div style="display:flex;gap:12px;margin-top:12px">
        <div style="flex:1">
          <div style="font-weight:700">${p.percent}%</div>
          <div class="mini">Overall Task Completion</div>
        </div>
        <div style="flex:1">
          <div style="font-weight:700">${p.completedDays} / 90</div>
          <div class="mini">Days Complete</div>
        </div>
        <div style="flex:1">
          <div style="font-weight:700">${p.doneTasks}</div>
          <div class="mini">Tasks Completed</div>
        </div>
      </div>
    </div>`;
  }

  function renderTechniques(){
    page.innerHTML = `<div class="card"><h3 class="mini">Study Techniques</h3>
      <div style="display:grid;gap:8px;margin-top:10px">
        <div><strong>Active Recall</strong><div class="mini">Close the book and retrieve what you remember.</div></div>
        <div><strong>Spaced Repetition</strong><div class="mini">Review at D+1, D+3, D+7, D+15.</div></div>
        <div><strong>Mind Mapping</strong><div class="mini">Connect concepts visually using keywords and relationships.</div></div>
        <div><strong>SMART Goals</strong><div class="mini">Be specific and time-bound. Eg: Complete 20 NCERT questions in 35 minutes.</div></div>
        <div><strong>Parkinson's Law</strong><div class="mini">Use fixed time limits. When timer ends, move on.</div></div>
        <div><strong>Mistake Notebook</strong><div class="mini">Record question, mistake, correct method, reason.</div></div>
      </div>
    </div>`;
  }

  function renderNotes(){
    const note = state.notes || "";
    page.innerHTML = `<div class="card"><h3 class="mini">Notes / Doubts</h3>
      <textarea id="globalNotes" class="textarea" placeholder="Notes and doubts are saved locally">${note}</textarea>
    </div>`;
    page.querySelector('#globalNotes').addEventListener('input', (e)=>{
      state.notes = e.target.value;
      saveState();
    });
  }

  function renderSettings(){
    page.innerHTML = `<div class="card"><h3 class="mini">Settings</h3>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
        <button id="resetBtn" class="button ghost">Reset Planner Data</button>
        <button id="clearChecks" class="button ghost">Clear All Task Checks</button>
      </div>
      <div class="mini" style="margin-top:12px;color:var(--muted)">Appearance: Light (default). Accent colour can be configured by editing CSS variables.</div>
    </div>`;
    document.getElementById('resetBtn').addEventListener('click', ()=>{
      if(confirm("Are you sure? This will delete your planner data.")){
        localStorage.removeItem(LS_KEY);
        location.reload();
      }
    });
    document.getElementById('clearChecks').addEventListener('click', ()=>{
      state.plan.forEach(d => d.tasks && d.tasks.forEach(t => t.checked=false));
      saveState();
      alert("All task checks cleared.");
      renderPage('home');
    });
  }

  // Open a specific day view
  function openDay(dayNumber){
    const day = state.plan.find(d=>d.day===dayNumber);
    if(!day) return;
    // render the day UI
    page.innerHTML = '';
    const container = document.createElement('div');
    container.className = 'card';
    container.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div>
          <div class="mini">DAY ${day.day}</div>
          <h3>${formatDate(day.date)}</h3>
          <div class="mini">${day.phase}${day.revision? ' — REVISION DAY':''}</div>
        </div>
        <div style="text-align:right">
          <div class="mini">Today's Smart Goal</div>
          <input id="smartGoal" type="text" placeholder="Write a specific SMART goal" style="padding:8px;border-radius:8px;border:1px solid rgba(0,0,0,0.06);width:320px" value="${escapeHtml(day.smartGoal||'')}" />
        </div>
      </div>

      <hr style="margin:12px 0;border:none;border-top:1px solid rgba(0,0,0,0.04)">

      <div class="today-layout">
        <div>
          <div class="task-card card" style="padding:12px">
            <div style="display:flex;align-items:center;gap:12px">
              <div>
                <div style="font-weight:700">MATHS — 90 MINUTES</div>
                <div class="mini">Chapter: ${escapeHtml(day.mathChapter || '')}</div>
              </div>
            </div>
            <div id="mathTasks" style="margin-top:12px"></div>
          </div>

          <div class="task-card card" style="padding:12px;margin-top:12px">
            <div style="display:flex;align-items:center;gap:12px">
              <div>
                <div style="font-weight:700">SCIENCE — 90 MINUTES</div>
                <div class="mini">Chapter: ${escapeHtml(day.scienceChapter || '')}</div>
              </div>
            </div>
            <div id="scienceTasks" style="margin-top:12px"></div>
          </div>

          <div class="card" style="margin-top:12px">
            <h4 class="mini">End-of-day Check</h4>
            <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">
              <label><input type="checkbox" id="chk-math"> Maths completed</label>
              <label><input type="checkbox" id="chk-science"> Science completed</label>
              <label><input type="checkbox" id="chk-recall"> Active Recall done</label>
              <label><input type="checkbox" id="chk-mistakes"> Mistakes recorded</label>
              <label><input type="checkbox" id="chk-goal"> Tomorrow's SMART goal written</label>
              <div><button id="markComplete" class="button ghost">Mark Day Complete</button></div>
            </div>
          </div>

          <div class="card" style="margin-top:12px">
            <h4 class="mini">Spaced Repetition</h4>
            <div id="spacedList"></div>
          </div>
        </div>

        <aside>
          <div class="card">
            <h4 class="mini">Notes / Doubts</h4>
            <textarea id="notesArea" class="textarea" placeholder="Notes & Doubts">${escapeHtml(day.notes || '')}</textarea>
            <div style="margin-top:8px">
              <button id="saveNotes" class="button ghost">Save</button>
            </div>
          </div>

          <div class="card" style="margin-top:12px">
            <h4 class="mini">Today's Mistakes</h4>
            <textarea id="mistakeArea" class="textarea" placeholder="Record today's mistakes">${escapeHtml(day.mistakes || '')}</textarea>
          </div>
        </aside>
      </div>
    `;
    page.appendChild(container);

    // attach smart goal listener
    page.querySelector('#smartGoal').addEventListener('input',(e)=> {
      day.smartGoal = e.target.value;
      saveState();
    });

    // render tasks lists (by subject)
    const mContainer = page.querySelector('#mathTasks');
    const sContainer = page.querySelector('#scienceTasks');
    day.tasks.forEach((t, idx) => {
      const row = document.createElement('div');
      row.className = 'task-row';
      row.innerHTML = `
        <div class="checkbox ${t.checked? 'checked':''}" role="checkbox" aria-checked="${t.checked}" data-task="${t.id}" tabindex="0">${t.checked? '✓':''}</div>
        <div class="task-name">${escapeHtml(t.name)}</div>
        <div class="task-meta">${t.duration? t.duration + ' min':''}</div>
        <div class="timer-controls"></div>
      `;
      // timer button
      const timerControls = row.querySelector('.timer-controls');
      const btn = document.createElement('button');
      btn.className = 'button ghost';
      btn.textContent = 'Start Timer';
      btn.addEventListener('click', ()=> startTimerForTask(day.day, t.id, t.duration || 10));
      timerControls.appendChild(btn);

      // checkbox click
      const cb = row.querySelector('.checkbox');
      cb.addEventListener('click', ()=>{
        toggleTaskCheck(day.day, t.id);
        cb.classList.toggle('checked');
        cb.textContent = cb.classList.contains('checked') ? '✓':'';
      });
      cb.addEventListener('keypress', (ev)=>{ if(ev.key==='Enter') cb.click(); });

      // place
      if(t.subject && t.subject.toLowerCase().includes('math')) mContainer.appendChild(row);
      else if(t.subject && t.subject.toLowerCase().includes('science')) sContainer.appendChild(row);
      else {
        // mixed / spaced -> show under both
        sContainer.appendChild(row.cloneNode(true));
      }
    });

    // notes save
    page.querySelector('#saveNotes').addEventListener('click', ()=>{
      const val = page.querySelector('#notesArea').value;
      day.notes = val;
      saveState();
      alert("Notes saved.");
    });
    page.querySelector('#mistakeArea').addEventListener('input', (e)=>{
      day.mistakes = e.target.value;
      saveState();
    });

    // end-of-day checkbox handlers
    page.querySelector('#markComplete').addEventListener('click', ()=>{
      const checks = ['chk-math','chk-science','chk-recall','chk-mistakes','chk-goal'];
      const ok = checks.every(id=>page.querySelector('#'+id).checked);
      if(ok){
        day.completed = true;
        saveState();
        alert('DAY COMPLETE ✦');
        renderPage('home');
      } else {
        if(confirm("Not all end-of-day items are checked. Mark day complete anyway?")){
          day.completed = true;
          saveState();
          renderPage('home');
        }
      }
    });

    // load existing notes/mistakes and spaced list
    page.querySelector('#notesArea').value = day.notes || '';
    page.querySelector('#mistakeArea').value = day.mistakes || '';

    const spList = page.querySelector('#spacedList');
    if(day.spacedRepetition && day.spacedRepetition.length){
      day.spacedRepetition.forEach(sr=>{
        const el = document.createElement('div');
        el.style.marginBottom='6px';
        const done = sr.done ? '✓ ':'';
        el.innerHTML = `<label><input type="checkbox" ${sr.done? 'checked':''}/> ${done}D+${sr.offset} — ${sr.date}</label>`;
        spList.appendChild(el);
        el.querySelector('input').addEventListener('change', (e)=>{
          sr.done = e.target.checked;
          saveState();
        });
      });
    } else {
      spList.innerHTML = `<div class="mini">No spaced repetitions scheduled.</div>`;
    }

    // set notes and timers global reference
    window.scrollTo(0,0);
  }

  // Utility functions
  function formatDate(iso){
    if(!iso) return '';
    const d = new Date(iso);
    const day = d.getDate();
    const month = d.toLocaleString('default',{month:'short'}).toUpperCase();
    const year = d.getFullYear();
    return `${day} ${month} ${year}`;
  }
  function getDayNumberForDate(iso){
    const p = state.plan.find(x => x.date === iso);
    return p ? p.day : null;
  }
  function escapeHtml(s){ return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function todayPlan(){ return state.plan.find(d => d.date === isoToday()) || state.plan[0]; }
  function randomMotivation(){
    const list = [
      "Consistency beats intensity.","One focused day at a time.","Don't study longer. Study smarter.",
      "Your future self will thank you.","Small progress every day becomes a big result.","You only need to win today."
    ];
    return list[Math.floor(Math.random()*list.length)];
  }

  // Task toggle
  function toggleTaskCheck(dayNum, taskId){
    const d = state.plan.find(p=>p.day===dayNum);
    if(!d) return;
    const t = d.tasks.find(tt=>tt.id===taskId);
    if(!t) return;
    t.checked = !t.checked;
    // if all critical tasks checked, optionally mark day.completed when end-of-day items done
    saveState();
  }

  // Export / Import
  function exportData(){
    const dataStr = JSON.stringify(state, null, 2);
    const blob = new Blob([dataStr], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'class10-90day-planner-export.json';
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  }
  function importFile(ev){
    const f = ev.target.files && ev.target.files[0];
    if(!f) return;
    const reader = new FileReader();
    reader.onload = (e)=>{
      try{
        const json = JSON.parse(e.target.result);
        // basic validation
        if(!json.plan || !Array.isArray(json.plan) || json.plan.length!==90){
          alert("Invalid planner data. Import cancelled.");
          return;
        }
        if(!confirm("Importing will replace your current planner data. Continue?")) return;
        state = json;
        saveState();
        alert("Import successful.");
        location.reload();
      }catch(err){
        alert("Failed to import: " + err.message);
      }
    };
    reader.readAsText(f);
  }

  // Timer system (timestamp-based)
  const timers = {}; // key: day_taskId -> {end}
  function startTimerForTask(day, taskId, minutes){
    if(!minutes || minutes<=0) minutes = 10;
    const key = `${day}_${taskId}`;
    const existing = timers[key];
    const now = Date.now();
    const end = now + minutes*60*1000;
    timers[key] = { end, label: `${minutes} min` };
    // persist timers to localStorage to survive reload
    localStorage.setItem(LS_KEY + "_timers", JSON.stringify(timers));
    // open a simple floating timer window (non-blocking)
    showTimerOverlay(key);
  }

  function restoreTimers(){
    try{
      const raw = localStorage.getItem(LS_KEY + "_timers");
      if(!raw) return;
      const parsed = JSON.parse(raw);
      Object.assign(timers, parsed);
      Object.keys(timers).forEach(k=> showTimerOverlay(k));
    }catch(e){}
  }

  function showTimerOverlay(key){
    // create or update overlay for this timer
    let overlay = document.getElementById('timer_'+key);
    if(!overlay){
      overlay = document.createElement('div');
      overlay.id = 'timer_'+key;
      overlay.style.position='fixed';
      overlay.style.right='18px';
      overlay.style.bottom=(18 + Object.keys(timers).indexOf(key)*64)+'px';
      overlay.style.background='white';
      overlay.style.border='1px solid rgba(0,0,0,0.06)';
      overlay.style.padding='10px 12px';
      overlay.style.borderRadius='10px';
      overlay.style.boxShadow='0 6px 20px rgba(16,24,40,0.06)';
      document.body.appendChild(overlay);
    }
    function tick(){
      const now = Date.now();
      const item = timers[key];
      if(!item){ overlay.remove(); return; }
      const left = Math.max(0, Math.round((item.end - now)/1000));
      const mm = String(Math.floor(left/60)).padStart(2,'0');
      const ss = String(left%60).padStart(2,'0');
      overlay.innerHTML = `<div style="font-weight:700">${mm}:${ss}</div><div style="display:flex;gap:6px;margin-top:6px"><button id="pause_${key}" class="button ghost">Pause</button><button id="reset_${key}" class="button ghost">Reset</button></div>`;
      if(left<=0){
        // finished
        overlay.style.background='#fffbe6';
        overlay.innerHTML = `<div style="font-weight:700">Finished</div><button id="dismiss_${key}" class="button">Dismiss</button>`;
        document.getElementById('dismiss_'+key).addEventListener('click', ()=>{ delete timers[key]; localStorage.setItem(LS_KEY + "_timers", JSON.stringify(timers)); overlay.remove(); });
        return;
      }
      // controls
      document.getElementById('pause_'+key).addEventListener('click', ()=>{
        // convert to remaining seconds stored, set paused flag
        const rem = Math.max(0, Math.round((timers[key].end - Date.now())/1000));
        timers[key].paused = rem;
        delete timers[key].end;
        localStorage.setItem(LS_KEY + "_timers", JSON.stringify(timers));
      });
      document.getElementById('reset_'+key).addEventListener('click', ()=>{
        delete timers[key];
        localStorage.setItem(LS_KEY + "_timers", JSON.stringify(timers));
        overlay.remove();
      });
      requestAnimationFrame(tick);
    }
    // if paused, show resume
    if(timers[key].paused){
      overlay.innerHTML = `<div style="font-weight:700">Paused</div><div style="display:flex;gap:6px;margin-top:6px"><button id="resume_${key}" class="button">Resume</button></div>`;
      document.getElementById('resume_'+key).addEventListener('click', ()=>{
        const rem = timers[key].paused;
        timers[key].end = Date.now() + rem*1000;
        delete timers[key].paused;
        localStorage.setItem(LS_KEY + "_timers", JSON.stringify(timers));
        showTimerOverlay(key);
      });
      return;
    }
    requestAnimationFrame(tick);
  }

  // Initialize
  (function init(){
    // set today date in header
    todayDateEl.textContent = formatDate(isoToday());
    renderPage('home');
    restoreTimers();
    window.openDay = openDay;
  })();

})();