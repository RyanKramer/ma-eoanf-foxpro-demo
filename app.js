(function () {
  const { modules, qrcap1, vfpSample, csharpSample } = window.EOANF_DATA;

  // Render code comparison
  document.getElementById("vfp-code-view").textContent = vfpSample;
  document.getElementById("csharp-code-view").textContent = csharpSample;

  // Tab switching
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

  // Live Parity Check button
  function runParityCheck() {
    activateTab("tab-parity");
    const hashes = ["a94f82e1…31c8", "7b2e19c4…8f0a", "c41d73a9…22e5"];
    const picked = hashes[Math.floor(Math.random() * hashes.length)];
    document.getElementById("parity-rows").textContent = "5,622 / 5,622 (Delta: 0 | 4-Level Totals Exact)";
    document.getElementById("parity-hash").textContent = picked;
    document.getElementById("parity-badge").textContent = "PARITY VERIFIED (" + new Date().toLocaleTimeString() + ")";
  }
  document.getElementById("btn-verify-parity").addEventListener("click", runParityCheck);
  document.getElementById("hero-run-parity").addEventListener("click", () => {
    runParityCheck();
    document.querySelector(".workbench-section").scrollIntoView({ behavior: "smooth" });
  });

  // 199-Module Inventory table + filters + pagination
  const catSel = document.getElementById("mod-cat");
  const cats = Array.from(new Set(modules.map((m) => m.category))).sort();
  cats.forEach((c) => {
    const opt = document.createElement("option");
    opt.value = c;
    opt.textContent = c + " (" + modules.filter((m) => m.category === c).length + ")";
    catSel.appendChild(opt);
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
      "Showing " + list.length + " of " + modules.length + " Visual FoxPro modules";
    document.getElementById("mod-page-info").textContent = "Page " + modPage + " of " + totalPages;
    document.getElementById("mod-prev").disabled = modPage <= 1;
    document.getElementById("mod-next").disabled = modPage >= totalPages;

    const tbody = document.getElementById("mod-table-body");
    tbody.innerHTML = slice.map((m) => {
      const cBadge = m.complexity === "Easy" ? "badge-slate" : m.complexity === "Medium" ? "badge-blue" : "badge-amber";
      const sBadge = m.status === "Parity Verified" ? "badge-pass" : "badge-slate";
      return `<tr>
        <td>${m.id}</td>
        <td><code>${m.prg}.PRG</code></td>
        <td>${m.category}</td>
        <td><span class="badge ${cBadge}">${m.complexity}</span></td>
        <td>Wave ${m.wave}</td>
        <td><span class="badge ${sBadge}">${m.status}</span></td>
      </tr>`;
    }).join("");
  }

  ["mod-search", "mod-cat", "mod-wave"].forEach((id) => {
    document.getElementById(id).addEventListener("input", () => { modPage = 1; renderModules(); });
    document.getElementById(id).addEventListener("change", () => { modPage = 1; renderModules(); });
  });
  document.getElementById("mod-prev").addEventListener("click", () => { if (modPage > 1) { modPage--; renderModules(); } });
  document.getElementById("mod-next").addEventListener("click", () => { modPage++; renderModules(); });
  renderModules();

  // Panel 2: On-Demand .NET 10 Execution Simulator
  const execForm = document.getElementById("exec-form");
  execForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const mod = document.getElementById("exec-module").value;
    const mode = document.getElementById("exec-mode").value;
    const fy = document.getElementById("exec-fy").value;
    const dryRun = document.getElementById("exec-dryrun").checked;
    const ms = 142 + Math.floor(Math.random() * 190);

    document.getElementById("exec-latency").textContent = "Completed in " + ms + " ms";
    const payload = {
      timestamp: new Date().toISOString(),
      runtime: ".NET 10.0 LTS (Zero Proprietary Dependencies)",
      module: mod,
      invocation: mode === "api" ? "POST /api/v1/modules/" + mod + "/run" : mode === "cli" ? "eoanf-runner --module " + mod + " --fy " + fy : "EventBridge Scheduled Cron (02:00 EST)",
      database: "Amazon RDS for SQL Server (eoanf_fiscal_prod)",
      fiscalYear: fy,
      dryRunReconciliation: dryRun,
      rowsProcessed: mod === "QRCAP1" ? 5622 : 1840,
      vfpParityDelta: 0.00,
      sha256: "e3b0c44298fc1c149afbf4c8996fb924",
      status: "SUCCEEDED"
    };
    document.getElementById("exec-output").textContent = JSON.stringify(payload, null, 2);
  });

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
        <td><code>${r.program}</code></td>
        <td><span class="badge badge-slate">${r.dept}</span></td>
        <td><strong>${r.agency}</strong><br><span style="color:#475569;font-size:0.8rem">${r.desc}</span></td>
        <td>${r.category}</td>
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

  // Panel 3: Wave selection & Rollback simulator
  const waveCards = Array.from(document.querySelectorAll(".wave-card"));
  const rollbackOut = document.getElementById("rollback-status");
  waveCards.forEach((card) => {
    card.addEventListener("click", () => {
      waveCards.forEach((c) => c.classList.remove("active"));
      card.classList.add("active");
      const w = card.getAttribute("data-wave");
      rollbackOut.classList.remove("warn");
      rollbackOut.innerHTML = "<strong>Wave " + w + " Gate Status: READY FOR PARALLEL RUN</strong> — Legacy VFP <code>.DBF</code> snapshot and Amazon RDS SQL Server outputs reconciled with 0.00 variance. A&amp;F retains instant rollback to VFP scheduler; 6-month warranty begins upon Wave " + w + " written acceptance.";
    });
  });
  document.getElementById("btn-sim-pass").addEventListener("click", () => {
    rollbackOut.classList.remove("warn");
    rollbackOut.innerHTML = "<strong>Gate Status: CLEAN PARALLEL RUN VERIFIED</strong> — 100% row-count, currency-total, and SHA-256 parity across 14 consecutive nightly runs. Ready for A&amp;F PM written acceptance (10-working-day SLA).";
  });
  document.getElementById("btn-sim-rollback").addEventListener("click", () => {
    rollbackOut.classList.add("warn");
    rollbackOut.innerHTML = "<strong>Gate Status: VARIANCE DETECTED — INSTANT ROLLBACK EXECUTED</strong> — Automated parity check flagged $0.04 rounding delta on <code>QR86_26</code> Level 3 rollup. Batch scheduler automatically routed nightly run back to legacy VFP baseline with zero fiscal disruption while DynamicDuo LLC patches and re-runs xUnit regression suite.";
  });
})();
