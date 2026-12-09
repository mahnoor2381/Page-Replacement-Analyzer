**Page Replacement Analyzer**

An interactive Operating Systems learning tool for exploring how **FIFO**, **LRU**, and **Optimal** page-replacement algorithms manage a limited number of memory frames.

**Live demo:** https://mahnoor2381.github.io/Page-Replacement-Analyzer/

**Overview**

When a requested page is not in physical memory, the operating system may need to load it into a frame. If all frames are occupied, a page-replacement policy selects a page to remove. This project makes that process visible through step-by-step simulations, memory-frame animations, execution traces, and performance comparisons.

**Features**

**- Page Replacement Simulator:** run FIFO, LRU, or Optimal on a custom reference string and frame count.
**- Step controls:** play, pause, move forward or backward, reset, and adjust simulation speed.
**- Memory visualization:** inspect incoming requests, frame contents, hits, faults, and evicted pages.
**- Algorithm Race:** compare all three algorithms using the same input and follow their progress side by side.
**- Methodology:** learn each algorithm's victim-selection rule with worked explanations.
**- Results & Performance:** compare page faults, hits, hit ratio, and page faults across frame counts; check for Belady's anomaly.
**- Practice Mode:** predict the result of a page request and check the explanation.
**- OS Glossary:** review the key virtual-memory terms used in the project.
**- Quality Checks & Viva:** run built-in input/edge-case checks and follow a suggested presentation walkthrough.
**- Exportable report:** download an HTML performance report with comparison data, embedded charts, frame-count analysis, and execution traces; print it or save it as PDF from the browser.
**- Responsive interface: **layouts for desktop, tablet, and phone screens.

**Algorithms**

| Algorithm | Page selected for replacement |
|---|---|
| FIFO (First-In, First-Out) | The page that has been in memory the longest. |
| LRU (Least Recently Used) | The page that has not been used for the longest time in the past. |
| Optimal | The page whose next use is farthest in the future, or that will not be used again. |

**Note:** Optimal uses knowledge of future page requests. It is a theoretical benchmark for comparing replacement policies, rather than a practical online policy in a normal operating system.

**Input rules**

- Reference string: **1–50** page requests.
- Page identifiers: whole numbers from **0 to 999**.
- Frame count: **1–10**.
- Separate page requests with commas or spaces.

**Run locally**

No framework, package installation, backend, or build step is required.

1. Clone or download this repository.
2. Open the repository folder in Visual Studio Code, or use a modern web browser.
3. Open `index.html` with Live Server, or open the file directly in your browser.
4. Keep the `css` and `js` folders beside `index.html`; the page loads `css/styles.css` and `js/app.js` using relative paths.

```text
Page-Replacement-Analyzer/
├── index.html
├── README.md
├── README.txt
├── css/
│   └── styles.css
└── js/
    └── app.js
```

**How to use**

1. Open **Simulator** and enter a reference string, or choose the example input.
2. Set the number of memory frames and select FIFO, LRU, or Optimal.
3. Use **Play**, **Pause**, **Step Forward**, **Step Back**, and **Reset** to inspect each request.
4. Read the explanation and trace row to understand whether the request caused a hit or page fault and which page was replaced.
5. Open **Algorithm Race** and **Results** to compare the algorithms on the same input.
6. Use **Export report** in Results to save a detailed report.

**Built with**

- HTML5
- CSS3
- Vanilla JavaScript
- Inline SVG for data visualizations

**Project structure**

- `index.html` — page structure and application sections.
- `css/styles.css` — visual design, responsive layout, and animations.
- `js/app.js` — algorithm logic, simulation state, validation, charts, tests, and report export.

**Academic context**

This project was developed as an Operating Systems learning and demonstration project focused on virtual memory and page replacement. It is intended to support classroom explanation and experimentation; it is not an implementation of an operating system's memory manager.

**Author**

Mahnoor Naseem  
BS Software Engineering  
University of Lahore

---

If you find this project useful for learning page replacement, feel free to explore the code and try different reference strings and frame counts.
