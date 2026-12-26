(function () {
  'use strict';

  // Replace with your deployed Cloudflare Worker endpoint URL
  const WORKER_URL = 'https://tbp-submit-worker.thebuilderprotocol.workers.dev';

  // ──────────────────────────────────────────
  // THEME TOGGLE (LIGHT / DARK)
  // ──────────────────────────────────────────
  const htmlEl = document.documentElement;
  const themeToggle = document.getElementById('themeToggle');
  const themeLabel = themeToggle ? themeToggle.querySelector('.theme-toggle__label') : null;

  function applyTheme(theme) {
    htmlEl.setAttribute('data-theme', theme);
    if (themeLabel) {
      themeLabel.textContent = theme === 'dark' ? 'LIGHT MODE' : 'DARK MODE';
    }
    try {
      localStorage.setItem('tbp_theme', theme);
    } catch (_) {}
  }

  try {
    const savedTheme = localStorage.getItem('tbp_theme');
    if (savedTheme === 'dark' || savedTheme === 'light') {
      applyTheme(savedTheme);
    }
  } catch (_) {}

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const current = htmlEl.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });
  }

  // ──────────────────────────────────────────
  // AI DISCLOSURE CUSTOM TOGGLE
  // ──────────────────────────────────────────
  const aiSelect = document.getElementById('aiDisclosureSelect');
  const aiCustomField = document.getElementById('aiCustomField');
  const aiCustomInput = document.getElementById('aiDisclosureCustom');

  if (aiSelect && aiCustomField) {
    aiSelect.addEventListener('change', () => {
      const isCustom = aiSelect.value === 'custom';
      aiCustomField.hidden = !isCustom;
      if (isCustom && aiCustomInput) aiCustomInput.focus();
    });
  }

  // ──────────────────────────────────────────
  // MARKDOWN EDITOR & LIVE PREVIEW
  // ──────────────────────────────────────────
  const bodyEl = document.getElementById('body');
  const previewEl = document.getElementById('markdownPreview');
  const wordCountEl = document.getElementById('wordCount');
  const editorTabs = document.querySelectorAll('.editor-tab');

  function updateWordCount() {
    if (!bodyEl || !wordCountEl) return;
    const words = bodyEl.value.trim().split(/\s+/).filter(Boolean).length;
    wordCountEl.textContent = `${words} ${words === 1 ? 'word' : 'words'}`;
  }

  if (bodyEl) {
    bodyEl.addEventListener('input', updateWordCount);
    bodyEl.addEventListener('keydown', function (e) {
      if (e.key === 'Tab') {
        e.preventDefault();
        const start = this.selectionStart;
        const end = this.selectionEnd;
        this.value = this.value.substring(0, start) + '  ' + this.value.substring(end);
        this.selectionStart = this.selectionEnd = start + 2;
      }
    });
  }

  editorTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const mode = tab.getAttribute('data-tab');
      editorTabs.forEach(t => {
        const active = t === tab;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', String(active));
      });

      if (mode === 'preview') {
        const raw = bodyEl ? bodyEl.value : '';
        if (previewEl) {
          previewEl.innerHTML = typeof window.marked !== 'undefined'
            ? window.marked.parse(raw || '*Nothing to preview yet.*')
            : raw.replace(/</g, '&lt;').replace(/\n/g, '<br>');
          previewEl.hidden = false;
        }
        if (bodyEl) bodyEl.hidden = true;
      } else {
        if (previewEl) previewEl.hidden = true;
        if (bodyEl) bodyEl.hidden = false;
      }
    });
  });

  // ──────────────────────────────────────────
  // FORM SUBMISSION
  // ──────────────────────────────────────────
  const form = document.getElementById('manuscriptForm');
  const submitBtn = document.getElementById('submitBtn');
  const formError = document.getElementById('formError');
  const confirmationScreen = document.getElementById('confirmationScreen');
  const confirmSlug = document.getElementById('confirmSlug');
  const confirmPrUrl = document.getElementById('confirmPrUrl');
  const confirmPrBtn = document.getElementById('confirmPrBtn');
  const submitAnotherBtn = document.getElementById('submitAnotherBtn');

  function showError(msg) {
    if (!formError) return;
    formError.textContent = msg;
    formError.hidden = false;
  }

  function clearError() {
    if (!formError) return;
    formError.textContent = '';
    formError.hidden = true;
  }

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearError();

      const title = document.getElementById('title').value.trim();
      const deck = document.getElementById('deck').value.trim();
      const channel = document.getElementById('channel').value;
      const format = document.getElementById('format').value;
      const tagsRaw = document.getElementById('tags').value;
      const tags = tagsRaw.split(',').map(t => t.trim()).filter(Boolean);

      const author = {
        name: document.getElementById('authorName').value.trim(),
        handle: document.getElementById('authorHandle').value.trim(),
        role: document.getElementById('authorRole').value.trim(),
        bio: document.getElementById('authorBio').value.trim(),
        github: document.getElementById('authorGithub').value.trim(),
        twitter: document.getElementById('authorTwitter').value.trim()
      };

      const license = document.getElementById('license').value.trim();
      const aiDisclosure = aiSelect.value === 'custom'
        ? (aiCustomInput ? aiCustomInput.value.trim() : '')
        : aiSelect.value;
      const body = bodyEl.value.trim();

      if (!title || !deck || !channel || !format || tags.length === 0 ||
          !author.name || !author.handle || !author.role || !author.bio ||
          !license || !aiDisclosure || !body) {
        showError('Please complete all required fields marked with * before submitting.');
        return;
      }

      if (WORKER_URL === '<YOUR_WORKER_URL>') {
        showError('Submission endpoint is not configured yet. Set WORKER_URL in script.js.');
        return;
      }

      const payload = {
        title,
        deck,
        channel,
        format,
        author,
        license,
        aiDisclosure,
        tags,
        body
      };

      submitBtn.disabled = true;
      submitBtn.textContent = 'Submitting Manuscript…';

      try {
        const res = await fetch(WORKER_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        const data = await res.json();
        if (!res.ok || !data.ok) {
          throw new Error(data.error || `Request failed with status ${res.status}`);
        }

        if (confirmSlug) confirmSlug.textContent = data.slug || '—';
        if (confirmPrUrl) {
          confirmPrUrl.textContent = data.prUrl || '—';
          confirmPrUrl.href = data.prUrl || '#';
        }
        if (confirmPrBtn) confirmPrBtn.href = data.prUrl || '#';

        form.hidden = true;
        if (confirmationScreen) confirmationScreen.hidden = false;
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) {
        showError(`Submission failed: ${err.message}`);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Submit Manuscript for Editorial Review →';
      }
    });
  }

  if (submitAnotherBtn) {
    submitAnotherBtn.addEventListener('click', () => {
      if (form) {
        form.reset();
        form.hidden = false;
      }
      if (confirmationScreen) confirmationScreen.hidden = true;
      if (aiCustomField) aiCustomField.hidden = true;
      updateWordCount();
      clearError();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
})();
