/* ==========================================================
   PRP Organisation Panel — Logic
   ========================================================== */

(() => {
  "use strict";

  /* ---------------- DATA ---------------- */

  const ORGS = {
    mrpd: { name: "Mission Row Police Department", short: "MRPD", color: "blue" },
    sahp: { name: "San Andreas Highway Patrol",    short: "SAHP", color: "amber" },
    gov:  { name: "Government",                     short: "GOV",  color: "grey" },
    fib:  { name: "Federal Investigation Bureau",   short: "FIB",  color: "red" },
  };

  const ACCENT_MAP = {
    blue:  "--blue",
    amber: "--amber",
    grey:  "--grey",
    red:   "--red",
  };

  const TEMPLATES = {
    einstellung: {
      title: "Vorlage — Einstellung",
      seal: "NEU",
      fields: [
        { id: "name", label: "Name", placeholder: "z.B. Franz Miller" },
        { id: "id", label: "ID", placeholder: "z.B. 12345", mono: true },
        { id: "dn", label: "DN", placeholder: "z.B. (DN - 01)", mono: true },
        { id: "rang", label: "Rang", placeholder: "z.B. 27 | Chief of Staff" },
        { id: "discord", label: "Discord", placeholder: "z.B. @Name", atHelper: true },
        { id: "ga", label: "GA", type: "radio", options: ["Ja", "Nein"] },
        { id: "eingestellt", label: "Eingestellt am", type: "date" },
        { id: "eingetragen", label: "Eingetragen von", placeholder: "z.B. (DN - 07) Thomas Miller | 32456", atHelper: true },
      ],
      buildLines: (v) => [
        line("Name", v.name),
        line("ID", v.id),
        line("DN", v.dn),
        line("Rang", v.rang),
        line("Discord", v.discord),
        line("GA", v.ga),
        line("Eingestellt am", formatDate(v.eingestellt)),
        line("Eingetragen von", v.eingetragen),
      ],
    },
    kuendigung: {
      title: "Vorlage — Kündigung",
      seal: "END",
      fields: [
        { id: "name", label: "Name", placeholder: "z.B. Franz Miller" },
        { id: "id", label: "ID", placeholder: "z.B. 12345", mono: true },
        { id: "dn", label: "DN", placeholder: "z.B. (DN - 01)", mono: true },
        { id: "rang", label: "Rang", placeholder: "z.B. 27 | Chief of Staff" },
        { id: "dfunk", label: "D-Funk", placeholder: "z.B. @Name", atHelper: true },
        { id: "blIntern", label: "Blacklist Intern", placeholder: "z.B. 10 Tage" },
        { id: "blGlobal", label: "Blacklist Global", placeholder: "z.B. 30 Tage" },
        { id: "entlassen", label: "Entlassen am", type: "date" },
        { id: "eingetragen", label: "Eingetragen von", placeholder: "z.B. (DN - 07) Thomas Miller | 32456", atHelper: true },
      ],
      buildLines: (v) => [
        line("Name", v.name),
        line("ID", v.id),
        line("DN", v.dn),
        line("Rang", v.rang),
        line("D-Funk", v.dfunk),
        line("Blacklist Intern", v.blIntern),
        line("Blacklist Global", v.blGlobal),
        line("Entlassen am", formatDate(v.entlassen)),
        line("Eingetragen von", v.eingetragen),
      ],
    },
    aenderung: {
      title: "Vorlage — Änderungen",
      seal: "ÄND",
      fields: [
        { id: "name", label: "Name", placeholder: "z.B. Franz Muni" },
        { id: "id", label: "ID", placeholder: "z.B. 121212", mono: true },
        { id: "alterRang", label: "Alter Rang", placeholder: "z.B. 10 | Section Chief" },
        { id: "neuerRang", label: "Neuer Rang", placeholder: "z.B. 27 | Chief of Staff" },
        { id: "dfunk", label: "D-Funk", placeholder: "z.B. @Name", atHelper: true },
        { id: "grund", label: "Grund", placeholder: "z.B. Beförderung / Fehler", type: "textarea" },
        { id: "eingetragen", label: "Eingetragen von", placeholder: "z.B. (DN - 07) Thomas Miller | 32456", atHelper: true },
      ],
      buildLines: (v) => [
        line("Name", v.name),
        line("ID", v.id),
        line("Alter Rang", v.alterRang),
        line("Neuer Rang", v.neuerRang),
        line("D-Funk", v.dfunk),
        line("Grund", v.grund),
        line("Eingetragen von", v.eingetragen),
      ],
    },
    event: {
      title: "Vorlage — Event Protokoll",
      seal: "EVT",
      isEvent: true,
      fields: [
        { id: "eventName", label: "Event Name", placeholder: "z.B. Streifenfahrt Süd" },
        { id: "el", label: "EL (Einsatzleiter)", placeholder: "z.B. Franz Miller", atHelper: true },
        { id: "vhf", label: "VHF", placeholder: "z.B. Thomas Miller", atHelper: true },
        { id: "status", label: "Status", type: "radio", options: ["Gewonnen", "Verloren"] },
      ],
      buildHeader: (v) => `## Event Name: ${val(v.eventName)}`,
      buildLines: (v) => [
        line("EL", v.el),
        line("VHF", v.vhf),
        "",
        "**Status**",
        val(v.status),
        "",
        "**Event Teilnehmer**",
        "",
        ...(v.participants && v.participants.length
          ? v.participants.map((p) => `- ${p}`)
          : ["- —"]),
      ],
    },
  };

  const STORAGE_KEY = "prp_org_panel_history_v1";
  const LAST_ENTERED_KEY = "prp_org_panel_last_eingetragen_v1";
  const DRAFT_KEY = "prp_org_panel_draft_v1";

  /* ---------------- STATE ---------------- */

  let state = {
    org: null,
    tpl: "einstellung",
    values: {},
  };

  let history = loadHistory();

  /* ---------------- HELPERS ---------------- */

  function val(v) {
    return v && String(v).trim().length ? v : "—";
  }

  // Baut eine komplette, fett formatierte Zeile: **Label: Wert**
  function line(label, value) {
    return `**${label}:** **${val(value)}**`;
  }

  function formatDate(iso) {
    if (!iso) return "";
    const [y, m, d] = iso.split("-");
    if (!y || !m || !d) return iso;
    return `${d}.${m}.${y}`;
  }

  function todayISO() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function loadHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveHistoryToStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch (e) { /* storage unavailable */ }
  }

  function showToast(message, type = "default") {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.className = "toast show " + type;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      toast.className = "toast " + type;
    }, 2400);
  }

  /* ---------------- DOM REFS ---------------- */

  const el = {
    orgList: document.getElementById("orgList"),
    tplList: document.getElementById("tplList"),
    form: document.getElementById("dataForm"),
    formTitle: document.getElementById("formTitle"),
    formOrgHint: document.getElementById("formOrgHint"),
    docCard: document.getElementById("docCard"),
    docSeal: document.getElementById("docSeal"),
    docOrg: document.getElementById("docOrg"),
    docType: document.getElementById("docType"),
    docBody: document.getElementById("docBody"),
    copyBtn: document.getElementById("copyBtn"),
    saveBtn: document.getElementById("saveBtn"),
    resetBtn: document.getElementById("resetBtn"),
    historyList: document.getElementById("historyList"),
    historyEmpty: document.getElementById("historyEmpty"),
    historySearch: document.getElementById("historySearch"),
    clearHistoryBtn: document.getElementById("clearHistoryBtn"),
    exportBtn: document.getElementById("exportBtn"),
    entryCount: document.getElementById("entryCount"),
    clock: document.getElementById("clock"),
    progressFill: document.getElementById("progressFill"),
    progressLabel: document.getElementById("progressLabel"),
    statsChips: document.getElementById("statsChips"),
  };

  /* ---------------- RENDER: FORM ---------------- */

  function renderForm() {
    const tpl = TEMPLATES[state.tpl];
    el.formTitle.textContent = tpl.title;
    el.form.innerHTML = "";

    tpl.fields.forEach((f) => {
      const wrap = document.createElement("div");
      wrap.className = "field";

      if (f.type === "radio") {
        const label = document.createElement("label");
        label.textContent = f.label;
        wrap.appendChild(label);

        const row = document.createElement("div");
        row.className = "radio-row";
        f.options.forEach((opt) => {
          const id = `radio-${f.id}-${opt}`;
          const input = document.createElement("input");
          input.type = "radio";
          input.name = f.id;
          input.id = id;
          input.value = opt;
          if (state.values[f.id] === opt) input.checked = true;
          input.addEventListener("change", onFieldChange);

          const lbl = document.createElement("label");
          lbl.setAttribute("for", id);
          lbl.textContent = opt;

          row.appendChild(input);
          row.appendChild(lbl);
        });
        wrap.appendChild(row);

      } else if (f.type === "textarea") {
        const label = document.createElement("label");
        label.textContent = f.label;
        wrap.appendChild(label);

        const textarea = document.createElement("textarea");
        textarea.rows = 2;
        textarea.placeholder = f.placeholder || "";
        textarea.id = f.id;
        textarea.value = state.values[f.id] || "";
        textarea.addEventListener("input", onFieldChange);
        wrap.appendChild(textarea);

      } else if (f.type === "date") {
        const label = document.createElement("label");
        label.textContent = f.label;
        wrap.appendChild(label);

        const input = document.createElement("input");
        input.type = "date";
        input.id = f.id;
        input.value = state.values[f.id] || "";
        input.addEventListener("input", onFieldChange);
        wrap.appendChild(input);

        const todayBtn = document.createElement("button");
        todayBtn.type = "button";
        todayBtn.className = "today-btn";
        todayBtn.textContent = "Heute einsetzen";
        todayBtn.addEventListener("click", () => {
          input.value = todayISO();
          state.values[f.id] = input.value;
          updatePreview();
          updateProgress();
          saveDraft();
        });
        wrap.appendChild(todayBtn);

      } else {
        const label = document.createElement("label");
        label.textContent = f.label;
        if (f.atHelper) {
          const hint = document.createElement("small");
          hint.textContent = f.id === "discord" || f.id === "dfunk" ? " · Discord-Tag" : " · @ optional";
          label.appendChild(hint);
        }
        wrap.appendChild(label);

        if (f.atHelper) {
          const group = document.createElement("div");
          group.className = "input-group";

          const input = document.createElement("input");
          input.type = "text";
          input.id = f.id;
          input.placeholder = f.placeholder || "";
          if (f.mono) input.classList.add("mono");
          input.value = state.values[f.id] || "";
          input.addEventListener("input", onFieldChange);

          const atBtn = document.createElement("button");
          atBtn.type = "button";
          atBtn.className = "at-btn";
          atBtn.textContent = "@";
          atBtn.title = "Discord-Tag einfügen";
          atBtn.addEventListener("click", () => {
            let v = input.value.trim();
            if (!v.startsWith("@")) v = "@" + v;
            input.value = v;
            state.values[f.id] = v;
            input.focus();
            input.setSelectionRange(v.length, v.length);
            updatePreview();
            updateProgress();
            saveDraft();
          });

          group.appendChild(input);
          group.appendChild(atBtn);
          wrap.appendChild(group);
        } else {
          const input = document.createElement("input");
          input.type = "text";
          input.id = f.id;
          input.placeholder = f.placeholder || "";
          if (f.mono) input.classList.add("mono");
          input.value = state.values[f.id] || "";
          input.addEventListener("input", onFieldChange);
          wrap.appendChild(input);
        }
      }

      el.form.appendChild(wrap);
    });

    if (tpl.isEvent) {
      renderParticipants();
    }

    // Autofill "Eingetragen von" from last used value if empty
    if (!state.values.eingetragen) {
      const last = localStorage.getItem(LAST_ENTERED_KEY);
      if (last) {
        state.values.eingetragen = last;
        const field = document.getElementById("eingetragen");
        if (field) field.value = last;
      }
    }

    updatePreview();
    updateProgress();
  }

  /* ---------------- EVENT: TEILNEHMER ---------------- */

  function renderParticipants() {
    if (!Array.isArray(state.values.participants)) {
      state.values.participants = [""];
    }

    const wrap = document.createElement("div");
    wrap.className = "field field--participants";

    const label = document.createElement("label");
    label.textContent = "Event Teilnehmer";
    const hint = document.createElement("small");
    hint.textContent = ` · ${state.values.participants.filter((p) => p && p.trim()).length} eingetragen`;
    label.appendChild(hint);
    wrap.appendChild(label);

    const list = document.createElement("div");
    list.className = "participant-list";

    state.values.participants.forEach((p, idx) => {
      const row = document.createElement("div");
      row.className = "participant-row";

      const dash = document.createElement("span");
      dash.className = "participant-row__dash";
      dash.textContent = "–";
      row.appendChild(dash);

      const input = document.createElement("input");
      input.type = "text";
      input.placeholder = `Teilnehmer ${idx + 1} — Name / DN`;
      input.value = p;
      input.addEventListener("input", (e) => {
        state.values.participants[idx] = e.target.value;
        updatePreview();
        saveDraft();
        updateParticipantCount();
      });
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          addParticipantRow();
        }
      });
      row.appendChild(input);

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "participant-row__remove";
      removeBtn.textContent = "✕";
      removeBtn.title = "Teilnehmer entfernen";
      removeBtn.addEventListener("click", () => {
        state.values.participants.splice(idx, 1);
        if (!state.values.participants.length) state.values.participants = [""];
        renderParticipants();
        updatePreview();
        saveDraft();
      });
      row.appendChild(removeBtn);

      list.appendChild(row);
    });

    wrap.appendChild(list);

    const btnRow = document.createElement("div");
    btnRow.className = "participant-actions";

    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "btn btn--ghost";
    addBtn.textContent = "＋ Teilnehmer hinzufügen";
    addBtn.addEventListener("click", addParticipantRow);
    btnRow.appendChild(addBtn);

    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "btn btn--ghost";
    clearBtn.textContent = "🗑 Liste leeren";
    clearBtn.addEventListener("click", () => {
      state.values.participants = [""];
      renderParticipants();
      updatePreview();
      saveDraft();
    });
    btnRow.appendChild(clearBtn);

    wrap.appendChild(btnRow);

    // replace existing participants block if present, else append
    const existing = el.form.querySelector(".field--participants");
    if (existing) {
      existing.replaceWith(wrap);
    } else {
      el.form.appendChild(wrap);
    }

    // refocus last input if it was just added
    if (renderParticipants._focusLast) {
      const rows = wrap.querySelectorAll(".participant-row input");
      if (rows.length) rows[rows.length - 1].focus();
      renderParticipants._focusLast = false;
    }
  }

  function addParticipantRow() {
    state.values.participants.push("");
    renderParticipants._focusLast = true;
    renderParticipants();
  }

  function updateParticipantCount() {
    const hint = el.form.querySelector(".field--participants label small");
    if (hint) {
      hint.textContent = ` · ${state.values.participants.filter((p) => p && p.trim()).length} eingetragen`;
    }
  }

  function onFieldChange(e) {
    state.values[e.target.id || e.target.name] = e.target.value;
    updatePreview();
    updateProgress();
    saveDraft();
  }

  function updateProgress() {
    const tpl = TEMPLATES[state.tpl];
    const total = tpl.fields.length + (tpl.isEvent ? 1 : 0);
    let filled = tpl.fields.filter((f) => {
      const v = state.values[f.id];
      return v && String(v).trim().length;
    }).length;
    if (tpl.isEvent) {
      const hasParticipants = Array.isArray(state.values.participants) &&
        state.values.participants.some((p) => p && p.trim());
      if (hasParticipants) filled += 1;
    }
    const pct = total ? Math.round((filled / total) * 100) : 0;
    el.progressFill.style.width = pct + "%";
    el.progressLabel.textContent = `${filled}/${total} Felder ausgefüllt`;
  }

  function saveDraft() {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({
        org: state.org, tpl: state.tpl, values: state.values,
      }));
    } catch (e) { /* ignore */ }
  }

  function loadDraft() {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  /* ---------------- RENDER: PREVIEW ---------------- */

  function updatePreview() {
    const tpl = TEMPLATES[state.tpl];
    const org = state.org ? ORGS[state.org] : null;

    el.docSeal.textContent = tpl.seal;
    el.docOrg.textContent = org ? org.name : "Keine Organisation gewählt";
    el.docType.textContent = tpl.title;

    const lines = tpl.buildLines(state.values);
    const headerLine = org ? `**${org.name}**` : "";
    const eventHeader = tpl.isEvent ? tpl.buildHeader(state.values) : "";

    const fullLines = [
      ...(headerLine ? [headerLine] : []),
      ...(eventHeader ? [eventHeader, ""] : []),
      ...lines,
    ];

    el.docBody.textContent = fullLines.join("\n");

    if (org) {
      const varName = ACCENT_MAP[org.color];
      document.documentElement.style.setProperty("--accent", `var(${varName})`);
    } else {
      document.documentElement.style.setProperty("--accent", "var(--gold)");
    }
  }

  function getFullText() {
    return el.docBody.textContent;
  }

  function hasMinimumData() {
    return state.org && Object.values(state.values).some((v) => v && String(v).trim().length);
  }

  /* ---------------- ORG / TEMPLATE SWITCHING ---------------- */

  function selectOrg(orgKey) {
    state.org = orgKey;
    [...el.orgList.children].forEach((b) =>
      b.classList.toggle("active", b.dataset.org === orgKey)
    );
    el.formOrgHint.textContent = ORGS[orgKey].name;
    updatePreview();
    saveDraft();
  }

  function selectTemplate(tplKey) {
    state.tpl = tplKey;
    state.values = {};
    [...el.tplList.children].forEach((b) =>
      b.classList.toggle("active", b.dataset.tpl === tplKey)
    );
    renderForm();
  }

  el.orgList.addEventListener("click", (e) => {
    const btn = e.target.closest(".org-btn");
    if (!btn) return;
    selectOrg(btn.dataset.org);
  });

  el.tplList.addEventListener("click", (e) => {
    const btn = e.target.closest(".tpl-btn");
    if (!btn) return;
    selectTemplate(btn.dataset.tpl);
  });

  /* ---------------- ACTIONS ---------------- */

  el.copyBtn.addEventListener("click", copyToClipboard);
  el.saveBtn.addEventListener("click", saveEntry);
  el.resetBtn.addEventListener("click", resetForm);

  async function copyToClipboard() {
    const text = getFullText();
    try {
      await navigator.clipboard.writeText(text);
      showToast("✅ In Zwischenablage kopiert", "success");
    } catch (e) {
      // fallback
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        showToast("✅ In Zwischenablage kopiert", "success");
      } catch (err) {
        showToast("⚠ Kopieren fehlgeschlagen", "error");
      }
      document.body.removeChild(ta);
    }
  }

  function saveEntry() {
    if (!state.org) {
      showToast("⚠ Bitte zuerst eine Organisation wählen", "error");
      return;
    }
    if (!hasMinimumData()) {
      showToast("⚠ Bitte mindestens ein Feld ausfüllen", "error");
      return;
    }

    if (state.values.eingetragen) {
      localStorage.setItem(LAST_ENTERED_KEY, state.values.eingetragen);
    }

    const entry = {
      id: Date.now(),
      org: state.org,
      tpl: state.tpl,
      values: { ...state.values },
      text: getFullText(),
      createdAt: new Date().toISOString(),
    };
    history.unshift(entry);
    saveHistoryToStorage();
    renderHistory();
    localStorage.removeItem(DRAFT_KEY);
    showToast("💾 Eintrag gespeichert", "success");
  }

  function resetForm() {
    state.values = {};
    renderForm();
    localStorage.removeItem(DRAFT_KEY);
    showToast("🗑 Formular zurückgesetzt");
  }

  /* ---------------- HISTORY ---------------- */

  function renderStats() {
    el.statsChips.innerHTML = "";
    if (!history.length) return;
    Object.keys(ORGS).forEach((key) => {
      const count = history.filter((h) => h.org === key).length;
      if (!count) return;
      const chip = document.createElement("span");
      chip.className = "stats-chip";
      const dot = document.createElement("span");
      dot.className = "stats-chip__dot";
      dot.style.background = `var(--${ORGS[key].color})`;
      chip.appendChild(dot);
      chip.append(`${ORGS[key].short} ${count}`);
      el.statsChips.appendChild(chip);
    });
  }

  function renderHistory(filter = "") {
    el.entryCount.textContent = history.length;
    renderStats();

    const filtered = history.filter((h) => {
      if (!filter) return true;
      const hay = `${h.values.name || ""} ${h.values.eventName || ""} ${h.values.id || ""} ${ORGS[h.org].short}`.toLowerCase();
      return hay.includes(filter.toLowerCase());
    });

    el.historyList.innerHTML = "";

    if (!filtered.length) {
      const p = document.createElement("p");
      p.className = "history-empty";
      p.textContent = history.length
        ? "Keine Treffer für diese Suche."
        : "Noch keine gespeicherten Einträge.";
      el.historyList.appendChild(p);
      return;
    }

    filtered.forEach((h) => {
      const item = document.createElement("div");
      item.className = "history-item";

      const top = document.createElement("div");
      top.className = "history-item__top";

      const name = document.createElement("span");
      name.className = "history-item__name";
      name.textContent = h.values.name || h.values.eventName || "Unbenannt";

      const tag = document.createElement("span");
      tag.className = "history-item__tag";
      tag.textContent = `${ORGS[h.org].short} · ${templateShort(h.tpl)}`;

      top.appendChild(name);
      top.appendChild(tag);

      const meta = document.createElement("div");
      meta.className = "history-item__meta";
      const d = new Date(h.createdAt);
      meta.textContent = `${d.toLocaleDateString("de-DE")} ${d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}`;

      const actions = document.createElement("div");
      actions.className = "history-item__actions";

      const copyItemBtn = document.createElement("button");
      copyItemBtn.textContent = "📋";
      copyItemBtn.title = "Diesen Eintrag kopieren";
      copyItemBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        try {
          await navigator.clipboard.writeText(h.text);
          showToast("✅ Eintrag kopiert", "success");
        } catch (err) {
          showToast("⚠ Kopieren fehlgeschlagen", "error");
        }
      });

      const del = document.createElement("button");
      del.className = "history-item__del";
      del.textContent = "✕";
      del.title = "Eintrag löschen";
      del.addEventListener("click", (e) => {
        e.stopPropagation();
        history = history.filter((x) => x.id !== h.id);
        saveHistoryToStorage();
        renderHistory(el.historySearch.value);
      });

      actions.appendChild(copyItemBtn);
      actions.appendChild(del);

      item.appendChild(top);
      item.appendChild(meta);
      item.appendChild(actions);

      item.addEventListener("click", () => loadFromHistory(h));

      el.historyList.appendChild(item);
    });
  }

  function templateShort(tpl) {
    return { einstellung: "Einst.", kuendigung: "Künd.", aenderung: "Änd.", event: "Event" }[tpl] || tpl;
  }

  function loadFromHistory(entry) {
    selectOrg(entry.org);
    state.tpl = entry.tpl;
    state.values = { ...entry.values };
    [...el.tplList.children].forEach((b) =>
      b.classList.toggle("active", b.dataset.tpl === entry.tpl)
    );
    renderForm();
    showToast("↺ Eintrag geladen");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  el.historySearch.addEventListener("input", (e) => renderHistory(e.target.value));

  el.clearHistoryBtn.addEventListener("click", () => {
    if (!history.length) return;
    if (confirm("Gesamten Verlauf wirklich löschen? Dies kann nicht rückgängig gemacht werden.")) {
      history = [];
      saveHistoryToStorage();
      renderHistory();
      showToast("🗑 Verlauf geleert");
    }
  });

  el.exportBtn.addEventListener("click", () => {
    if (!history.length) {
      showToast("⚠ Verlauf ist leer", "error");
      return;
    }
    const content = history
      .map((h) => {
        const d = new Date(h.createdAt);
        return `# ${ORGS[h.org].name} — ${TEMPLATES[h.tpl].title} (${d.toLocaleString("de-DE")})\n${h.text}\n`;
      })
      .join("\n" + "-".repeat(50) + "\n\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `prp-organisation-verlauf-${todayISO()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("⬇ Verlauf exportiert", "success");
  });

  /* ---------------- CLOCK ---------------- */

  function tickClock() {
    const now = new Date();
    el.clock.textContent = now.toLocaleTimeString("de-DE");
  }
  tickClock();
  setInterval(tickClock, 1000);

  /* ---------------- KEYBOARD SHORTCUTS ---------------- */

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      copyToClipboard();
    }
  });

  /* ---------------- INIT ---------------- */

  function init() {
    const draft = loadDraft();
    renderHistory();

    if (draft && (draft.org || Object.keys(draft.values || {}).length)) {
      state.tpl = draft.tpl || "einstellung";
      state.values = draft.values || {};
      [...el.tplList.children].forEach((b) =>
        b.classList.toggle("active", b.dataset.tpl === state.tpl)
      );
      renderForm();
      if (draft.org) selectOrg(draft.org);
      showToast("↺ Entwurf wiederhergestellt");
    } else {
      selectTemplate("einstellung");
    }
    updateProgress();
  }

  init();

})();