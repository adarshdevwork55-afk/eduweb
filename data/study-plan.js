// data/study-plan.js
// Generates an exact 90-day plan (16 Aug 2026 → 13 Nov 2026)
// Uses the PDF-provided chapter orders and day patterns.
// Exposes window.GENERATED_PLAN and window.GENERATED_METADATA

(function(){
  const start = new Date(2026,7,16); // 16 Aug 2026
  const TOTAL = 90;
  const end = new Date(start.getTime() + (TOTAL-1)*24*60*60*1000);

  const MATHS = [
    "Real Numbers","Polynomials","Pair of Linear Equations in Two Variables","Quadratic Equations",
    "Arithmetic Progressions","Coordinate Geometry","Triangles","Circles","Trigonometry",
    "Applications of Trigonometry","Areas Related to Circles","Surface Areas and Volumes",
    "Statistics","Probability"
  ];

  // Use exact PDF order for Science (provided)
  const SCIENCE = [
    "Chemical Reactions and Equations","Light","Life Processes","Acids, Bases and Salts","Human Eye",
    "Control and Coordination","Metals and Non-metals","Electricity","Reproduction","Carbon and its Compounds",
    "Magnetic Effects of Electric Current","Heredity","Our Environment"
  ];

  function phaseForDay(n){
    if(n <= 60) return "PHASE 1 — FIRST COMPLETION";
    if(n <= 75) return "PHASE 2 — BACKLOG & WEAK AREAS";
    return "PHASE 3 — FINAL REVISION";
  }

  // Distribute chapters across days 1-60 while keeping chapters continuous
  function distribute(chapters, daysCount){
    const base = Math.floor(daysCount / chapters.length);
    let rem = daysCount - base*chapters.length;
    return chapters.map((c,idx)=>({chapter:c, days: base + (idx < rem ? 1:0)}));
  }

  const mathSpans = distribute(MATHS, 60);
  const sciSpans = distribute(SCIENCE, 60);

  function chapterAt(spans, dayIndex){
    let cursor = 1;
    for(let s of spans){
      if(dayIndex >= cursor && dayIndex < cursor + s.days) return s.chapter;
      cursor += s.days;
    }
    return null;
  }

  function tid(day, id){ return `day${String(day).padStart(2,'0')}_${id}`; }

  const plan = [];
  for(let i=1;i<=TOTAL;i++){
    const date = new Date(start.getTime() + (i-1)*24*60*60*1000);
    const iso = date.toISOString().slice(0,10);
    const isRevision = (i % 5 === 0);
    const phase = phaseForDay(i);

    const dayObj = {
      day: i,
      date: iso,
      phase,
      revision: isRevision,
      mathChapter: null,
      scienceChapter: null,
      smartGoal: "",
      tasks: [],
      spacedRepetition: [],
      notes: "",
      doubts: "",
      mistakes: [],
      completed: false
    };

    // assign chapters for days 1..60 (skip overriding revisions)
    if(i <= 60 && !isRevision){
      dayObj.mathChapter = chapterAt(mathSpans, i);
      dayObj.scienceChapter = chapterAt(sciSpans, i);

      // Day pattern follows PDF: Day 1..4 patterns then Day 5 revision handled separately
      const patternDay = (( (i-1) % 5) + 1); // 1..5
      if(patternDay === 1){
        dayObj.tasks = [
          { id: tid(i,'math_concept'), subject:'Maths', name:'Concept / Tuition Notes', duration:30, checked:false },
          { id: tid(i,'math_ncert'), subject:'Maths', name:'NCERT', duration:35, checked:false },
          { id: tid(i,'math_selected'), subject:'Maths', name:'Selected Practice', duration:15, checked:false },
          { id: tid(i,'math_recall'), subject:'Maths', name:'Active Recall + Formula Revision', duration:10, checked:false },

          { id: tid(i,'sci_concept'), subject:'Science', name:'Concept / Tuition / Online Batch', duration:30, checked:false },
          { id: tid(i,'sci_ncert'), subject:'Science', name:'NCERT', duration:30, checked:false },
          { id: tid(i,'sci_oswaal'), subject:'Science', name:'Oswaal / PYQ', duration:15, checked:false },
          { id: tid(i,'sci_recall'), subject:'Science', name:'Active Recall / Diagram / Equation', duration:15, checked:false }
        ];
      } else if(patternDay === 2){
        dayObj.tasks = [
          { id: tid(i,'math_imp'), subject:'Maths', name:'Important Concepts', duration:30, checked:false },
          { id: tid(i,'math_ncert_ex'), subject:'Maths', name:'NCERT Exercise', duration:35, checked:false },
          { id: tid(i,'math_selected'), subject:'Maths', name:'Selected Practice', duration:15, checked:false },
          { id: tid(i,'math_recall'), subject:'Maths', name:'Active Recall', duration:10, checked:false },

          { id: tid(i,'sci_imp'), subject:'Science', name:'Important Concepts', duration:30, checked:false },
          { id: tid(i,'sci_ncert_q'), subject:'Science', name:'NCERT Questions', duration:30, checked:false },
          { id: tid(i,'sci_oswaal'), subject:'Science', name:'Oswaal / PYQ', duration:15, checked:false },
          { id: tid(i,'sci_recall'), subject:'Science', name:'Active Recall', duration:15, checked:false }
        ];
      } else if(patternDay === 3){
        dayObj.tasks = [
          { id: tid(i,'math_recap'), subject:'Maths', name:'Concept Recap', duration:30, checked:false },
          { id: tid(i,'math_ncert'), subject:'Maths', name:'NCERT', duration:35, checked:false },
          { id: tid(i,'math_rd'), subject:'Maths', name:'RD Sharma / Selected Practice', duration:15, checked:false },
          { id: tid(i,'math_spaced'), subject:'Maths', name:'Spaced Recall', duration:10, checked:false },

          { id: tid(i,'sci_recap'), subject:'Science', name:'Concept Recap', duration:30, checked:false },
          { id: tid(i,'sci_ncert'), subject:'Science', name:'NCERT', duration:30, checked:false },
          { id: tid(i,'sci_oswaal'), subject:'Science', name:'Oswaal / PYQ', duration:15, checked:false },
          { id: tid(i,'sci_spaced'), subject:'Science', name:'Spaced / Diagram Recall', duration:15, checked:false }
        ];
      } else if(patternDay === 4){
        dayObj.tasks = [
          { id: tid(i,'math_pyq'), subject:'Maths', name:'5-Year PYQs', duration:35, checked:false },
          { id: tid(i,'math_test'), subject:'Maths', name:'Chapter Test / Timed Questions', duration:35, checked:false },
          { id: tid(i,'math_mistake'), subject:'Maths', name:'Mistake Correction', duration:10, checked:false },

          { id: tid(i,'sci_pyq'), subject:'Science', name:'5-Year PYQs', duration:30, checked:false },
          { id: tid(i,'sci_test'), subject:'Science', name:'Chapter Test / Timed Questions', duration:30, checked:false },
          { id: tid(i,'sci_mistake'), subject:'Science', name:'Mistake Correction', duration:15, checked:false }
        ];
      }

      // spaced repetition schedule for this study day
      const offsets = [1,3,7,15];
      dayObj.spacedRepetition = offsets.map(o=>{
        const d = new Date(date.getTime() + o*24*60*60*1000);
        return { id: tid(i,`sr_${o}`), offset:o, date: d.toISOString().slice(0,10), done:false };
      });

    } else if(isRevision){
      // Revision day tasks as specified
      dayObj.mathChapter = 'REVISION DAY';
      dayObj.scienceChapter = 'REVISION DAY';
      dayObj.tasks = [
        { id: tid(i,'rev_math_recall'), subject:'Maths', name:"Previous 4 days' concepts — Active Recall", duration:20, checked:false },
        { id: tid(i,'rev_math_ncert'), subject:'Maths', name:'NCERT Difficult Questions', duration:20, checked:false },
        { id: tid(i,'rev_math_formula'), subject:'Maths', name:'Formula / Theorem recall', duration:10, checked:false },
        { id: tid(i,'rev_math_mixed'), subject:'Maths', name:'10–15 Mixed Questions', duration:20, checked:false },
        { id: tid(i,'rev_math_mist'), subject:'Maths', name:'Mistake Notebook', duration:10, checked:false },
        { id: tid(i,'rev_math_test'), subject:'Maths', name:'Mini Test', duration:10, checked:false },

        { id: tid(i,'rev_sci_recall'), subject:'Science', name:"Previous 4 days' concepts — Active Recall", duration:20, checked:false },
        { id: tid(i,'rev_sci_ncert'), subject:'Science', name:'NCERT Questions', duration:20, checked:false },
        { id: tid(i,'rev_sci_diagram'), subject:'Science', name:'Diagrams / Equations', duration:15, checked:false },
        { id: tid(i,'rev_sci_mixed'), subject:'Science', name:'10–15 Mixed Questions', duration:15, checked:false },
        { id: tid(i,'rev_sci_map'), subject:'Science', name:'1-page Mind Map', duration:10, checked:false },
        { id: tid(i,'rev_sci_test'), subject:'Science', name:'Mini Test', duration:10, checked:false },

        { id: tid(i,'rev_sr1'), subject:'General', name:'Spaced Repetition D+1/D+3/D+7/D+15', duration:0, checked:false }
      ];

    } else {
      // days 61..90 fallback/backlog/revision pattern (keep simple, non-excessive time)
      dayObj.mathChapter = (i <= 75) ? 'Backlog / Weak Areas — Maths' : 'Final Revision — Maths';
      dayObj.scienceChapter = (i <= 75) ? 'Backlog / Weak Areas — Science' : 'Final Revision — Science';
      dayObj.tasks = [
        { id: tid(i,'b_math_1'), subject:'Maths', name:'Backlog practice / Weak topics', duration:45, checked:false },
        { id: tid(i,'b_math_2'), subject:'Maths', name:'Timed practice / NCERT difficult', duration:45, checked:false },
        { id: tid(i,'b_sci_1'), subject:'Science', name:'Backlog practice / Weak topics', duration:45, checked:false },
        { id: tid(i,'b_sci_2'), subject:'Science', name:'Timed practice / Diagram revision', duration:45, checked:false }
      ];
    }

    // final fixed days overrides (9-13 Nov)
    const finalOverrides = {
      '2026-11-09': { title:'MATHS FULL MOCK', tasks:[ {id: tid(i,'fm_math'), subject:'Maths', name:'Full Maths Mock (timed)', duration:180, checked:false}, {id: tid(i,'fm_math_check'), subject:'Maths', name:'Check answers & record mistakes', duration:60, checked:false} ] },
      '2026-11-10': { title:'SCIENCE FULL MOCK', tasks:[ {id: tid(i,'fm_sci'), subject:'Science', name:'Full Science Mock (timed)', duration:180, checked:false}, {id: tid(i,'fm_sci_check'), subject:'Science', name:'Check answers & record mistakes', duration:60, checked:false} ] },
      '2026-11-11': { title:'MATHS WEAK AREAS + SCIENCE MOCK ANALYSIS', tasks:[ {id: tid(i,'fa_math'), subject:'Maths', name:'Maths weak areas', duration:90, checked:false}, {id: tid(i,'fa_sci'), subject:'Science', name:'Science mock analysis', duration:90, checked:false} ] },
      '2026-11-12': { title:'FINAL REVISION', tasks:[ {id: tid(i,'fr_formula'), subject:'General', name:'Formula & theorem revision', duration:60, checked:false}, {id: tid(i,'fr_diagram'), subject:'General', name:'Science diagrams & equations', duration:60, checked:false} ] },
      '2026-11-13': { title:'FINAL MATHS + SCIENCE TEST', tasks:[ {id: tid(i,'final_math'), subject:'Maths', name:'Final Maths Test', duration:90, checked:false}, {id: tid(i,'final_sci'), subject:'Science', name:'Final Science Test', duration:90, checked:false}, {id: tid(i,'final_review'), subject:'General', name:'Final mistake review & mark complete', duration:30, checked:false} ] }
    };

    if(finalOverrides[iso]){
      dayObj.revision = false;
      dayObj.mathChapter = finalOverrides[iso].title;
      dayObj.scienceChapter = finalOverrides[iso].title;
      dayObj.tasks = finalOverrides[iso].tasks;
    }

    plan.push(dayObj);
  }

  // validate
  if(plan.length !== TOTAL) throw new Error('Plan generation error: not 90 days');
  if(plan[0].date !== '2026-08-16') throw new Error('Start date mismatch');
  if(plan[plan.length-1].date !== '2026-11-13') throw new Error('End date mismatch');

  window.GENERATED_PLAN = plan;
  window.GENERATED_METADATA = { start: plan[0].date, end: plan[plan.length-1].date };
})();
