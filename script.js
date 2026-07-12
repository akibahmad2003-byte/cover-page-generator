/* =============================================================
   CoverCraft — script.js
   -------------------------------------------------------------
   Responsibilities:
     - Hold app STATE (in-memory only)
     - Render template selector + design-theme cards
     - Render the selected template into the live preview
     - Bind form inputs -> live preview (real-time)
     - Support MULTIPLE "Submitted To" teachers (state.teachers array)
     - Handle design-theme switching (5 CSS themes via class on preview)
     - Handle logo upload, mobile tabs, reset, and PDF export

   NOTE: State is kept in a plain object `state`. To add localStorage
   later, persist/restore `state` in loadState()/saveState() hooks.
   ============================================================= */

(function () {
  "use strict";

  /* ---------------- STATE ----------------
     Backward-compatible: original FIELD_KEYS kept, plus teachers array. */
  const FIELD_KEYS = [
    "institution", "department", "courseTitle", "courseCode", "docTitle",
    "studentName", "studentId", "section", "submittedTo", "submittedToDesig", "date"
  ];

  const state = {
    template: "assignment",   // current template id
    theme: "geometric",       // current design theme id (class theme-*)
    logoDataUrl: null,        // uploaded logo as base64 data URL
    fields: Object.fromEntries(FIELD_KEYS.map((k) => [k, ""])),
    // Multiple teachers. Each: { name, designation, department }
    teachers: [{ name: "", designation: "", department: "" }]
  };

  /* ---------------- DESIGN THEMES ----------------
     id maps to CSS class theme-<id>. */
  const THEMES = [
    { id: "geometric", name: "Geometric Blue", cls: "tc-geometric" },
    { id: "forest",    name: "Forest Green",   cls: "tc-forest" },
    { id: "minimal",   name: "Minimalist Line",cls: "tc-minimal" },
    { id: "classic",   name: "Classic Academic", cls: "tc-classic" },
    { id: "gradient",  name: "Gradient Modern", cls: "tc-gradient" }
  ];

  /* ---------------- TEMPLATE REGISTRY ---------------- */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "\u0026amp;")
      .replace(/</g, "\u0026lt;")
      .replace(/>/g, "\u0026gt;")
      .replace(/"/g, "\u0026quot;");
  }

  function logoHtml(attrs) {
    if (!state.logoDataUrl) return "";
    return '<img class="logo" src="' + state.logoDataUrl + '" alt="Logo" ' + (attrs || "") + " />";
  }

  // Build a list of submitted-to teachers for previews
  function teachersHtml() {
    const list = state.teachers.filter((t) => t.name || t.designation || t.department);
    if (list.length === 0) return '<span class="muted">—</span>';
    return list.map((t) => {
      const parts = [];
      if (t.name) parts.push("<strong>" + esc(t.name) + "</strong>");
      if (t.designation) parts.push(esc(t.designation));
      if (t.department) parts.push('<span class="muted">' + esc(t.department) + "</span>");
      return "<div>" + parts.join(", ") + "</div>";
    }).join("");
  }

  const TEMPLATES = {
    assignment: {
      label: "Assignment",
      render: (s) => `
        <div class="tpl tpl-assignment">
          <div class="topbar">
            ${logoHtml('style="max-height:56px;max-width:120px;filter:brightness(0) invert(1)"')}
            <div>
              <div class="ttl">${esc(s.fields.institution) || "University Name"}</div>
              <small>${esc(s.fields.department) || "Department / Faculty"}</small>
            </div>
          </div>
          <div class="spacer"></div>
          <div class="center-block">
            <div class="muted" style="letter-spacing:.18em;text-transform:uppercase;font-size:.8rem">Assignment Cover</div>
            <div class="doc-title">${esc(s.fields.docTitle) || "Document Title"}</div>
            <div class="course">${esc(s.fields.courseTitle) || "Course Title"}${s.fields.courseCode ? " — " + esc(s.fields.courseCode) : ""}</div>
          </div>
          <div class="spacer"></div>
          <div class="meta-grid">
            <div><div class="k">Student Name</div><div class="v">${esc(s.fields.studentName) || "—"}</div></div>
            <div><div class="k">ID / Roll No.</div><div class="v">${esc(s.fields.studentId) || "—"}</div></div>
            <div><div class="k">Section / Batch</div><div class="v">${esc(s.fields.section) || "—"}</div></div>
            <div><div class="k">Date</div><div class="v">${esc(s.fields.date) || "—"}</div></div>
          </div>
          <div class="submitted">
            Submitted to:<br/>${teachersHtml()}
          </div>
        </div>`
    },

    lab: {
      label: "Lab Report",
      render: (s) => `
        <div class="tpl tpl-lab">
          <div class="lab-head">
            <div>
              ${logoHtml('style="max-height:50px;margin-bottom:8px"')}
              <h1>${esc(s.fields.institution) || "Institution Name"}</h1>
              <div class="muted">${esc(s.fields.department) || "Department"}</div>
            </div>
            <div class="tag">Practical / Lab</div>
          </div>
          <hr class="rule"/>
          <div class="doc-title">${esc(s.fields.docTitle) || "Experiment Title"}</div>
          <div class="course">${esc(s.fields.courseTitle) || "Course"}${s.fields.courseCode ? " (" + esc(s.fields.courseCode) + ")" : ""}</div>
          <div class="table">
            <div class="row"><div class="k">Student Name</div><div class="v">${esc(s.fields.studentName) || "—"}</div></div>
            <div class="row"><div class="k">ID / Roll No.</div><div class="v">${esc(s.fields.studentId) || "—"}</div></div>
            <div class="row"><div class="k">Section / Batch</div><div class="v">${esc(s.fields.section) || "—"}</div></div>
            <div class="row"><div class="k">Submitted To</div><div class="v">${teachersHtml()}</div></div>
            <div class="row"><div class="k">Date</div><div class="v">${esc(s.fields.date) || "—"}</div></div>
          </div>
          <div class="footer-note">This report is submitted as part of the prescribed practical coursework.</div>
        </div>`
    },

    letter: {
      label: "Formal Letter",
      render: (s) => `
        <div class="tpl tpl-letter">
          <div class="letterhead">
            ${logoHtml('style="max-height:48px"')}
            <div>
              <div class="org">${esc(s.fields.institution) || "Institution Name"}</div>
              <div class="dept">${esc(s.fields.department) || "Department / Faculty"}</div>
            </div>
          </div>
          <div class="addr">${teachersHtml()}</div>
          <div class="date-line">Date: ${esc(s.fields.date) || "—"}</div>
          <div class="salut">Subject: ${esc(s.fields.docTitle) || "Subject Line"}</div>
          <div class="body-title">${esc(s.fields.courseTitle) || "Course Title"}${s.fields.courseCode ? " (" + esc(s.fields.courseCode) + ")" : ""}</div>
          <p>Dear ${esc((state.teachers[0] && state.teachers[0].name) || "Sir/Madam")},<br/>
          I am submitting the above ${esc(s.fields.docTitle) || "document"} for your kind evaluation.</p>
          <div class="sign">
            <div class="name">${esc(s.fields.studentName) || "Student Name"}</div>
            <div class="role">ID: ${esc(s.fields.studentId) || "—"} · ${esc(s.fields.section) || "—"}</div>
          </div>
        </div>`
    },

    project: {
      label: "Project Report",
      render: (s) => `
        <div class="tpl tpl-project">
          <div class="emblem">🎓</div>
          ${logoHtml('style="max-height:64px;margin-bottom:8px"')}
          <div class="org">${esc(s.fields.institution) || "Institution Name"}</div>
          <div class="dept">${esc(s.fields.department) || "Department / Faculty"}</div>
          <div class="doc-title">${esc(s.fields.docTitle) || "Project Title"}</div>
          <div class="ribbon">Project Report</div>
          <div class="meta">
            <span><b>Course:</b> ${esc(s.fields.courseTitle) || "—"}${s.fields.courseCode ? " (" + esc(s.fields.courseCode) + ")" : ""}</span>
            <span><b>Student:</b> ${esc(s.fields.studentName) || "—"} (${esc(s.fields.studentId) || "ID"})</span>
            <span><b>Section:</b> ${esc(s.fields.section) || "—"}</span>
            <span><b>Supervisor(s):</b> ${teachersHtml()}</span>
            <span><b>Date:</b> ${esc(s.fields.date) || "—"}</span>
          </div>
        </div>`
    },

    term: {
      label: "Term Paper",
      render: (s) => `
        <div class="tpl tpl-term">
          ${logoHtml('style="max-height:70px;margin-bottom:18px"')}
          <div class="kicker">${esc(s.fields.institution) || "Institution Name"}</div>
          <div class="doc-title">${esc(s.fields.docTitle) || "Term Paper Title"}</div>
          <div class="byline">by <b>${esc(s.fields.studentName) || "Student Name"}</b></div>
          <div class="divider"></div>
          <div class="facts">
            <span><b>Course</b> ${esc(s.fields.courseTitle) || "—"}${s.fields.courseCode ? " (" + esc(s.fields.courseCode) + ")" : ""}</span>
            <span><b>Department</b> ${esc(s.fields.department) || "—"}</span>
            <span><b>Student ID</b> ${esc(s.fields.studentId) || "—"}</span>
            <span><b>Section</b> ${esc(s.fields.section) || "—"}</span>
            <span><b>Submitted To</b> ${teachersHtml()}</span>
            <span><b>Date</b> ${esc(s.fields.date) || "—"}</span>
          </div>
        </div>`
    },

    min: {
      label: "Minimalist",
      render: (s) => `
        <div class="tpl tpl-min">
          <div class="mtop">
            <div><span class="dot"></span><span class="org">${esc(s.fields.institution) || "Institution"}</span></div>
            ${logoHtml('style="max-height:42px"')}
          </div>
          <hr class="rule thin"/>
          <div class="doc-title">${esc(s.fields.docTitle) || "Document Title"}</div>
          <div class="course">${esc(s.fields.courseTitle) || "Course"}${s.fields.courseCode ? " · " + esc(s.fields.courseCode) : ""}</div>
          <div class="grid2">
            <div class="item"><div class="k">Student</div><div class="v">${esc(s.fields.studentName) || "—"}</div></div>
            <div class="item"><div class="k">ID / Roll</div><div class="v">${esc(s.fields.studentId) || "—"}</div></div>
            <div class="item"><div class="k">Section / Batch</div><div class="v">${esc(s.fields.section) || "—"}</div></div>
            <div class="item"><div class="k">Department</div><div class="v">${esc(s.fields.department) || "—"}</div></div>
            <div class="item"><div class="k">Submitted To</div><div class="v">${teachersHtml()}</div></div>
            <div class="item"><div class="k">Date</div><div class="v">${esc(s.fields.date) || "—"}</div></div>
          </div>
        </div>`
    }
  };

  /* ---------------- DOM REFERENCES ---------------- */
  const previewPage = document.getElementById("preview-page");
  const templateGrid = document.getElementById("template-grid");
  const themePicker = document.getElementById("theme-picker");
  const form = document.getElementById("cover-form");
  const logoInput = document.getElementById("logo-input");
  const downloadBtn = document.getElementById("download-btn");
  const resetBtn = document.getElementById("reset-btn");
  const statusEl = document.getElementById("preview-status");
  const teachersList = document.getElementById("teachers-list");
  const addTeacherBtn = document.getElementById("add-teacher-btn");
  const tabbar = document.getElementById("tabbar");
  const layout = document.getElementById("layout");

  /* ---------------- RENDER PREVIEW ---------------- */
  function renderPreview() {
    const tpl = TEMPLATES[state.template];
    // ensure only the active theme class is present
    previewPage.className = "preview-page theme-" + state.theme;
    previewPage.innerHTML = tpl.render(state);
  }

  /* ---------------- BUILD TEMPLATE BUTTONS ---------------- */
  function buildTemplateButtons() {
    templateGrid.innerHTML = "";
    Object.keys(TEMPLATES).forEach((id) => {
      const btn = document.createElement("button");
      btn.className = "tpl-btn" + (id === state.template ? " active" : "");
      btn.dataset.template = id;
      btn.innerHTML = '<span class="tpl-thumb"></span><span>' + TEMPLATES[id].label + "</span>";
      btn.addEventListener("click", () => selectTemplate(id));
      templateGrid.appendChild(btn);
    });
  }

  /* ---------------- BUILD THEME CARDS ---------------- */
  function buildThemeCards() {
    themePicker.innerHTML = "";
    THEMES.forEach((t) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "theme-card " + t.cls + (t.id === state.theme ? " active" : "");
      card.dataset.theme = t.id;
      card.innerHTML = '<span class="tc-preview"></span><span class="tc-name">' + t.name + "</span>";
      card.addEventListener("click", () => selectTheme(t.id));
      themePicker.appendChild(card);
    });
  }

  /* ---------------- TEMPLATE SWITCH (fade) ---------------- */
  function selectTemplate(id) {
    if (id === state.template) return;
    state.template = id;
    templateGrid.querySelectorAll(".tpl-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.template === id);
    });
    previewPage.classList.add("switching");
    setTimeout(() => {
      renderPreview();
      previewPage.classList.remove("switching");
    }, 220);
  }

  /* ---------------- THEME SWITCH ---------------- */
  function selectTheme(themeId) {
    state.theme = themeId;
    themePicker.querySelectorAll(".theme-card").forEach((c) => {
      c.classList.toggle("active", c.dataset.theme === themeId);
    });
    renderPreview();
  }

  /* ---------------- TEACHERS UI ---------------- */
  function renderTeachers() {
    teachersList.innerHTML = "";
    state.teachers.forEach((t, i) => {
      const entry = document.createElement("div");
      entry.className = "teacher-entry";
      const canRemove = i > 0;
      entry.innerHTML =
        (canRemove ? '<button type="button" class="btn-remove-teacher" data-i="' + i + '" title="Remove">×</button>' : "") +
        '<input type="text" placeholder="Full Name" value="' + esc(t.name) + '" data-i="' + i + '" data-k="name" />' +
        '<div class="te-row">' +
          '<input type="text" placeholder="Designation" value="' + esc(t.designation) + '" data-i="' + i + '" data-k="designation" />' +
          '<input type="text" placeholder="Department" value="' + esc(t.department) + '" data-i="' + i + '" data-k="department" />' +
        "</div>";
      teachersList.appendChild(entry);
    });
  }

  // Live binding for teacher inputs
  teachersList.addEventListener("input", (e) => {
    const i = e.target.getAttribute("data-i");
    const k = e.target.getAttribute("data-k");
    if (i === null || !k) return;
    state.teachers[Number(i)][k] = e.target.value;
    renderPreview();
  });

  // Remove teacher
  teachersList.addEventListener("click", (e) => {
    const btn = e.target.closest(".btn-remove-teacher");
    if (!btn) return;
    const i = Number(btn.getAttribute("data-i"));
    state.teachers.splice(i, 1);
    renderTeachers();
    renderPreview();
  });

  // Add teacher
  addTeacherBtn.addEventListener("click", () => {
    state.teachers.push({ name: "", designation: "", department: "" });
    renderTeachers();
    renderPreview();
  });

  /* ---------------- FORM BINDING (live) ---------------- */
  form.addEventListener("input", (e) => {
    const field = e.target.getAttribute("data-field");
    if (field && field in state.fields) {
      state.fields[field] = e.target.value;
      renderPreview();
    }
  });

  /* ---------------- LOGO UPLOAD ---------------- */
  logoInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      state.logoDataUrl = reader.result;
      renderPreview();
    };
    reader.readAsDataURL(file);
  });

  /* ---------------- MOBILE TABS ---------------- */
  tabbar.addEventListener("click", (e) => {
    const tab = e.target.closest(".tab");
    if (!tab) return;
    const which = tab.dataset.tab;
    tabbar.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t === tab));
    layout.setAttribute("data-tab", which);
  });

  /* ---------------- RESET ---------------- */
  function resetAll() {
    FIELD_KEYS.forEach((k) => (state.fields[k] = ""));
    state.teachers = [{ name: "", designation: "", department: "" }];
    state.logoDataUrl = null;
    form.reset();
    logoInput.value = "";
    renderTeachers();
    renderPreview();
    flashStatus("Fields cleared");
  }
  resetBtn.addEventListener("click", resetAll);

  /* ---------------- STATUS HELPER ---------------- */
  let statusTimer = null;
  function flashStatus(msg) {
    statusEl.textContent = msg;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => (statusEl.textContent = ""), 1800);
  }

  /* ---------------- PDF GENERATION ---------------- */
  async function generatePDF() {
    flashStatus("Generating…");
    const { jsPDF } = window.jspdf;
    const canvas = await html2canvas(previewPage, {
      scale: 2, useCORS: true, backgroundColor: "#ffffff"
    });

    // Guard against zero/NaN dimensions (prevents "Invalid coordinates")
    const cw = Number.isFinite(canvas.width) && canvas.width > 0 ? canvas.width : 1;
    const ch = Number.isFinite(canvas.height) && canvas.height > 0 ? canvas.height : 1;

    const imgData = canvas.toDataURL("image/jpeg", 0.95);
    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();

    const imgRatio = cw / ch;            // safe: ch is guaranteed > 0
    const pageRatio = pageW / pageH;     // safe: pageH is 297
    let w = pageW, h = pageH;
    if (imgRatio > pageRatio) { h = pageW / imgRatio; } else { w = pageH * imgRatio; }
    const x = (pageW - w) / 2, y = (pageH - h) / 2;

    if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) {
      flashStatus("Export failed");
      return;
    }

    pdf.addImage(imgData, "JPEG", x, y, w, h);
    const base = (state.fields.docTitle || "Cover_Page").replace(/[^\w\-]+/g, "_").replace(/_+/g, "_").replace(/^_|_$/g, "");
    pdf.save((base || "Cover_Page") + ".pdf");
    flashStatus("Downloaded ✓");
  }
  downloadBtn.addEventListener("click", generatePDF);

  /* ---------------- INIT ---------------- */
  function init() {
    buildTemplateButtons();
    buildThemeCards();
    renderTeachers();
    renderPreview();
  }
  init();
})();