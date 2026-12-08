PAGE REPLACEMENT ANALYZER — FINAL IMPROVED EDITION
=================================================

CONTENTS
- index.html       Main application structure and sections
- css/styles.css   Dark responsive design, animations and layout rules
- js/app.js        FIFO, LRU, Optimal engines, UI, validation, charts and report export

HOW TO RUN
1. Extract the complete folder.
2. Open the Page_Replacement_Analyzer folder in VS Code.
3. Open index.html.
4. Run with Live Server, or open index.html directly in a modern browser.
5. Do not move index.html away from the css and js folders.

FEATURES
- FIFO, LRU and Optimal page replacement simulations
- Play, pause, step forward/back, reset and memory timeline
- Synchronized Algorithm Race
- Practice Mode and OS glossary
- Page fault/hit comparison charts and Belady anomaly detection
- Detailed HTML performance report with embedded charts, frame sweep and execution traces
- Input validation for 1–50 page requests, whole-number IDs 0–999, and 1–10 frames
- Quality Checks & Viva section with executable edge-case tests and a presentation walkthrough
- Responsive navigation and layouts for phone, tablet and desktop widths

QUALITY CHECKS
Open Quality & Viva from the sidebar and select Run project checks. The built-in suite checks malformed inputs, reference limits, single-page cases, repeated requests and known algorithm results.

RESPONSIVE TEST TARGETS
Small phone: 360 x 800
Tablet:      768 x 1024
Desktop:     1440 x 900
The main page should not overflow horizontally. Wide trace/timeline content is allowed to scroll inside its own container.

REPORT EXPORT
Open Results and choose Export report. The downloaded HTML report contains comparison statistics, embedded SVG charts, page-fault counts for 1–10 frames, Belady anomaly analysis and detailed traces. Open the report and choose Print / Save as PDF if a PDF copy is needed.

ACADEMIC NOTE
Optimal replacement uses future reference knowledge and is a theoretical benchmark, not a directly implementable online policy in a normal operating system.
