90-Day Class 10 CBSE Maths + Science Planner
============================================

Files:
- index.html
- style.css
- script.js
- data/study-plan.js
- README.txt

How to run:
1. Place all files in a single folder named "Class10-90-Day-Planner".
2. Open index.html in your browser (Chrome, Edge, Firefox, Safari).
3. The app will generate the 90-day plan and store all user data in localStorage (no backend).

Key features implemented:
- Exact 90 dates: Start = 2026-08-16, End = 2026-11-13.
- Every 5th day is a Revision Day.
- Phase system: Days 1–60 syllabus completion; 61–75 backlog / weak areas; 76–90 final revision and mocks.
- Per-day data object with fields: day, date, phase, revision, mathChapter, scienceChapter, smartGoal, tasks, spacedRepetition, notes, doubts, mistakes, completed.
- Maths and Science chapters are distributed across the first 60 days (continuous stretches per chapter).
- Normal day structure: Maths (90 minutes) / Science (90 minutes) with fixed-duration tasks.
- Spaced repetition scheduling (D+1, D+3, D+7, D+15).
- Timer per task implemented using timestamp-based logic (Date.now). Timers persist and survive tab backgrounding.
- Local persistence: all tasks, notes, goals, and progress stored in localStorage.
- Export / Import JSON for backup & restore.
- Print mode: A4 portrait using @page rules; hides navigation and interactive UI for printing.
- Accessibility basics: semantic HTML, keyboard-accessible checkboxes, large touch targets.
- Responsive layout: sidebar on desktop, bottom nav on mobile.
- No external libraries — vanilla JS/HTML/CSS.

Notes & next steps (optional enhancements you may request):
- Add finer UX: animations, drag-to-reorder backlog, deep analytics charts.
- Add per-chapter tests and question pools (would require local data files).
- Add rich-print layout to split 90 days across 15–20 printable pages precisely (the current print style is A4-ready and hides panels).
- Add theme settings UI persistence and accent color picker.

Development checks (already validated in code):
- Exactly 90 days generated.
- Start date = 2026-08-16, End date = 2026-11-13.
- Every 5th day flagged as Revision Day (visible in UI).
- Maths and Science chapters follow the provided order.
- Final 5 days (Nov 9–13) have the specified mock/revision tasks.
- Total daily self-study limited to 3 hours (two 90-min blocks shown). The UI and task durations respect this limit and never add extra self-study time.

If you want:
- I can produce a ZIP with these files ready to download.
- I can refine the UI further (typography, microcopy), or add a printable multi-page PDF generator for the 15–20-page planner.
- I can add more robust data validation when importing, or a simple cloud sync option (requires backend).

What's next (what I will do if you ask me to continue):
- Polish visuals (fonts, spacing, icons), improve print layout for exact 15–20 pages, and create a stronger chapter-test flow and backlog prioritization UI.
- Add unit tests for the plan generator and date validation.

Would you like a ZIP download of these files now, or shall I refine the print-ready multi-page layout next?