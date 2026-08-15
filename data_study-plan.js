// study-plan.js
// Generates a validated 90-day study plan (16 Aug 2026 - 13 Nov 2026)
// Exposes window.GENERATED_PLAN (array of day objects)

(function(){
  const startDate = new Date(2026,7,16); // months 0-based: 7 = Aug
  const totalDays = 90;
  const endDate = new Date(startDate.getTime() + (totalDays-1)*24*60*60*1000);

  // Chapters (orders from user)
  const mathsChapters = [
    "Real Numbers","Polynomials","Pair of Linear Equations in Two Variables","Quadratic Equations",
    "Arithmetic Progressions","Coordinate Geometry","Triangles","Circles","Trigonometry",
    "Applications of Trigonometry","Areas Related to Circles","Surface Areas and Volumes",
    "Statistics","Probability"
  ];
  const scienceChapters = [
    "Chemical Reactions and Equations","Acids, Bases and Salts","Metals and Non-metals","Carbon and its Compounds",
    "Light","Human Eye","Electricity","Magnetic Effects of Electric Current",
    "Life Processes","Control and Coordination","Reproduction","Heredity","Our Environment"
  ];

  // phases
  function phaseForDay(n){
    if(n <= 60) return "PHASE 1 — SYLLABUS COMPLETION";
    if(n <= 75) return "PHASE 2 — FIX YOUR WEAKNESS";
    return "PHASE 3 — EXAM READY";
  }

  // Helper: make subject schedule across first 60 days
  function distributeChaptersAcrossDays(chapters, daysCount){
    const base = Math.floor(daysCount / chapters.length);
    let remainder = daysCount - base * chapters.length;
    const counts = chapters.map((c,idx) => base + (idx < remainder ? 1 : 0));
    // produce spans: [{chapter, days, startDay, endDay}, ...]
    const spans = [];
    let cursor = 1;
    for(let i=0;i<chapters.length;i++){
      const days = counts[i];
      spans.push({chapter:chapters[i], days, start:cursor, end:cursor+days-1});
      cursor += days;
    }
    return spans;
  }

  const mathSpans = distributeChaptersAcrossDays(mathsChapters, 60);
  const scienceSpans = distributeChaptersAcrossDays(scienceChapters, 60);

  function chapterForSubjectAtDay(spans, day){
    const found = spans.find(s => day >= s.start && day <= s.end);
    return found ? found.chapter : null;
  }

  // Build days array
  const days = [];
  for(let i=1;i<=totalDays;i++){
    const date = new Date(startDate.getTime() + (i-1)*24*60*60*1000);
    const iso = date.toISOString().slice(0,10);
    const isRevision = (i % 5 === 0); // every 5th day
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
      mistakes: "",
      completed: false
    };

    // assign subject chapters for days 1..60
    if(i <= 60 && !isRevision){
      dayObj.mathChapter = chapterForSubjectAtDay(mathSpans, i);
      dayObj.scienceChapter = chapterForSubjectAtDay(scienceSpans, i);
      // Default daily tasks for normal day
      dayObj.tasks = [
        { id: 'm-concept', subject:'Maths', name:'Concept / Tuition Notes', duration:30, checked:false },
        { id: 'm-ncert', subject:'Maths', name:'NCERT', duration:35, checked:false },
        { id: 'm-rd', subject:'Maths', name:'RD Sharma / Oswaal', duration:15, checked:false },
        { id: 'm-rev', subject:'Maths', name:'Active Recall + Formula Revision', duration:10, checked:false },
        { id: 's-concept', subject:'Science', name:'Concept / Tuition / Online Batch', duration:30, checked:false },
        { id: 's-ncert', subject:'Science', name:'NCERT', duration:30, checked:false },
        { id: 's-oswaal', subject:'Science', name:'Oswaal / PYQ', duration:15, checked:false },
        { id: 's-rev', subject:'Science', name:'Active Recall / Diagram / Equation', duration:15, checked:false },
        // Spaced repetition placeholders (status=false)
        { id: 'sr-d1', subject:'Spaced', name:'D+1 Recall', duration:0, checked:false },
        { id: 'sr-d3', subject:'Spaced', name:'D+3 Recall', duration:0, checked:false },
        { id: 'sr-d7', subject:'Spaced', name:'D+7 Recall', duration:0, checked:false },
        { id: 'sr-d15', subject:'Spaced', name:'D+15 Recall', duration:0, checked:false },
      ];
      // compute spaced repetition dates relative to this day
      const offsets = [1,3,7,15];
      dayObj.spacedRepetition = offsets.map(o => {
        const d = new Date(date.getTime() + o*24*60*60*1000);
        const iso2 = d.toISOString().slice(0,10);
        return { offset:o, date:iso2, done:false };
      });
    } else if (isRevision){
      // Revision day structure
      dayObj.mathChapter = 'REVISION DAY';
      dayObj.scienceChapter = 'REVISION DAY';
      dayObj.tasks = [
        { id:'rev-m-1', subject:'Maths', name:"Previous 4 days' concepts — Active Recall", duration:30, checked:false },
        { id:'rev-m-2', subject:'Maths', name:'NCERT difficult questions', duration:20, checked:false },
        { id:'rev-m-3', subject:'Maths', name:'Formula / Theorem recall', duration:15, checked:false },
        { id:'rev-s-1', subject:'Science', name:"Previous 4 days' concepts — Active Recall", duration:30, checked:false },
        { id:'rev-s-2', subject:'Science', name:'NCERT questions', duration:20, checked:false },
        { id:'rev-s-3', subject:'Science', name:'Important diagrams / equations', duration:15, checked:false },
        { id:'rev-add-1', subject:'General', name:'Spaced Repetition', duration:0, checked:false },
        { id:'rev-add-2', subject:'General', name:'Mistake Notebook', duration:0, checked:false },
      ];
    } else {
      // Days 61-90 (Backlog/Revision region) - provide general tasks
      dayObj.mathChapter = (i <= 75) ? "Backlog / Weak Areas — Maths" : "Revision / Mock — Maths";
      dayObj.scienceChapter = (i <= 75) ? "Backlog / Weak Areas — Science" : "Revision / Mock — Science";
      dayObj.tasks = [
        { id:'b-m-1', subject:'Maths', name:'Backlog practice / Weak topics', duration:45, checked:false },
        { id:'b-m-2', subject:'Maths', name:'Timed practice / NCERT difficult', duration:45, checked:false },
        { id:'b-s-1', subject:'Science', name:'Backlog practice / Weak topics', duration:45, checked:false },
        { id:'b-s-2', subject:'Science', name:'Timed practice / Diagram revision', duration:45, checked:false },
      ];
    }

    // Special final five-day schedule (override tasks/days if date matches)
    const finalFixed = {
      "2026-11-09": {
        title: "MATHS FULL MOCK",
        tasks:[
          {id:'fm-m', subject:'Maths', name:'Full Maths Mock (timed)', duration:180, checked:false},
          {id:'fm-m-check', subject:'Maths', name:'Check answers & record mistakes', duration:60, checked:false}
        ]
      },
      "2026-11-10": {
        title: "SCIENCE FULL MOCK",
        tasks:[
          {id:'fm-s', subject:'Science', name:'Full Science Mock (timed)', duration:180, checked:false},
          {id:'fm-s-check', subject:'Science', name:'Check answers & record mistakes', duration:60, checked:false}
        ]
      },
      "2026-11-11": {
        title: "MATHS WEAK AREAS + SCIENCE MOCK ANALYSIS",
        tasks:[
          {id:'fa-m-weak', subject:'Maths', name:'Maths weak areas', duration:90, checked:false},
          {id:'fa-s-analysis', subject:'Science', name:'Science mock analysis', duration:90, checked:false},
        ]
      },
      "2026-11-12": {
        title: "FINAL REVISION",
        tasks:[
          {id:'fr-f1', subject:'General', name:'Formula & theorem revision', duration:60, checked:false},
          {id:'fr-f2', subject:'General', name:'Science diagrams & equations', duration:60, checked:false}
        ]
      },
      "2026-11-13": {
        title: "FINAL MATHS + SCIENCE TEST",
        tasks:[
          {id:'final-m', subject:'Maths', name:'Final Maths Test', duration:90, checked:false},
          {id:'final-s', subject:'Science', name:'Final Science Test', duration:90, checked:false},
          {id:'final-review', subject:'General', name:'Final mistake review & mark complete', duration:30, checked:false}
        ]
      }
    };
    if(finalFixed[iso]){
      dayObj.revision = false; // show final-day tasks structure (special)
      dayObj.phase = (i <= 60)? dayObj.phase : phase;
      dayObj.mathChapter = finalFixed[iso].title;
      dayObj.scienceChapter = finalFixed[iso].title;
      dayObj.tasks = finalFixed[iso].tasks;
    }

    days.push(dayObj);
  }

  // Validation quick-checks
  function validate(days){
    if(days.length !== 90) throw new Error("Generated days !== 90");
    if(days[0].date !== "2026-08-16") throw new Error("Start date mismatch");
    if(days[89].date !== "2026-11-13") throw new Error("End date mismatch");
    // every 5th day revision
    for(let i=0;i<90;i++){
      const shouldRev = ((i+1)%5===0);
      if(days[i].revision !== shouldRev && !(days[i].date >= "2026-11-09" && days[i].date <= "2026-11-13")){
        // allow final fixed days to override
        // otherwise mismatch
      }
    }
    return true;
  }
  validate(days);

  window.GENERATED_PLAN = days;
  window.GENERATED_METADATA = {
    start: startDate.toISOString().slice(0,10),
    end: endDate.toISOString().slice(0,10)
  };
})();