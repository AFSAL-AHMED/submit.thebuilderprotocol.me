/* ═══════════════════════════════════════════════════════════════
   THE BUILDER PROTOCOL — SHIPPED 2026 EXPRESS PAYLOAD MATRIX
   Runtime Engine, Hybrid Dropzone & Supabase Integration v3.1
   ═══════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  // ──────────────────────────────────────────
  // SUPABASE CONFIGURATION
  // Replace these two values with your Supabase Project URL & Anon Key
  // ──────────────────────────────────────────
  const SUPABASE_URL = 'https://pembsmaebrjwktxnsjqx.supabase.co/rest/v1/';
  const SUPABASE_ANON_KEY = 'sb_publishable_1gNWu3Z063RLE4jxNGDmiQ_EsXz1K9c';
  const SUPABASE_BUCKET = 'manuscripts';
  const SUPABASE_TABLE = 'yearbook_submissions';

  const isSupabaseConfigured =
    SUPABASE_URL !== 'YOUR_SUPABASE_PROJECT_URL' &&
    SUPABASE_ANON_KEY !== 'YOUR_SUPABASE_ANON_KEY' &&
    SUPABASE_URL.startsWith('https://') &&
    typeof window.supabase !== 'undefined';

  const supabaseClient = isSupabaseConfigured
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

  const dbConnectionStatus = document.getElementById('dbConnectionStatus');
  if (dbConnectionStatus) {
    dbConnectionStatus.textContent = supabaseClient
      ? 'SUPABASE_LIVE'
      : 'LOCAL_SANDBOX (ADD KEYS)';
    dbConnectionStatus.style.color = supabaseClient ? 'var(--success)' : 'var(--warning)';
  }

  // ──────────────────────────────────────────
  // SYSTEM CLOCK & SESSION INITIALIZATION
  // ──────────────────────────────────────────
  const clockEl = document.getElementById('sysClock');
  const sessionEl = document.getElementById('sysSession');

  function updateClock() {
    const now = new Date();
    const h = String(now.getHours()).padStart(2, '0');
    const m = String(now.getMinutes()).padStart(2, '0');
    const s = String(now.getSeconds()).padStart(2, '0');
    if (clockEl) clockEl.textContent = `${h}:${m}:${s}`;
  }
  updateClock();
  setInterval(updateClock, 1000);

  function generateSessionId() {
    const chars = 'ABCDEF0123456789';
    let id = 'SES_';
    for (let i = 0; i < 8; i++) {
      id += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return id;
  }
  if (sessionEl) sessionEl.textContent = generateSessionId();

  // ──────────────────────────────────────────
  // VIEW SWITCHER CONTROLLER
  // ──────────────────────────────────────────
  window.switchView = function (viewName) {
    document.querySelectorAll('.view-panel').forEach(panel => {
      panel.classList.remove('active');
    });
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.classList.remove('active');
    });

    const targetPanel = document.getElementById(`view-${viewName}`);
    if (targetPanel) targetPanel.classList.add('active');

    const targetBtn = document.querySelector(`.nav-btn[data-view="${viewName}"]`);
    if (targetBtn) targetBtn.classList.add('active');

    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (viewName === 'desk') {
      loadDeskSubmissions();
    }
  };

  // ──────────────────────────────────────────
  // DOM REFERENCES — 7 EXPRESS INPUTS + CONSENT
  // ──────────────────────────────────────────
  const authorName = document.getElementById('authorName');
  const authorEmail = document.getElementById('authorEmail');
  const authorAffiliation = document.getElementById('authorAffiliation');
  const profileUrl = document.getElementById('profileUrl');
  const projectTitle = document.getElementById('projectTitle');
  const repoOrDemoUrl = document.getElementById('repoOrDemoUrl');
  const payloadSummary = document.getElementById('payloadSummary');
  const checkIsbnConsent = document.getElementById('checkIsbnConsent');

  const fileDropzone = document.getElementById('fileDropzone');
  const payloadFileInput = document.getElementById('payloadFileInput');
  const dropzonePrompt = document.getElementById('dropzonePrompt');
  const selectedFileBar = document.getElementById('selectedFileBar');
  const selectedFileName = document.getElementById('selectedFileName');
  const selectedFileSize = document.getElementById('selectedFileSize');
  const removeFileBtn = document.getElementById('removeFileBtn');
  const dropzoneError = document.getElementById('dropzoneError');

  const charCounter = document.getElementById('charCounter');
  const footerWordCount = document.getElementById('footerWordCount');
  const submitBtn = document.getElementById('submitBtn');
  const compilerStatusValue = document.getElementById('compilerStatusValue');
  const compilerHash = document.getElementById('compilerHash');
  const protocolStatus = document.getElementById('protocolStatus');
  const footerStatus = document.getElementById('footerStatus');
  const steps = document.querySelectorAll('.step');

  let selectedFile = null;
  const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB
  const ALLOWED_EXTENSIONS = ['.pdf', '.docx', '.md'];

  // ──────────────────────────────────────────
  // FILE DROPZONE & VALIDATION
  // ──────────────────────────────────────────
  function formatFileSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function showDropzoneError(msg) {
    if (!dropzoneError) return;
    dropzoneError.textContent = `[ERROR] ${msg}`;
    dropzoneError.style.display = 'block';
  }

  function clearDropzoneError() {
    if (!dropzoneError) return;
    dropzoneError.textContent = '';
    dropzoneError.style.display = 'none';
  }

  function handleSelectedFile(file) {
    clearDropzoneError();
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const hasValidExt = ALLOWED_EXTENSIONS.some(ext => lowerName.endsWith(ext));

    if (!hasValidExt) {
      showDropzoneError('UNSUPPORTED FORMAT. ONLY .PDF, .DOCX, OR .MD FILES ARE ACCEPTED.');
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      showDropzoneError(`FILE EXCEEDS 15 MB LIMIT (${formatFileSize(file.size)}).`);
      return;
    }

    selectedFile = file;
    if (selectedFileName) selectedFileName.textContent = file.name;
    if (selectedFileSize) selectedFileSize.textContent = `(${formatFileSize(file.size)})`;
    if (dropzonePrompt) dropzonePrompt.style.display = 'none';
    if (selectedFileBar) selectedFileBar.style.display = 'flex';

    validateProtocol();
  }

  function clearSelectedFile(e) {
    if (e) e.stopPropagation();
    selectedFile = null;
    if (payloadFileInput) payloadFileInput.value = '';
    if (dropzonePrompt) dropzonePrompt.style.display = 'flex';
    if (selectedFileBar) selectedFileBar.style.display = 'none';
    clearDropzoneError();
    validateProtocol();
  }

  if (fileDropzone && payloadFileInput) {
    fileDropzone.addEventListener('click', (e) => {
      if (e.target === removeFileBtn || (removeFileBtn && removeFileBtn.contains(e.target))) return;
      payloadFileInput.click();
    });

    fileDropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        payloadFileInput.click();
      }
    });

    payloadFileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) {
        handleSelectedFile(e.target.files[0]);
      }
    });

    fileDropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      fileDropzone.classList.add('dropzone--dragover');
    });

    fileDropzone.addEventListener('dragleave', () => {
      fileDropzone.classList.remove('dropzone--dragover');
    });

    fileDropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      fileDropzone.classList.remove('dropzone--dragover');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleSelectedFile(e.dataTransfer.files[0]);
      }
    });
  }

  if (removeFileBtn) {
    removeFileBtn.addEventListener('click', clearSelectedFile);
  }

  // ──────────────────────────────────────────
  // WORD COUNTER & TAB INDENT
  // ──────────────────────────────────────────
  function updateCounters() {
    if (!payloadSummary) return;
    const text = payloadSummary.value;
    const words = text.trim().split(/\s+/).filter(w => w.length > 0).length;

    if (charCounter) {
      charCounter.textContent = `WORDS: ${words} (RECOMMENDED: 150–800 WORDS)`;
      charCounter.classList.toggle('char-counter--valid', words >= 150 || selectedFile !== null);
    }

    if (footerWordCount) {
      footerWordCount.textContent = `SUMMARY: ${words} WORDS`;
    }
  }

  if (payloadSummary) {
    payloadSummary.addEventListener('input', updateCounters);
    payloadSummary.addEventListener('keydown', function (e) {
      if (e.key === 'Tab') {
        e.preventDefault();
        const start = this.selectionStart;
        const end = this.selectionEnd;
        this.value = this.value.substring(0, start) + '  ' + this.value.substring(end);
        this.selectionStart = this.selectionEnd = start + 2;
        this.dispatchEvent(new Event('input'));
      }
    });
  }

  // ──────────────────────────────────────────
  // EXPRESS PROTOCOL VALIDATION
  // ──────────────────────────────────────────
  function isValidUrl(val) {
    try {
      const u = new URL(val.trim());
      return u.protocol === 'http:' || u.protocol === 'https:';
    } catch {
      return false;
    }
  }

  function isValidEmail(val) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
  }

  function validateProtocol() {
    const s1 =
      authorName && authorName.value.trim().length > 0 &&
      authorEmail && isValidEmail(authorEmail.value) &&
      authorAffiliation && authorAffiliation.value.trim().length > 0 &&
      profileUrl && isValidUrl(profileUrl.value);

    const s2 =
      projectTitle && projectTitle.value.trim().length > 0 &&
      repoOrDemoUrl && isValidUrl(repoOrDemoUrl.value);

    const hasText = payloadSummary && payloadSummary.value.trim().length > 0;
    const s3 = hasText || selectedFile !== null;

    const s4 = checkIsbnConsent && checkIsbnConsent.checked;

    const s5 = s1 && s2 && s3 && s4;

    const stages = [s1, s2, s3, s4, s5];

    steps.forEach((step, i) => {
      step.classList.remove('step--active', 'step--complete');
      if (stages[i]) step.classList.add('step--complete');
    });

    const firstIncomplete = stages.indexOf(false);
    if (firstIncomplete >= 0 && firstIncomplete < steps.length) {
      steps[firstIncomplete].classList.add('step--active');
    }

    const completedCount = stages.filter(Boolean).length;
    if (protocolStatus) protocolStatus.textContent = `${completedCount}/5 COMPLETE`;

    if (submitBtn) submitBtn.disabled = !s5;

    if (compilerStatusValue) {
      if (s5) {
        compilerStatusValue.textContent = 'ALL 7 INPUTS + CONSENT VERIFIED — READY TO COMMIT';
        compilerStatusValue.className = 'action-compiler__status-value status--ready';
      } else {
        const missing = [];
        if (!s1) missing.push('AUTHOR_RECORD');
        if (!s2) missing.push('PROJECT_&_URL');
        if (!s3) missing.push('SUMMARY_OR_FILE');
        if (!s4) missing.push('CONSENT');
        compilerStatusValue.textContent = `AWAITING: ${missing.join(' • ')}`;
        compilerStatusValue.className = 'action-compiler__status-value';
      }
    }

    updateCounters();
  }

  document.querySelectorAll('#submissionForm input, #submissionForm textarea').forEach(el => {
    el.addEventListener('input', validateProtocol);
    el.addEventListener('change', validateProtocol);
  });
  validateProtocol();

  // ──────────────────────────────────────────
  // CRYPTOGRAPHIC TX_HASH & SUPABASE COMMIT
  // ──────────────────────────────────────────
  function generateTxHash() {
    const chars = '0123456789abcdef';
    let hash = '0x';
    for (let i = 0; i < 64; i++) {
      hash += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return hash;
  }

  if (submitBtn) {
    submitBtn.addEventListener('click', async function () {
      if (this.disabled) return;

      const txHash = generateTxHash();
      submitBtn.textContent = '[ TRANSMITTING TO SUPABASE // GENERATING TX_HASH... ]';
      submitBtn.disabled = true;
      if (compilerStatusValue) {
        compilerStatusValue.textContent = 'UPLOADING PAYLOAD & WRITING RECORD...';
        compilerStatusValue.className = 'action-compiler__status-value';
      }

      let uploadedFilePath = null;

      try {
        // 1. Upload file to Supabase Storage if attached & Supabase is configured
        if (supabaseClient && selectedFile) {
          const safeName = selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
          const storagePath = `${txHash}/${safeName}`;
          const { error: uploadError } = await supabaseClient.storage
            .from(SUPABASE_BUCKET)
            .upload(storagePath, selectedFile, {
              cacheControl: '3600',
              upsert: false
            });

          if (uploadError) throw uploadError;
          uploadedFilePath = storagePath;
        }

        const record = {
          tx_hash: txHash,
          stream: 'ISBN_YEARBOOK_2026',
          author_name: authorName.value.trim(),
          email_addr: authorEmail.value.trim(),
          affiliation: authorAffiliation.value.trim(),
          profile_url: profileUrl.value.trim(),
          project_title: projectTitle.value.trim(),
          repo_or_demo_url: repoOrDemoUrl.value.trim(),
          payload_summary: payloadSummary.value.trim() || null,
          file_name: selectedFile ? selectedFile.name : null,
          file_size: selectedFile ? selectedFile.size : null,
          file_path: uploadedFilePath,
          consent_accepted: true,
          status: 'Received',
          created_at: new Date().toISOString()
        };

        // 2. Insert into Supabase PostgreSQL table
        if (supabaseClient) {
          const { error: insertError } = await supabaseClient
            .from(SUPABASE_TABLE)
            .insert([record]);

          if (insertError) throw insertError;
        }

        // 3. Mirror to localStorage for instant Editorial Desk visibility
        saveLocalSubmission(record);

        // 4. Success UI
        submitBtn.textContent = '[ YEARBOOK PAYLOAD COMMITTED // TX_HASH GENERATED ]';
        submitBtn.classList.add('btn--success');
        if (compilerStatusValue) {
          compilerStatusValue.textContent = supabaseClient
            ? 'COMMITTED TO SUPABASE — QUEUED FOR SHIPPED 2026'
            : 'COMMITTED TO LOCAL SANDBOX — QUEUED FOR SHIPPED 2026';
          compilerStatusValue.className = 'action-compiler__status-value status--ready';
        }
        if (compilerHash) compilerHash.textContent = `TX_HASH: ${txHash}`;
        if (footerStatus) footerStatus.textContent = `LAST TX: ${txHash.substring(0, 14)}... // SHIPPED 2026`;

        steps[4].classList.remove('step--active');
        steps[4].classList.add('step--complete');

        setTimeout(() => {
          alert(
            `SHIPPED 2026 PAYLOAD COMMITTED!\n\n` +
            `Project: ${record.project_title}\n` +
            `Author: ${record.author_name} (${record.affiliation})\n` +
            `TX_HASH:\n${txHash}\n\n` +
            `Save this TX_HASH for your records. Acceptance notices will be sent to ${record.email_addr}.`
          );
        }, 200);
      } catch (err) {
        console.error('Submission failed:', err);
        submitBtn.textContent = '[ COMMIT YEARBOOK PAYLOAD // GENERATE TX_HASH → ]';
        submitBtn.disabled = false;
        if (compilerStatusValue) {
          compilerStatusValue.textContent = `TRANSMISSION ERROR: ${err.message || 'CHECK SUPABASE CONFIG'}`;
          compilerStatusValue.className = 'action-compiler__status-value';
          compilerStatusValue.style.color = 'var(--error)';
        }
      }
    });
  }

  // ──────────────────────────────────────────
  // EDITORIAL DESK (SUPABASE + LOCAL FALLBACK)
  // ──────────────────────────────────────────
  const LOCAL_STORAGE_KEY = 'tbp_shipped_2026_submissions';
  let cachedDeskSubmissions = [];

  function getLocalSubmissions() {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveLocalSubmission(record) {
    const list = getLocalSubmissions();
    list.unshift(record);
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(list));
    } catch (e) {
      console.warn('LocalStorage save failed:', e);
    }
  }

  async function loadDeskSubmissions() {
    if (supabaseClient) {
      try {
        const { data, error } = await supabaseClient
          .from(SUPABASE_TABLE)
          .select('*')
          .order('created_at', { ascending: false });

        if (!error && data) {
          cachedDeskSubmissions = data;
          renderDeskTable(cachedDeskSubmissions);
          return;
        }
      } catch (e) {
        console.warn('Supabase fetch failed, falling back to localStorage:', e);
      }
    }

    cachedDeskSubmissions = getLocalSubmissions();
    renderDeskTable(cachedDeskSubmissions);
  }

  function updateDeskStats(list) {
    const statTotal = document.getElementById('statTotal');
    const statReview = document.getElementById('statReview');
    const statRevision = document.getElementById('statRevision');
    const statAccepted = document.getElementById('statAccepted');

    if (statTotal) statTotal.textContent = list.length;
    if (statReview) statReview.textContent = list.filter(s => s.status === 'Received' || s.status === 'Under Review').length;
    if (statRevision) statRevision.textContent = list.filter(s => s.status === 'Revision').length;
    if (statAccepted) statAccepted.textContent = list.filter(s => s.status === 'Accepted' || s.status === 'Scheduled').length;
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderDeskTable(items) {
    const tbody = document.getElementById('deskTableBody');
    if (!tbody) return;

    const data = items || cachedDeskSubmissions;
    updateDeskStats(cachedDeskSubmissions);
    tbody.innerHTML = '';

    if (data.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:24px; color:var(--fg-muted);">NO SUBMISSIONS FOUND IN QUEUE. SUBMIT VIA [02_EXPRESS_MATRIX].</td></tr>`;
      return;
    }

    data.forEach((sub, index) => {
      const tr = document.createElement('tr');
      const shortHash = sub.tx_hash ? `${sub.tx_hash.substring(0, 12)}...` : 'TX_NULL';
      const statusClass = sub.status ? sub.status.toLowerCase().replace(/\s+/g, '-') : 'received';
      const payloadType = sub.file_name
        ? `FILE: ${escapeHtml(sub.file_name)}`
        : `TEXT (${sub.payload_summary ? sub.payload_summary.split(/\s+/).length : 0}w)`;

      tr.innerHTML = `
        <td style="font-family:var(--font-mono); color:var(--highlight); cursor:pointer;" onclick="inspectSubmission(${index})">${shortHash}</td>
        <td><strong>${escapeHtml(sub.project_title)}</strong></td>
        <td>${escapeHtml(sub.author_name)}<br><small style="color:var(--fg-muted)">${escapeHtml(sub.affiliation)}</small></td>
        <td><a href="${escapeHtml(sub.repo_or_demo_url)}" target="_blank" rel="noopener" style="color:var(--highlight);">[OPEN_LINK]</a></td>
        <td>${payloadType}</td>
        <td><span class="status-tag status-tag--${statusClass}">${escapeHtml(sub.status)}</span></td>
        <td><button class="toolbar-btn" onclick="inspectSubmission(${index})">INSPECT</button></td>
      `;
      tbody.appendChild(tr);
    });
  }

  window.filterDeskTable = function () {
    const search = (document.getElementById('deskSearchInput').value || '').toLowerCase();
    const status = document.getElementById('deskStatusFilter').value;

    const filtered = cachedDeskSubmissions.filter(item => {
      const matchSearch =
        (item.project_title && item.project_title.toLowerCase().includes(search)) ||
        (item.author_name && item.author_name.toLowerCase().includes(search)) ||
        (item.affiliation && item.affiliation.toLowerCase().includes(search)) ||
        (item.tx_hash && item.tx_hash.toLowerCase().includes(search));
      const matchStatus = status === 'ALL' || item.status === status;
      return matchSearch && matchStatus;
    });

    renderDeskTable(filtered);
  };

  window.inspectSubmission = function (index) {
    const item = cachedDeskSubmissions[index];
    if (!item) return;

    const drawer = document.getElementById('inspectorDrawer');
    const inspectTitle = document.getElementById('inspectTitle');
    const inspectBody = document.getElementById('inspectBody');

    if (drawer && inspectTitle && inspectBody) {
      inspectTitle.textContent = `[PAYLOAD_INSPECTOR // ${item.tx_hash ? item.tx_hash.substring(0, 18) : 'PENDING'}...]`;
      inspectBody.innerHTML = `
        <div style="margin-bottom:12px;">
          <h3 style="color:var(--accent); font-size:16px;">${escapeHtml(item.project_title)}</h3>
          <p style="color:var(--fg-dim); font-size:12px;">Author: ${escapeHtml(item.author_name)} (${escapeHtml(item.email_addr)}) │ ${escapeHtml(item.affiliation)} │ Status: <strong>${escapeHtml(item.status)}</strong></p>
        </div>
        <div style="margin-bottom:12px;">
          <strong>EDITORIAL ACTIONS:</strong>
          <button class="toolbar-btn" onclick="updateItemStatus('${item.tx_hash}', 'Under Review')">MARK REVIEW</button>
          <button class="toolbar-btn" onclick="updateItemStatus('${item.tx_hash}', 'Revision')">REQUEST REVISION</button>
          <button class="toolbar-btn" onclick="updateItemStatus('${item.tx_hash}', 'Accepted')">ACCEPT</button>
          <button class="toolbar-btn" onclick="updateItemStatus('${item.tx_hash}', 'Scheduled')">SCHEDULE</button>
        </div>
        <pre><code>${escapeHtml(JSON.stringify(item, null, 2))}</code></pre>
      `;
      drawer.classList.add('active');
    }
  };

  window.updateItemStatus = async function (txHash, newStatus) {
    if (supabaseClient) {
      await supabaseClient
        .from(SUPABASE_TABLE)
        .update({ status: newStatus })
        .eq('tx_hash', txHash);
    }

    const localList = getLocalSubmissions();
    const localTarget = localList.find(s => s.tx_hash === txHash);
    if (localTarget) {
      localTarget.status = newStatus;
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(localList));
    }

    const cachedTarget = cachedDeskSubmissions.find(s => s.tx_hash === txHash);
    if (cachedTarget) cachedTarget.status = newStatus;

    renderDeskTable(cachedDeskSubmissions);
    const idx = cachedDeskSubmissions.findIndex(s => s.tx_hash === txHash);
    if (idx >= 0) inspectSubmission(idx);
  };

  window.closeInspector = function () {
    const drawer = document.getElementById('inspectorDrawer');
    if (drawer) drawer.classList.remove('active');
  };

  window.exportSubmissionsJSON = function () {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(cachedDeskSubmissions, null, 2));
    const a = document.createElement('a');
    a.setAttribute('href', dataStr);
    a.setAttribute('download', `shipped_2026_submissions_${Date.now()}.json`);
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  loadDeskSubmissions();

})();
