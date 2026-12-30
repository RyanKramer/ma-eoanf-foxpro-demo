(function () {
  const { modules, qrcap1, translationSamples, categoryMeta, batchWaves } = window.EOANF_DATA;

  function esc(str) {
    return String(str).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  function toPascal(prg) {
    return prg
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean)
      .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
      .join("");
  }

  function pseudoHash(str) {
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;
    for (let i = 0; i < str.length; i++) {
      h1 ^= str.charCodeAt(i);
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= str.charCodeAt(i) + i;
      h2 = Math.imul(h2, 0x85ebca6b);
    }
    const hex = ((h1 >>> 0).toString(16).padStart(8, "0") + (h2 >>> 0).toString(16).padStart(8, "0"));
    return hex.slice(0, 8) + "…" + hex.slice(8, 12);
  }

  // ---------- Tab switching ----------
  const tabBtns = Array.from(document.querySelectorAll('[role="tab"]'));
  const tabPanels = Array.from(document.querySelectorAll('[role="tabpanel"]'));

  function activateTab(tabId) {
    tabBtns.forEach((btn) => {
      const active = btn.id === tabId;
      btn.setAttribute("aria-selected", active ? "true" : "false");
      btn.classList.toggle("active", active);
    });
    tabPanels.forEach((panel) => {
      const active = panel.getAttribute("aria-labelledby") === tabId;
      panel.hidden = !active;
      panel.classList.toggle("active", active);
    });
  }

  tabBtns.forEach((btn) => btn.addEventListener("click", () => activateTab(btn.id)));
  document.querySelectorAll("[data-jump-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activateTab(btn.getAttribute("data-jump-tab"));
      document.querySelector(".workbench-section").scrollIntoView({ behavior: "smooth" });
    });
  });

  // ---------- Panel 1: 4-Module Side-by-Side Translation Switcher ----------
  let activeSampleKey = "QR86_26";
  function renderTranslationSample(key) {
    const s = translationSamples[key] || translationSamples.QR86_26;
    activeSampleKey = key;
    document.querySelectorAll("[data-sample]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-sample") === key);
    });
    document.getElementById("vfp-code-view").textContent = s.vfp;
    document.getElementById("csharp-code-view").textContent = s.csharp;
    document.getElementById("parity-source").innerHTML = "<code>" + esc(s.prg) + "</code> (" + esc(s.loc) + ")";
    document.getElementById("parity-rows").textContent = s.rows;
    document.getElementById("parity-hash").textContent = s.hash;
    document.getElementById("parity-trace").innerHTML = "Template <code>" + esc(s.template) + "</code> &middot; " + esc(s.tests);
    document.getElementById("parity-badge").textContent = "ILLUSTRATIVE PARITY DEMO";
    document.getElementById("vfp-title").textContent = s.prg;
    document.getElementById("vfp-sub").textContent = "(" + s.category + ")";
    document.getElementById("vfp-meta").textContent = s.legacyMeta;
    document.getElementById("cs-title").textContent = s.targetClass;
    document.getElementById("cs-meta").textContent = s.targetMeta;
  }

  document.querySelectorAll("[data-sample]").forEach((btn) => {
    btn.addEventListener("click", () => renderTranslationSample(btn.getAttribute("data-sample")));
  });
  renderTranslationSample("QR86_26");

  function runParityCheck() {
    activateTab("tab-parity");
    const s = translationSamples[activeSampleKey] || translationSamples.QR86_26;
    document.getElementById("parity-rows").textContent = s.rows + " — Simulated 0.00 Variance";
    document.getElementById("parity-hash").textContent = pseudoHash(s.prg + Date.now()) + " (demo)";
    document.getElementById("parity-badge").textContent = "ILLUSTRATIVE CHECK PASSED (" + new Date().toLocaleTimeString() + ")";
  }
  document.getElementById("btn-verify-parity").addEventListener("click", runParityCheck);
  document.getElementById("hero-run-parity").addEventListener("click", () => {
    runParityCheck();
    document.querySelector(".workbench-section").scrollIntoView({ behavior: "smooth" });
  });

  // ---------- 199-Module Inventory + Clickable Detail Drawer + AI Traceability ----------
  const catSel = document.getElementById("mod-cat");
  const cats = Array.from(new Set(modules.map((m) => m.category))).sort();
  cats.forEach((c) => {
    const opt = document.createElement("option");
    opt.value = c;
    opt.textContent = c + " (" + modules.filter((m) => m.category === c).length + ")";
    catSel.appendChild(opt);
  });

  function openModuleDrawer(modId) {
    const m = modules.find((x) => x.id === Number(modId));
    if (!m) return;
    const cm = categoryMeta[m.category] || {
      ns: "GeneralFiscal",
      tables: ["dbo.eoanf_stage", "dbo.eoanf_fact"],
      upstream: [],
      downstream: [],
      risk: "Standard VFP-to-.NET 10 translation with set-based SQL Server validation."
    };
    const clsName = toPascal(m.prg) + "Service";
    const ns = "MassGov.Eoanf.Migration." + cm.ns;
    const promptTpl = "EOANF-VFP2CS-" + cm.ns.toUpperCase().slice(0, 6) + "-v2.4";
    const testSuite = clsName.replace(/Service$/, "ParityTests.cs");
    const checksum = pseudoHash(m.prg + ":" + m.category + ":" + m.wave);
    const hasSample = Boolean(translationSamples[m.prg]);

    document.getElementById("mod-drawer-badge").textContent = "Attachment B #" + m.id + " · Wave " + m.wave + " · " + m.complexity;
    document.getElementById("mod-drawer-title").textContent = m.prg + ".PRG — " + m.category;
    document.getElementById("mod-drawer-body").innerHTML =
      '<div class="drawer-section">' +
        '<h4>Target .NET 10 Architecture (Proposed Design)</h4>' +
        '<dl class="drawer-kv">' +
          '<dt>Target C# Class</dt><dd><code>' + esc(ns + "." + clsName) + '</code></dd>' +
          '<dt>Planned Gate</dt><dd><span class="badge badge-blue">' + esc(m.status) + '</span></dd>' +
          '<dt>Execution Modes</dt><dd>Nightly EventBridge Batch (Wave ' + m.wave + ') + Standalone CLI / REST API</dd>' +
          '<dt>SQL Server Tables</dt><dd><div class="tag-list">' + cm.tables.map((t) => '<span class="tag-chip tbl">' + esc(t) + '</span>').join("") + '</div></dd>' +
        '</dl>' +
      '</div>' +
      '<div class="drawer-section">' +
        '<h4>Dependencies &amp; Complexity / Risk Notes</h4>' +
        '<dl class="drawer-kv">' +
          '<dt>Upstream Inputs</dt><dd>' + (cm.upstream.length ? '<div class="tag-list">' + cm.upstream.map((u) => '<span class="tag-chip up">' + esc(u) + '</span>').join("") + '</div>' : '<span class="muted">Tier 1 Source Ingestion (No upstream VFP modules)</span>') + '</dd>' +
          '<dt>Downstream Feeds</dt><dd>' + (cm.downstream.length ? '<div class="tag-list">' + cm.downstream.map((d) => '<span class="tag-chip down">' + esc(d) + '</span>').join("") + '</div>' : '<span class="muted">Terminal Reporting / Legislative Output</span>') + '</dd>' +
          '<dt>Risk &amp; Parity Note</dt><dd>' + esc(cm.risk) + '</dd>' +
        '</dl>' +
      '</div>' +
      '<div class="drawer-section">' +
        '<h4>GenAI Traceability Record (Illustrative Governance Template)</h4>' +
        '<dl class="drawer-kv">' +
          '<dt>Prompt Template</dt><dd><code>' + esc(promptTpl) + '</code> (Deterministic AST + SQL CTE rules)</dd>' +
          '<dt>Human Reviewer</dt><dd>Pending Engagement — Ryan Kramer (DynamicDuo LLC) + A&amp;F SME Sign-Off Gate</dd>' +
          '<dt>Unit &amp; Parity Suite</dt><dd><code>' + esc(testSuite) + '</code> (xUnit + 14-day parallel .DBF vs. SQL check)</dd>' +
          '<dt>Parity Checksum</dt><dd><code>sha256:' + esc(checksum) + '</code> <span class="muted">(illustrative demo hash)</span></dd>' +
        '</dl>' +
      '</div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
        (hasSample ? '<button type="button" class="btn btn-primary" id="drawer-load-sample">Load Side-by-Side VFP/C# Code</button>' : '') +
        '<button type="button" class="btn btn-secondary" id="drawer-view-dep">Inspect Category in Dependency Map &rarr;</button>' +
      '</div>';

    if (hasSample) {
      document.getElementById("drawer-load-sample").addEventListener("click", () => {
        renderTranslationSample(m.prg);
        closeModuleDrawer();
        document.getElementById("parity-result-banner").scrollIntoView({ behavior: "smooth" });
      });
    }
    document.getElementById("drawer-view-dep").addEventListener("click", () => {
      closeModuleDrawer();
      selectDepCategory(m.category);
      activateTab("tab-deps");
    });

    document.getElementById("mod-drawer-backdrop").hidden = false;
    document.getElementById("mod-drawer").hidden = false;
    document.getElementById("mod-drawer-close").focus();
  }

  function closeModuleDrawer() {
    document.getElementById("mod-drawer-backdrop").hidden = true;
    document.getElementById("mod-drawer").hidden = true;
  }
  document.getElementById("mod-drawer-close").addEventListener("click", closeModuleDrawer);
  document.getElementById("mod-drawer-backdrop").addEventListener("click", closeModuleDrawer);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeModuleDrawer();
      closeModal();
    }
  });

  let modPage = 1;
  const pageSize = 15;
  function getFilteredModules() {
    const q = document.getElementById("mod-search").value.trim().toLowerCase();
    const c = catSel.value;
    const w = document.getElementById("mod-wave").value;
    return modules.filter((m) => {
      if (c !== "ALL" && m.category !== c) return false;
      if (w !== "ALL" && String(m.wave) !== w) return false;
      if (q && !m.prg.toLowerCase().includes(q) && !m.category.toLowerCase().includes(q)) return false;
      return true;
    });
  }

  function renderModules() {
    const list = getFilteredModules();
    const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
    if (modPage > totalPages) modPage = totalPages;
    const slice = list.slice((modPage - 1) * pageSize, modPage * pageSize);

    document.getElementById("mod-count").textContent =
      "Showing " + list.length + " of " + modules.length + " Visual FoxPro modules (click any row for architecture & AI traceability)";
    document.getElementById("mod-page-info").textContent = "Page " + modPage + " of " + totalPages;
    document.getElementById("mod-prev").disabled = modPage <= 1;
    document.getElementById("mod-next").disabled = modPage >= totalPages;

    const tbody = document.getElementById("mod-table-body");
    tbody.innerHTML = slice.map((m) => {
      const cBadge = m.complexity === "Easy" ? "badge-slate" : m.complexity === "Medium" ? "badge-blue" : "badge-amber";
      const sBadge = m.status.includes("Parity Gate") ? "badge-blue" : "badge-slate";
      return `<tr class="mod-row" data-mod-id="${m.id}" tabindex="0">
        <td>${m.id}</td>
        <td><code>${esc(m.prg)}.PRG</code></td>
        <td>${esc(m.category)}</td>
        <td><span class="badge ${cBadge}">${esc(m.complexity)}</span></td>
        <td>Wave ${m.wave}</td>
        <td><span class="badge ${sBadge}">${esc(m.status)}</span></td>
        <td><button type="button" class="inspect-btn" data-inspect-mod="${m.id}">Inspect &rarr;</button></td>
      </tr>`;
    }).join("");

    tbody.querySelectorAll(".mod-row").forEach((row) => {
      row.addEventListener("click", () => openModuleDrawer(row.getAttribute("data-mod-id")));
      row.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openModuleDrawer(row.getAttribute("data-mod-id"));
        }
      });
    });
  }

  ["mod-search", "mod-cat", "mod-wave"].forEach((id) => {
    document.getElementById(id).addEventListener("input", () => { modPage = 1; renderModules(); });
    document.getElementById(id).addEventListener("change", () => { modPage = 1; renderModules(); });
  });
  document.getElementById("mod-prev").addEventListener("click", () => { if (modPage > 1) { modPage--; renderModules(); } });
  document.getElementById("mod-next").addEventListener("click", () => { modPage++; renderModules(); });
  renderModules();

  // ---------- Panel 2: On-Demand .NET 10 Execution Simulator + Scheduled Batch Runner ----------
  const execForm = document.getElementById("exec-form");
  execForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const mod = document.getElementById("exec-module").value;
    const mode = document.getElementById("exec-mode").value;
    const fy = document.getElementById("exec-fy").value;
    const dryRun = document.getElementById("exec-dryrun").checked;
    const ms = 142 + Math.floor(Math.random() * 190);

    document.getElementById("exec-latency").textContent = "Simulated in " + ms + " ms";
    const payload = {
      mode: "ILLUSTRATIVE_DEMO_RUN",
      timestamp: new Date().toISOString(),
      runtime: ".NET 10.0 LTS (Zero Proprietary Dependencies)",
      module: mod,
      invocation: mode === "api" ? "POST /api/v1/modules/" + mod + "/run" : mode === "cli" ? "eoanf-runner --module " + mod + " --fy " + fy : "EventBridge Scheduled Cron (02:00 EST)",
      database: "Amazon RDS for SQL Server (eoanf_fiscal_prod)",
      fiscalYear: fy,
      dryRunReconciliation: dryRun,
      rowsProcessed: mod === "QRCAP1" ? 5622 : 1840,
      vfpParityDelta: 0.00,
      sha256: pseudoHash(mod + fy + ms),
      status: "SIMULATED_SUCCESS"
    };
    document.getElementById("exec-output").textContent = JSON.stringify(payload, null, 2);
  });

  // Scheduled Batch Waves
  function renderBatchWaves() {
    const listEl = document.getElementById("batch-wave-list");
    if (!listEl || !batchWaves) return;
    listEl.innerHTML = batchWaves.map((w) =>
      '<div class="batch-item">' +
        '<div><h4>' + esc(w.label) + ' <span class="badge badge-slate">' + esc(w.cron) + '</span></h4>' +
        '<p>' + esc(w.categories) + '</p></div>' +
        '<button type="button" class="btn btn-sm btn-primary" data-run-batch="' + w.id + '">Simulate Batch Run</button>' +
      '</div>'
    ).join("");

    listEl.querySelectorAll("[data-run-batch]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const w = batchWaves.find((x) => x.id === btn.getAttribute("data-run-batch"));
        if (!w) return;
        const ts = new Date().toISOString().slice(11, 19);
        const totalMs = w.steps.reduce((s, st) => s + st.ms, 0);
        const totalRows = w.steps.reduce((s, st) => s + st.rows, 0);
        const lines = [
          "[" + ts + " EST] EVENTBRIDGE TRIGGER: " + w.label + " (" + w.cron + ")",
          "[" + ts + " EST] PRE-CHECK: Upstream SQL Server tables & VFP baseline snapshot verified (Illustrative Demo)",
          ...w.steps.map((st, idx) =>
            "[" + ts + " EST] STEP " + (idx + 1) + "/" + w.steps.length + " " + st.mod + ".cs — " + st.rows.toLocaleString() + " rows in " + st.ms + " ms | " + st.note + " (Delta: $0.00)"
          ),
          "[" + ts + " EST] BATCH COMPLETE: " + totalRows.toLocaleString() + " total rows reconciled in " + totalMs + " ms | Parity SHA-256: " + pseudoHash(w.id + ts)
        ];
        document.getElementById("batch-status").textContent = "Simulated " + w.label + " (" + totalMs + " ms)";
        document.getElementById("batch-log-output").textContent = lines.join("\n");
      });
    });
  }
  renderBatchWaves();

  // Panel 2: QRCAP1 Capital Budget table
  const capData = qrcap1.slice();
  const capDeptSel = document.getElementById("cap-dept");
  function refreshCapDepts() {
    const cur = capDeptSel.value;
    const depts = Array.from(new Set(capData.map((r) => r.dept))).sort();
    capDeptSel.innerHTML = '<option value="ALL">All Departments</option>' +
      depts.map((d) => `<option value="${d}">${d}</option>`).join("");
    capDeptSel.value = depts.includes(cur) ? cur : "ALL";
  }

  const fmt = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
  function renderCapTable() {
    const q = document.getElementById("cap-search").value.trim().toLowerCase();
    const d = capDeptSel.value;
    const filtered = capData.filter((r) => {
      if (d !== "ALL" && r.dept !== d) return false;
      if (q && !r.program.toLowerCase().includes(q) && !r.agency.toLowerCase().includes(q) && !r.desc.toLowerCase().includes(q)) return false;
      return true;
    });
    document.getElementById("cap-table-body").innerHTML = filtered.map((r) => {
      const pct = r.budget > 0 ? Math.min(100, Math.round((r.exptot / r.budget) * 100)) : 0;
      return `<tr>
        <td><code>${esc(r.program)}</code></td>
        <td><span class="badge badge-slate">${esc(r.dept)}</span></td>
        <td><strong>${esc(r.agency)}</strong><br><span style="color:#475569;font-size:0.8rem">${esc(r.desc)}</span></td>
        <td>${esc(r.category)}</td>
        <td class="num">${fmt.format(r.budget)}</td>
        <td class="num">${fmt.format(r.exptot)}</td>
        <td><span class="util-bar" aria-hidden="true"><span class="util-fill" style="width:${pct}%"></span></span><span class="mono-meta">${pct}%</span></td>
      </tr>`;
    }).join("");
  }
  refreshCapDepts();
  renderCapTable();
  document.getElementById("cap-search").addEventListener("input", renderCapTable);
  capDeptSel.addEventListener("change", renderCapTable);

  // CSV Export
  document.getElementById("btn-export-csv").addEventListener("click", () => {
    const rows = [["PROGRAM", "DEPT", "AGENCY", "DESCRIPTION", "CATEGORY", "BUDGET", "EXPTOT"]]
      .concat(capData.map((r) => [r.program, r.dept, r.agency, r.desc, r.category, r.budget, r.exptot]));
    const csv = rows.map((r) => r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "eoanf-qrcap1-migrated-export.csv";
    a.click();
  });

  // Modal for Capital Entry Validation
  const modal = document.getElementById("entry-modal");
  function openModal() { modal.hidden = false; document.getElementById("f-prog").focus(); }
  function closeModal() { modal.hidden = true; }
  document.getElementById("btn-open-entry-modal").addEventListener("click", openModal);
  document.getElementById("btn-close-modal").addEventListener("click", closeModal);
  document.getElementById("btn-cancel-modal").addEventListener("click", closeModal);
  document.getElementById("cap-entry-form").addEventListener("submit", (e) => {
    e.preventDefault();
    capData.unshift({
      program: document.getElementById("f-prog").value.trim().toUpperCase(),
      dept: document.getElementById("f-dept").value.trim().toUpperCase(),
      agency: document.getElementById("f-agency").value.trim(),
      desc: document.getElementById("f-desc").value.trim(),
      category: "Deferred Maintenance",
      budget: parseFloat(document.getElementById("f-budget").value) || 0,
      exptot: parseFloat(document.getElementById("f-exp").value) || 0
    });
    refreshCapDepts();
    renderCapTable();
    e.target.reset();
    closeModal();
  });

  // ---------- Panel 3: Wave selection & Rollback simulator ----------
  const waveCards = Array.from(document.querySelectorAll(".wave-card"));
  const rollbackOut = document.getElementById("rollback-status");
  waveCards.forEach((card) => {
    card.addEventListener("click", () => {
      waveCards.forEach((c) => c.classList.remove("active"));
      card.classList.add("active");
      const w = card.getAttribute("data-wave");
      rollbackOut.classList.remove("warn");
      rollbackOut.innerHTML = "<strong>Illustrative Wave " + w + " Gate Simulation: PLANNED PARALLEL RUN</strong> — Proposed cutover gate reconciles legacy VFP <code>.DBF</code> snapshots against Amazon RDS SQL Server with 0.00 target variance. A&amp;F retains instant rollback to VFP scheduler; 6-month warranty begins upon Wave " + w + " written acceptance.";
    });
  });
  document.getElementById("btn-sim-pass").addEventListener("click", () => {
    rollbackOut.classList.remove("warn");
    rollbackOut.innerHTML = "<strong>Illustrative Gate Simulation: CLEAN PARALLEL RUN CRITERIA MET</strong> — Target exit gate: 100% row-count, currency-total, and SHA-256 parity across 14 consecutive nightly runs prior to A&amp;F PM written acceptance (10-working-day SLA).";
  });
  document.getElementById("btn-sim-rollback").addEventListener("click", () => {
    rollbackOut.classList.add("warn");
    rollbackOut.innerHTML = "<strong>Illustrative Gate Simulation: VARIANCE DETECTED — INSTANT ROLLBACK</strong> — Simulated parity check flagged $0.04 rounding delta on <code>QR86_26</code> Level 3 rollup. Batch scheduler routes nightly run back to legacy VFP baseline with zero fiscal disruption while DynamicDuo LLC patches and re-runs xUnit regression suite.";
  });

  // ---------- Panel 5: 18-Category Interactive Dependency Map ----------
  let selectedDepCat = "Capital Queries";
  function selectDepCategory(catName) {
    selectedDepCat = catName;
    renderDepMap();
  }

  function renderDepMap() {
    const tiersEl = document.getElementById("dep-tiers");
    const inspEl = document.getElementById("dep-inspector");
    if (!tiersEl || !inspEl || !categoryMeta) return;

    const selMeta = categoryMeta[selectedDepCat] || { upstream: [], downstream: [], tables: [], risk: "", wave: 1, ns: "" };
    const tierNames = {
      1: "Tier 1 · Wave 1 Ingestion & Core",
      2: "Tier 2 · Wave 2 Web, EASI & FTE",
      3: "Tier 3 · Wave 3 Capital, MBA & Cash",
      4: "Tier 4 · Wave 4 Legislative & Queries"
    };

    tiersEl.innerHTML = [1, 2, 3, 4].map((t) => {
      const tierCats = Object.keys(categoryMeta).filter((k) => categoryMeta[k].tier === t);
      return '<div class="dep-tier">' +
        '<div class="dep-tier-head">' + tierNames[t] + '</div>' +
        tierCats.map((c) => {
          const count = modules.filter((m) => m.category === c).length;
          const cls = c === selectedDepCat ? "selected"
            : selMeta.upstream.includes(c) ? "upstream"
            : selMeta.downstream.includes(c) ? "downstream" : "";
          return '<button type="button" class="dep-node ' + cls + '" data-dep-cat="' + esc(c) + '">' +
            '<span>' + esc(c) + '</span><span class="dep-count">' + count + '</span></button>';
        }).join("") +
      '</div>';
    }).join("");

    tiersEl.querySelectorAll("[data-dep-cat]").forEach((b) => {
      b.addEventListener("click", () => selectDepCategory(b.getAttribute("data-dep-cat")));
    });

    const catMods = modules.filter((m) => m.category === selectedDepCat);
    inspEl.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">' +
        '<div><span class="badge badge-blue">Wave ' + selMeta.wave + ' · ' + catMods.length + ' Attachment B Modules</span>' +
        '<h3 style="margin:6px 0 4px">' + esc(selectedDepCat) + '</h3>' +
        '<p class="muted" style="margin:0">Namespace: <code>MassGov.Eoanf.Migration.' + esc(selMeta.ns) + '</code></p></div>' +
        '<button type="button" class="btn btn-primary" id="dep-filter-inv">Filter 199-Module Inventory to ' + esc(selectedDepCat) + ' &rarr;</button>' +
      '</div>' +
      '<div class="drawer-kv" style="margin-top:14px">' +
        '<dt>Upstream Inputs</dt><dd>' + (selMeta.upstream.length ? '<div class="tag-list">' + selMeta.upstream.map((u) => '<span class="tag-chip up">' + esc(u) + '</span>').join("") + '</div>' : '<span class="muted">Tier 1 Source Ingestion</span>') + '</dd>' +
        '<dt>Downstream Feeds</dt><dd>' + (selMeta.downstream.length ? '<div class="tag-list">' + selMeta.downstream.map((d) => '<span class="tag-chip down">' + esc(d) + '</span>').join("") + '</div>' : '<span class="muted">Terminal Reporting / Legislative Export</span>') + '</dd>' +
        '<dt>SQL Handoff Tables</dt><dd><div class="tag-list">' + selMeta.tables.map((t) => '<span class="tag-chip tbl">' + esc(t) + '</span>').join("") + '</div></dd>' +
        '<dt>Migration Risk Note</dt><dd>' + esc(selMeta.risk) + '</dd>' +
      '</div>';

    document.getElementById("dep-filter-inv").addEventListener("click", () => {
      catSel.value = selectedDepCat;
      modPage = 1;
      renderModules();
      activateTab("tab-parity");
      document.getElementById("mod-count").scrollIntoView({ behavior: "smooth" });
    });
  }
  renderDepMap();

  // Keyboard navigation (ArrowLeft/ArrowRight/Home/End) for WCAG 2.1 AA tablist
  const tabBtns = Array.from(document.querySelectorAll('[role="tablist"] [role="tab"]'));
  tabBtns.forEach((btn, idx) => {
    btn.addEventListener('keydown', (e) => {
      let next = null;
      if (e.key === 'ArrowRight') next = tabBtns[(idx + 1) % tabBtns.length];
      else if (e.key === 'ArrowLeft') next = tabBtns[(idx - 1 + tabBtns.length) % tabBtns.length];
      else if (e.key === 'Home') next = tabBtns[0];
      else if (e.key === 'End') next = tabBtns[tabBtns.length - 1];
      if (next) {
        e.preventDefault();
        next.click();
        next.focus();
      }
    });
  });

})();
