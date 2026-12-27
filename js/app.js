/* Orquestador Principal — LUTFIA · Santuario Fractal (Zero-XSS, Offline-First, Resiliente) */
(function (window, document) {
  'use strict';

  const Data = window.LupyData;
  const Storage = window.LupyStorage;
  const AudioMod = window.LupyAudio;
  const Speech = window.LupySpeech;
  const Fractals = window.LupyFractals;
  const CardExport = window.LupyCardExport;

  const KEYS = {
    favs: 'lupy_favorites_v1',
    notes: 'lupy_notes_v1',
    deliveries: 'lupy_deliveries_v1',
    prefs: 'lupy_prefs_v1'
  };

  const state = {
    view: 'santuario',
    moodId: 'ruta',
    fractalId: 'shader_kaleido',
    dailyVerseIdx: 0,
    readerIdx: 0,
    favFilterOnly: false,
    sparkIdx: 0,
    hugIdx: 0,
    oracle: { t: 0, a: 0, l: 0 },
    favorites: [],
    notes: [],
    deliveries: { date: Data.getTodayKey(), count: 0, goal: 120 },
    prefs: { highContrast: false, frameStyle: 'gold', activePhotoId: null },
    photos: [],
    tracks: [],
    cardFormat: '9:16',
    cardVerse: null,
    cardCanvas: null,
    cardDataUrl: null,
    cardRenderToken: 0,
    isSeekingTrack: false,
    breathDuration: 60,
    breathRunning: false,
    breathTimer: null,
    breathRemaining: 60,
    breathElapsed: 0,
    breathLastPhase: '',
    activeRecognition: null,
    lastAiPrompt: '',
    lastFocusedEl: null,
    deferredInstallPrompt: null,
    toastTimer: null,
    pendingUndoReset: null
  };

  const $ = (id) => document.getElementById(id);

  function showToast(msg, ms, actionLabel, onAction) {
    const el = $('toast');
    const txt = $('toastText');
    const btn = $('toastAction');
    if (!el || !txt || !btn) return;
    txt.textContent = msg;
    if (actionLabel && typeof onAction === 'function') {
      btn.textContent = actionLabel;
      btn.classList.remove('hidden');
      btn.onclick = () => {
        btn.classList.add('hidden');
        el.classList.add('hidden');
        onAction();
      };
    } else {
      btn.classList.add('hidden');
      btn.onclick = null;
    }
    el.classList.remove('hidden');
    if (state.toastTimer) window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => {
      el.classList.add('hidden');
      btn.classList.add('hidden');
    }, ms || 2800);
  }

  function formatTime(sec) {
    if (!isFinite(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function ensureDeliveryDate() {
    const today = Data.getTodayKey();
    if (state.deliveries.date !== today) {
      state.deliveries = {
        date: today,
        count: 0,
        goal: Math.max(1, Math.min(500, Number(state.deliveries.goal) || 120))
      };
      Storage.setJSON(KEYS.deliveries, state.deliveries);
      return true;
    }
    return false;
  }

  function saveStateOrWarn(key, value) {
    const ok = Storage.setJSON(key, value);
    if (!ok) {
      showToast('Espacio lleno en este dispositivo: los cambios se mantendrán solo en esta sesión.', 3800);
    }
    return ok;
  }

  function stopActiveDictation() {
    if (state.activeRecognition) {
      try { state.activeRecognition.abort(); } catch (_err) { /* noop */ }
      state.activeRecognition = null;
    }
    const btn = $('btnDictateNote');
    if (btn) btn.textContent = 'Dictar por voz';
  }

  function openModal(modalId, triggerEl) {
    state.lastFocusedEl = triggerEl || document.activeElement;
    const modal = $(modalId);
    if (!modal) return;
    modal.classList.remove('hidden');
    const firstFocusable = modal.querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    if (firstFocusable) {
      window.setTimeout(() => firstFocusable.focus(), 40);
    }
  }

  function closeModal(modalId) {
    const modal = $(modalId);
    if (!modal || modal.classList.contains('hidden')) return;
    modal.classList.add('hidden');
    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === 'function') {
      try { state.lastFocusedEl.focus(); } catch (_err) { /* noop */ }
      state.lastFocusedEl = null;
    }
  }

  function applyMoodTheme(moodId, alsoChangeFractalAndAudio) {
    const mood = Data.getMoodById(moodId);
    state.moodId = mood.id;
    document.documentElement.style.setProperty('--accent', mood.accent);
    document.documentElement.style.setProperty('--accent-soft', mood.accentSoft);
    Fractals.setPalette(mood);

    if (alsoChangeFractalAndAudio) {
      selectFractal(mood.fractal);
      AudioMod.setSoundscape(mood.soundscape);
      syncSoundscapeButtons();
    }
    syncMoodButtons();
    $('dailyMoodBadge').textContent = mood.label;
    $('moodTagline').textContent = mood.tagline;
  }

  function selectFractal(fractalId) {
    const info = Data.getFractalById(fractalId);
    state.fractalId = info.id;
    Fractals.setMode(info.id);
    $('activeFractalName').textContent = info.name;
    $('activeFractalMath').textContent = info.math;
    const isGl = (info.id === 'shader_kaleido' || info.id === 'shader_nebula');
    $('rendererBadge').textContent = isGl
      ? (Fractals.isWebGLActive() ? 'GPU WebGL' : 'Canvas2D HD')
      : 'Geometría 2D';
    document.querySelectorAll('.fractal-chip').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.fractal === info.id);
    });
  }

  function switchView(viewId) {
    if (state.view === 'emprende' && viewId !== 'emprende') {
      stopActiveDictation();
    }
    state.view = viewId;
    document.querySelectorAll('.view').forEach((sec) => {
      sec.classList.toggle('hidden', sec.id !== `view-${viewId}`);
      sec.classList.toggle('active', sec.id === `view-${viewId}`);
    });
    document.querySelectorAll('[data-view]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === viewId);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function getActivePhoto() {
    if (!state.photos.length) return null;
    if (state.prefs.activePhotoId) {
      const found = state.photos.find((p) => p.id === state.prefs.activePhotoId);
      if (found) return found;
    }
    return state.photos[0];
  }

  function renderHeroPhoto() {
    const photo = getActivePhoto();
    const wrap = $('heroPhotoMedallion');
    const ring = wrap.querySelector('.medallion-ring');
    const chk = $('chkCardIncludePhoto');

    if (!photo) {
      wrap.classList.add('hidden');
      chk.checked = false;
      chk.disabled = true;
      return;
    }

    $('heroPhotoImg').src = photo.dataUrl || photo.src;
    $('heroPhotoTitle').textContent = photo.title || 'Recuerdo especial';
    ring.classList.remove('frame-gold', 'frame-lotus', 'frame-star');
    ring.classList.add(`frame-${state.prefs.frameStyle || 'gold'}`);
    wrap.classList.remove('hidden');
    chk.disabled = false;
  }

  function renderLetterInto(container) {
    container.textContent = '';
    const sal = document.createElement('p');
    sal.className = 'letter-salutation';
    sal.textContent = Data.LETTER.salutation;
    container.appendChild(sal);

    Data.LETTER.paragraphs.forEach((txt) => {
      const p = document.createElement('p');
      p.textContent = txt;
      container.appendChild(p);
    });

    const close = document.createElement('p');
    close.className = 'letter-signature';
    close.textContent = `${Data.LETTER.closing} ${Data.LETTER.signature}`;
    container.appendChild(close);
  }

  function getLetterSpeechText() {
    return [Data.LETTER.salutation].concat(Data.LETTER.paragraphs, [Data.LETTER.closing, Data.LETTER.signature]).join(' ');
  }

  function renderFractalChips() {
    const container = $('fractalSelector');
    container.textContent = '';
    Data.FRACTALS.forEach((f) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fractal-chip';
      btn.dataset.fractal = f.id;
      btn.appendChild(document.createTextNode(f.name));
      const sub = document.createElement('small');
      sub.textContent = f.subtitle;
      btn.appendChild(sub);
      btn.addEventListener('click', () => {
        selectFractal(f.id);
        Fractals.burstAt(window.innerWidth * 0.5, window.innerHeight * 0.42, 16, false);
        AudioMod.playChime(0.55, 0.35);
      });
      container.appendChild(btn);
    });
  }

  function renderSoundscapeButtons() {
    const grid = $('soundscapeGrid');
    grid.textContent = '';
    Data.SOUNDSCAPES.forEach((sc, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sc-btn';
      btn.dataset.scIdx = String(idx);
      const strong = document.createElement('strong');
      strong.textContent = sc.name;
      const small = document.createElement('small');
      small.textContent = sc.desc;
      btn.appendChild(strong);
      btn.appendChild(small);
      btn.addEventListener('click', () => {
        AudioMod.setSoundscape(idx);
        AudioMod.startSynth();
        syncSoundscapeButtons();
      });
      grid.appendChild(btn);
    });
    syncSoundscapeButtons();
  }

  function syncSoundscapeButtons() {
    const cur = AudioMod.getState().soundscapeIndex;
    document.querySelectorAll('.sc-btn').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.scIdx) === cur);
    });
  }

  function renderMoodButtons() {
    const grid = $('moodGrid');
    grid.textContent = '';
    Data.MOODS.forEach((m) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mood-btn';
      btn.dataset.mood = m.id;
      const ic = document.createElement('span');
      ic.textContent = m.icon;
      const lb = document.createElement('span');
      lb.textContent = m.label;
      btn.appendChild(ic);
      btn.appendChild(lb);
      btn.addEventListener('click', () => {
        state.favFilterOnly = false;
        $('btnToggleFavFilter').classList.remove('active');
        $('btnToggleFavFilter').setAttribute('aria-pressed', 'false');
        state.readerIdx = 0;
        applyMoodTheme(m.id, true);
        renderReaderVerse();
      });
      grid.appendChild(btn);
    });
    syncMoodButtons();
  }

  function syncMoodButtons() {
    document.querySelectorAll('.mood-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mood === state.moodId && !state.favFilterOnly);
    });
  }

  function getCurrentVerseList() {
    if (state.favFilterOnly) {
      return Data.VERSES.filter((v) => state.favorites.includes(v.id));
    }
    return Data.VERSES.filter((v) => v.mood === state.moodId);
  }

  function renderDailyVerse() {
    const v = Data.VERSES[state.dailyVerseIdx % Data.VERSES.length];
    $('dailyVerseText').textContent = `«${v.text}»`;
    $('dailyVerseRef').textContent = `${v.ref} · RVR1960`;
    $('dailyVerseApp').textContent = v.application;
    $('zenQuoteText').textContent = `«${v.text}»`;
    $('zenQuoteRef').textContent = v.ref;
  }

  function renderReaderVerse() {
    const list = getCurrentVerseList();
    $('favCountBadge').textContent = String(state.favorites.length);

    if (!list.length) {
      $('readerMoodLabel').textContent = 'Mis Favoritos';
      $('readerIndexLabel').textContent = '0 / 0';
      $('readerVerseText').textContent = 'Aún no has guardado versículos favoritos. Toca la estrella ☆ en cualquier versículo para tenerlos siempre a mano.';
      $('readerVerseRef').textContent = '';
      $('readerVerseApp').textContent = '';
      $('readerVersePrayer').textContent = '';
      $('btnVerseFav').textContent = '☆ Guardar favorito';
      $('btnVerseFav').disabled = true;
      state.lastAiPrompt = '';
      return;
    }

    $('btnVerseFav').disabled = false;
    state.readerIdx = ((state.readerIdx % list.length) + list.length) % list.length;
    const v = list[state.readerIdx];
    const mood = Data.getMoodById(v.mood);
    const isFav = state.favorites.includes(v.id);

    $('readerMoodLabel').textContent = state.favFilterOnly ? 'Mis Favoritos' : mood.label;
    $('readerIndexLabel').textContent = `${state.readerIdx + 1} / ${list.length}`;
    $('readerVerseText').textContent = `«${v.text}»`;
    $('readerVerseRef').textContent = `${v.ref} · RVR1960`;
    $('readerVerseApp').textContent = v.application;
    $('readerVersePrayer').textContent = v.prayer;
    $('btnVerseFav').textContent = isFav ? '★ En Favoritos' : '☆ Guardar favorito';
    $('btnVerseFav').classList.toggle('active', isFav);

    state.lastAiPrompt = `Explícame en lenguaje cálido, práctico y esperanzador el significado histórico y espiritual de ${v.ref} ("${v.text}") para una mujer emprendedora y activa que busca acercarse más a Dios.`;
    $('btnAskAI').href = 'https://gemini.google.com/app';
  }

  function renderSpark() {
    state.sparkIdx = ((state.sparkIdx % Data.SPARKS.length) + Data.SPARKS.length) % Data.SPARKS.length;
    const sp = Data.SPARKS[state.sparkIdx];
    $('sparkIndexLabel').textContent = `${state.sparkIdx + 1} / ${Data.SPARKS.length}`;
    $('sparkTag').textContent = sp.tag;
    $('sparkTitle').textContent = sp.title;
    $('sparkTip').textContent = sp.tip;
  }

  function renderOracle() {
    $('oracleTalent').textContent = Data.ORACLE.talents[state.oracle.t];
    $('oracleAudience').textContent = Data.ORACLE.audiences[state.oracle.a];
    $('oracleLever').textContent = Data.ORACLE.aiLevers[state.oracle.l];
  }

  function renderHug() {
    const h = Data.NEPHEW_HUGS[state.hugIdx % Data.NEPHEW_HUGS.length];
    $('hugTitle').textContent = h.title;
    $('hugMessage').textContent = h.message;
  }

  /* --- Libreta Privada (Zero-XSS: 100% textContent) --- */
  function renderNotes() {
    const listEl = $('notesList');
    const q = ($('notesSearch').value || '').trim().toLowerCase();
    listEl.textContent = '';

    const filtered = state.notes.filter((n) => {
      if (!n || typeof n !== 'object') return false;
      if (!q) return true;
      return String(n.text || '').toLowerCase().includes(q) || String(n.category || '').toLowerCase().includes(q);
    });

    if (!filtered.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = q
        ? 'No hay notas que coincidan con tu búsqueda.'
        : 'Tu libreta está lista para guardar ideas de negocio, gratitudes u oraciones.';
      listEl.appendChild(empty);
      return;
    }

    filtered.forEach((n) => {
      const card = document.createElement('div');
      card.className = 'note-item';

      const head = document.createElement('div');
      head.className = 'note-item-head';

      const badge = document.createElement('span');
      badge.className = 'mood-pill';
      badge.textContent = `${n.category || 'Idea'} · ${n.dateLabel || ''}`;

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'link-btn';
      del.textContent = 'Borrar';
      del.addEventListener('click', () => {
        state.notes = state.notes.filter((item) => item.id !== n.id);
        saveStateOrWarn(KEYS.notes, state.notes);
        renderNotes();
        showToast('Nota eliminada');
      });

      head.appendChild(badge);
      head.appendChild(del);

      const body = document.createElement('p');
      body.textContent = String(n.text || '');

      card.appendChild(head);
      card.appendChild(body);
      listEl.appendChild(card);
    });
  }

  function addNote(category, text) {
    const clean = String(text || '').trim();
    if (!clean) {
      $('noteStatus').textContent = 'Escribe algo primero antes de guardar.';
      return false;
    }
    const now = new Date();
    const note = {
      id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      category: category || 'Idea',
      text: clean.slice(0, 800),
      dateLabel: now.toLocaleDateString('es-VE', { day: '2-digit', month: 'short' })
    };
    state.notes.unshift(note);
    const saved = saveStateOrWarn(KEYS.notes, state.notes);
    renderNotes();
    $('noteStatus').textContent = saved
      ? 'Guardado en tu libreta privada.'
      : 'Guardado solo en esta sesión (almacenamiento lleno).';
    if (saved) showToast('Guardado en tu libreta privada');
    return true;
  }

  /* --- Contador de Entregas --- */
  function renderDeliveries() {
    ensureDeliveryDate();
    const d = state.deliveries;
    const goal = Math.max(1, Number(d.goal) || 120);
    const pct = Math.min(100, Math.round((d.count / goal) * 100));
    $('deliveryCount').textContent = String(d.count);
    $('deliveryGoalLabel').textContent = `de ${goal} entregas (${pct}%)`;
    $('deliveryGoalInput').value = String(goal);
    $('deliveryProgressFill').style.width = `${pct}%`;
    $('deliveryProgressBar').setAttribute('aria-valuemax', String(goal));
    $('deliveryProgressBar').setAttribute('aria-valuenow', String(d.count));

    let msg = '¡Cada parada es una victoria más, Tía Lupy!';
    if (d.count >= goal) msg = '¡Meta cumplida, campeona! Dios bendiga tu esfuerzo de hoy.';
    else if (d.count >= 100) msg = '¡100 entregas! Tu disciplina es admirable.';
    else if (d.count >= 50) msg = '¡50 entregas! Ya vas arrasando la jornada.';
    else if (d.count >= 25) msg = '¡25 entregas! Mantén esa sonrisa y tu ritmo.';
    else if (d.count >= 10) msg = '¡10 entregas! Excelente comienzo de ruta.';
    $('deliveryMilestoneMsg').textContent = msg;
  }

  function adjustDeliveries(delta) {
    ensureDeliveryDate();
    const prev = state.deliveries.count;
    const next = Math.max(0, prev + delta);
    state.deliveries.count = next;
    saveStateOrWarn(KEYS.deliveries, state.deliveries);
    renderDeliveries();

    const hits = [10, 25, 50, 100, state.deliveries.goal];
    if (delta > 0 && hits.some((h) => prev < h && next >= h)) {
      Fractals.celebrate();
      AudioMod.playBreathCue('done');
      showToast('¡Hito alcanzado! ¡Bravo, Tía Lupy!');
    } else if (delta > 0) {
      AudioMod.playChime(0.7, 0.35);
    }
  }

  /* --- Pausa Respiratoria Fractal 4-4-6 --- */
  function stopBreathing(completed) {
    state.breathRunning = false;
    if (state.breathTimer) {
      window.clearInterval(state.breathTimer);
      state.breathTimer = null;
    }
    Fractals.setBreathingState({ active: false, phase: 'idle', scale: 1.0, progress: 0 });
    $('breathProgressCircle').style.strokeDashoffset = '427.26';
    $('breathPhaseLabel').textContent = completed ? 'En paz' : 'Lista';
    $('breathCountdown').textContent = `${state.breathDuration} s`;
    $('btnToggleBreath').textContent = 'Iniciar pausa de paz';
    if (completed) {
      AudioMod.playBreathCue('done');
      Fractals.celebrate();
      showToast('Pausa completada. Sigue tu ruta en paz.');
    }
  }

  function startBreathing() {
    stopBreathing(false);
    state.breathRunning = true;
    state.breathRemaining = state.breathDuration;
    state.breathElapsed = 0;
    state.breathLastPhase = '';
    $('btnToggleBreath').textContent = 'Detener pausa';

    const circumference = 427.26;
    const tick = () => {
      if (!state.breathRunning) return;
      state.breathElapsed += 0.25;
      state.breathRemaining = Math.max(0, state.breathDuration - state.breathElapsed);

      const cycle = state.breathElapsed % 14;
      let phase = 'inhale';
      let label = 'Inhala';
      let scale = 1.0;

      if (cycle < 4) {
        phase = 'inhale';
        label = 'Inhala';
        scale = 1.0 + (cycle / 4) * 0.26;
      } else if (cycle < 8) {
        phase = 'hold';
        label = 'Sostén';
        scale = 1.26;
      } else {
        phase = 'exhale';
        label = 'Exhala';
        scale = 1.26 - ((cycle - 8) / 6) * 0.26;
      }

      if (phase !== state.breathLastPhase) {
        state.breathLastPhase = phase;
        AudioMod.playBreathCue(phase);
      }

      const progress = Math.min(1, state.breathElapsed / state.breathDuration);
      $('breathPhaseLabel').textContent = label;
      $('breathCountdown').textContent = `${Math.ceil(state.breathRemaining)} s`;
      $('breathProgressCircle').style.strokeDashoffset = String(circumference * (1 - progress));
      Fractals.setBreathingState({ active: true, phase, scale, progress });

      if (state.breathRemaining <= 0) {
        stopBreathing(true);
      }
    };

    tick();
    state.breathTimer = window.setInterval(tick, 250);
  }

  /* --- Galería de Fotos & Música Extra (Dual: Manifest + IndexedDB) --- */
  async function loadAllMedia() {
    const manifest = window.LupyMediaManifest || { photos: [], tracks: [] };
    const localPhotos = await Storage.listPhotos();
    const localTracks = await Storage.listTracks();

    state.photos = (manifest.photos || []).concat(localPhotos || []);
    state.tracks = (manifest.tracks || []).concat(localTracks || []);

    AudioMod.setTrackList(state.tracks);
    renderHeroPhoto();
    renderPhotoGallery();
    renderTrackGallery();
  }

  function renderPhotoGallery() {
    const grid = $('photoGalleryGrid');
    grid.textContent = '';

    if (!state.photos.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.style.gridColumn = '1 / -1';
      empty.textContent = 'Aún sin fotos cargadas. El santuario brilla al 100% con geometría pura, o toca "+ Añadir foto" para sumar tus recuerdos favoritos.';
      grid.appendChild(empty);
      return;
    }

    const active = getActivePhoto();
    state.photos.forEach((p) => {
      const tile = document.createElement('div');
      tile.className = 'photo-tile' + (active && active.id === p.id ? ' active' : '');

      const img = document.createElement('img');
      img.src = p.dataUrl || p.src;
      img.alt = p.title || 'Recuerdo';

      const name = document.createElement('strong');
      name.textContent = p.title || 'Recuerdo';

      const actions = document.createElement('div');
      actions.className = 'tile-actions';

      const useBtn = document.createElement('button');
      useBtn.type = 'button';
      useBtn.className = 'tile-btn';
      useBtn.textContent = active && active.id === p.id ? 'Activa' : 'Usar';
      useBtn.addEventListener('click', () => {
        state.prefs.activePhotoId = p.id;
        saveStateOrWarn(KEYS.prefs, state.prefs);
        renderHeroPhoto();
        renderPhotoGallery();
        showToast('Foto activa en el Santuario');
      });
      actions.appendChild(useBtn);

      if (p.source === 'local') {
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'tile-btn';
        delBtn.textContent = 'Quitar';
        delBtn.addEventListener('click', async () => {
          await Storage.deletePhoto(p.id);
          if (state.prefs.activePhotoId === p.id) {
            state.prefs.activePhotoId = null;
            saveStateOrWarn(KEYS.prefs, state.prefs);
          }
          await loadAllMedia();
          showToast('Foto quitada');
        });
        actions.appendChild(delBtn);
      }

      tile.appendChild(img);
      tile.appendChild(name);
      tile.appendChild(actions);
      grid.appendChild(tile);
    });
  }

  function syncActiveTrackRowHighlight() {
    const cur = AudioMod.getState().currentTrack;
    const curId = cur ? cur.id : null;
    document.querySelectorAll('#trackGalleryList .track-row').forEach((row) => {
      row.classList.toggle('active', !!curId && row.dataset.trackId === curId);
    });
  }

  function renderTrackGallery() {
    const list = $('trackGalleryList');
    list.textContent = '';

    if (!state.tracks.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = 'Espacio listo para canciones extra (MP3/M4A/WAV). Mientras tanto, disfruta los 4 paisajes celestiales generativos.';
      list.appendChild(empty);
      return;
    }

    const cur = AudioMod.getState().currentTrack;
    state.tracks.forEach((t, idx) => {
      const row = document.createElement('div');
      row.className = 'track-row' + (cur && cur.id === t.id ? ' active' : '');
      row.dataset.trackId = t.id;

      const info = document.createElement('div');
      info.className = 'track-row-info';
      const title = document.createElement('strong');
      title.textContent = t.title || 'Canción';
      const meta = document.createElement('small');
      meta.textContent = t.volatile
        ? 'Solo en esta sesión (memoria llena)'
        : (t.source === 'local' ? 'Guardada en tu celular' : (t.artist || 'Colección especial'));
      info.appendChild(title);
      info.appendChild(meta);

      const playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = 'tile-btn';
      playBtn.style.flex = '0 0 auto';
      playBtn.style.padding = '0 12px';
      playBtn.textContent = '▶';
      playBtn.setAttribute('aria-label', `Reproducir ${t.title}`);
      playBtn.addEventListener('click', () => {
        showAudioTab('extra');
        AudioMod.loadTrackByIndex(idx, true);
        syncActiveTrackRowHighlight();
      });

      row.appendChild(info);
      row.appendChild(playBtn);

      if (t.source === 'local') {
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'tile-btn';
        delBtn.style.flex = '0 0 auto';
        delBtn.style.padding = '0 10px';
        delBtn.textContent = 'Quitar';
        delBtn.addEventListener('click', async () => {
          await Storage.deleteTrack(t.id);
          await loadAllMedia();
          showToast('Canción quitada');
        });
        row.appendChild(delBtn);
      }

      list.appendChild(row);
    });
  }

  async function handleAddPhotoFile(file) {
    if (!file) return;
    try {
      const dataUrl = await Storage.resizeImageToDataUrl(file, 720, 0.84);
      const record = {
        id: `local-photo-${Date.now()}`,
        title: Storage.formatFileTitle(file.name),
        dataUrl,
        source: 'local',
        createdAt: Date.now()
      };
      const res = await Storage.savePhoto(record);
      state.prefs.activePhotoId = record.id;
      saveStateOrWarn(KEYS.prefs, state.prefs);
      await loadAllMedia();
      if (!res.ok) {
        showToast('Foto lista solo en esta sesión (almacenamiento lleno).', 3600);
      } else if (res.mode === 'memory') {
        showToast('Foto lista en esta sesión (modo privado).', 3200);
      } else {
        showToast('Foto añadida al Santuario');
      }
    } catch (err) {
      showToast(err && err.message ? err.message : 'No se pudo cargar la foto.');
    }
  }

  async function handleAddTrackFile(file) {
    if (!file) return;
    if (!Storage.isValidAudioFile(file)) {
      showToast('Archivo no válido. Usa MP3, M4A, WAV, OGG o AAC.', 3600);
      return;
    }
    if (file.size > 40 * 1024 * 1024) {
      showToast('El archivo es muy grande (máx. 40 MB).');
      return;
    }
    const record = {
      id: `local-track-${Date.now()}`,
      title: Storage.formatFileTitle(file.name),
      artist: 'Mi música extra',
      blob: file,
      mime: file.type || 'audio/mpeg',
      source: 'local',
      createdAt: Date.now()
    };
    const res = await Storage.saveTrack(record);
    await loadAllMedia();
    showAudioTab('extra');
    const newIdx = state.tracks.findIndex((t) => t.id === record.id);
    if (newIdx >= 0) AudioMod.loadTrackByIndex(newIdx, true);

    if (!res.ok) {
      showToast('Canción lista solo en esta sesión (no hubo espacio para guardarla).', 4000);
    } else if (res.mode === 'memory') {
      showToast('Canción lista en esta sesión (modo privado).', 3400);
    } else {
      showToast('Canción guardada. ¡Los fractales ya bailan con ella!');
    }
  }

  function showAudioTab(tab) {
    const isSynth = tab === 'synth';
    $('tabAudioSynth').classList.toggle('active', isSynth);
    $('tabAudioSynth').setAttribute('aria-selected', String(isSynth));
    $('tabAudioExtra').classList.toggle('active', !isSynth);
    $('tabAudioExtra').setAttribute('aria-selected', String(!isSynth));
    $('panelAudioSynth').classList.toggle('hidden', !isSynth);
    $('panelAudioExtra').classList.toggle('hidden', isSynth);
  }

  function syncAudioUI() {
    const st = AudioMod.getState();
    $('btnMainAudioToggle').textContent = st.isAnyPlaying ? '❚❚ Pausar música' : '▶ Encender música';
    $('quickAudioLabel').textContent = st.isAnyPlaying ? 'Pausar' : 'Música';
    $('quickAudioIcon').textContent = st.isAnyPlaying ? '❚❚' : '♪';
    $('btnQuickAudio').classList.toggle('is-active', st.isAnyPlaying);
    $('btnToggleRain').classList.toggle('active', st.rainEnabled);
    $('btnToggleRain').setAttribute('aria-pressed', String(st.rainEnabled));
    $('btnToggleChimes').classList.toggle('active', st.chimesEnabled);
    $('btnToggleChimes').setAttribute('aria-pressed', String(st.chimesEnabled));
    document.querySelectorAll('[data-hz]').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.hz) === st.tuningHz);
    });
  }

  /* --- Modal de Tarjetas WhatsApp (anti-carrera con cardRenderToken) --- */
  async function updateCardPreview() {
    if (!state.cardVerse) return;
    const token = ++state.cardRenderToken;
    $('cardModalNote').textContent = 'Generando tarjeta HD...';
    const photo = getActivePhoto();
    const res = await CardExport.renderCard({
      format: state.cardFormat,
      verse: state.cardVerse,
      mood: Data.getMoodById(state.cardVerse.mood || state.moodId),
      includePhoto: $('chkCardIncludePhoto').checked && !!photo,
      photoSrc: photo ? (photo.dataUrl || photo.src) : null,
      frameStyle: state.prefs.frameStyle || 'gold'
    });
    if (token !== state.cardRenderToken) return; // Descartar render obsoleto
    state.cardCanvas = res.canvas;
    state.cardDataUrl = res.dataUrl;
    $('cardPreviewImg').src = res.dataUrl;
    $('cardModalNote').textContent = state.cardFormat === '9:16'
      ? 'Formato Historia / Estado WhatsApp (1080×1920 px)'
      : 'Formato Cuadrado (1080×1080 px)';
  }

  function openCardModal(verse, triggerEl) {
    state.cardVerse = verse;
    openModal('cardModal', triggerEl);
    updateCardPreview();
  }

  /* --- Dictado por voz opcional (instancia unica) --- */
  function startDictation() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      $('noteStatus').textContent = 'Tu navegador no soporta dictado directo. Usa el micrófono de tu teclado.';
      return;
    }
    if (state.activeRecognition) {
      stopActiveDictation();
      $('noteStatus').textContent = 'Dictado detenido.';
      return;
    }
    const rec = new SR();
    state.activeRecognition = rec;
    rec.lang = 'es-ES';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    $('btnDictateNote').textContent = 'Escuchando...';
    $('noteStatus').textContent = 'Habla ahora (en parada segura).';

    rec.onresult = (e) => {
      const txt = e.results && e.results[0] && e.results[0][0] ? e.results[0][0].transcript : '';
      if (txt) {
        const cur = $('noteInput').value.trim();
        $('noteInput').value = cur ? `${cur} ${txt}` : txt;
        $('noteStatus').textContent = 'Texto capturado. Revisa y pulsa Guardar.';
      }
    };
    rec.onerror = () => {
      $('noteStatus').textContent = 'No se pudo capturar audio. Revisa permiso de micrófono.';
    };
    rec.onend = () => {
      if (state.activeRecognition === rec) state.activeRecognition = null;
      $('btnDictateNote').textContent = 'Dictar por voz';
    };
    try {
      rec.start();
    } catch (_err) {
      state.activeRecognition = null;
      $('btnDictateNote').textContent = 'Dictar por voz';
    }
  }

  function setHighContrast(on) {
    state.prefs.highContrast = !!on;
    document.body.classList.toggle('high-contrast', state.prefs.highContrast);
    $('btnContrast').classList.toggle('is-active', state.prefs.highContrast);
    saveStateOrWarn(KEYS.prefs, state.prefs);
  }

  function bindModalFocusTrap(modalId) {
    const modal = $(modalId);
    if (!modal) return;
    modal.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab' || modal.classList.contains('hidden')) return;
      const items = modal.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }

  function bindEvents() {
    // Apertura cinematográfica
    $('btnOpenGift').addEventListener('click', () => {
      $('openingOverlay').classList.add('is-closing');
      AudioMod.startSynth();
      Fractals.celebrate();
      window.setTimeout(() => openModal('welcomeLetterModal', $('btnBrandHome')), 360);
    });
    $('btnEnterSilent').addEventListener('click', () => {
      $('openingOverlay').classList.add('is-closing');
      Fractals.burstAt(window.innerWidth * 0.5, window.innerHeight * 0.42, 20, true);
    });
    $('btnCloseWelcomeLetter').addEventListener('click', () => {
      closeModal('welcomeLetterModal');
      Speech.stop();
    });
    $('btnEnterSanctuary').addEventListener('click', () => {
      closeModal('welcomeLetterModal');
      Speech.stop();
    });
    $('btnReadWelcomeLetter').addEventListener('click', () => {
      Speech.speak(getLetterSpeechText());
    });
    $('btnReplayOpening').addEventListener('click', () => {
      $('openingOverlay').classList.remove('is-closing');
      $('btnOpenGift').focus();
    });

    bindModalFocusTrap('welcomeLetterModal');
    bindModalFocusTrap('cardModal');

    // Navegación
    document.querySelectorAll('[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });
    $('btnBrandHome').addEventListener('click', () => switchView('santuario'));

    // Header controles rápidos
    $('btnQuickAudio').addEventListener('click', () => AudioMod.togglePlayback());
    $('btnZenMode').addEventListener('click', () => {
      document.body.classList.add('zen-mode');
      $('zenOverlay').classList.remove('hidden');
      $('btnExitZen').focus();
    });
    $('btnExitZen').addEventListener('click', () => {
      document.body.classList.remove('zen-mode');
      $('zenOverlay').classList.add('hidden');
      $('btnZenMode').focus();
    });
    $('btnContrast').addEventListener('click', () => {
      setHighContrast(!state.prefs.highContrast);
      showToast(state.prefs.highContrast ? 'Modo Sol (Alto Contraste) activo' : 'Modo Noche Celestial activo');
    });

    // Santuario — versículo diario
    $('btnSpeakDaily').addEventListener('click', () => {
      const v = Data.VERSES[state.dailyVerseIdx % Data.VERSES.length];
      Speech.speak(`${v.ref}. ${v.text}. ${v.application}`);
    });
    $('btnCardDaily').addEventListener('click', (e) => {
      openCardModal(Data.VERSES[state.dailyVerseIdx % Data.VERSES.length], e.currentTarget);
    });
    $('btnShuffleDaily').addEventListener('click', () => {
      state.dailyVerseIdx = (state.dailyVerseIdx + 1 + Math.floor(Math.random() * 7)) % Data.VERSES.length;
      renderDailyVerse();
      Fractals.burstAt(window.innerWidth * 0.5, window.innerHeight * 0.42, 16, true);
      AudioMod.playChime(0.6, 0.35);
    });

    // Estudio Sonoro Dual
    $('tabAudioSynth').addEventListener('click', () => showAudioTab('synth'));
    $('tabAudioExtra').addEventListener('click', () => showAudioTab('extra'));
    $('btnMainAudioToggle').addEventListener('click', () => AudioMod.togglePlayback());
    $('volumeSlider').addEventListener('input', (e) => AudioMod.setVolume(e.target.value));
    $('btnToggleRain').addEventListener('click', () => AudioMod.setRain(!AudioMod.getState().rainEnabled));
    $('btnToggleChimes').addEventListener('click', () => AudioMod.setChimes(!AudioMod.getState().chimesEnabled));
    document.querySelectorAll('[data-hz]').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioMod.setTuning(Number(btn.dataset.hz));
        showToast(btn.dataset.hz === '528' ? 'Afinación Solfeggio (Do5 = 528 Hz)' : `Afinación en ${btn.dataset.hz} Hz`);
      });
    });

    // Transporte Música Extra (protege trackSeek mientras el usuario arrastra)
    $('btnTrackPlay').addEventListener('click', () => {
      if (!state.tracks.length) {
        showToast('Añade primero una canción MP3, M4A o WAV.');
        return;
      }
      if (AudioMod.getState().trackPlaying) AudioMod.pauseTrack();
      else AudioMod.playCurrentTrack();
    });
    $('btnTrackPrev').addEventListener('click', () => AudioMod.prevTrack(true));
    $('btnTrackNext').addEventListener('click', () => AudioMod.nextTrack(true));
    const seekEl = $('trackSeek');
    seekEl.addEventListener('pointerdown', () => { state.isSeekingTrack = true; });
    seekEl.addEventListener('pointerup', () => { state.isSeekingTrack = false; });
    seekEl.addEventListener('change', (e) => {
      state.isSeekingTrack = false;
      AudioMod.seekTrack(Number(e.target.value) / 1000);
    });
    seekEl.addEventListener('input', (e) => {
      AudioMod.seekTrack(Number(e.target.value) / 1000);
    });
    $('inputAddTrackQuick').addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) handleAddTrackFile(e.target.files[0]);
      e.target.value = '';
    });

    // En Ruta
    $('btnPlayRouteDevotional').addEventListener('click', () => {
      const v = Data.VERSES[state.dailyVerseIdx % Data.VERSES.length];
      const sp = Data.SPARKS[state.sparkIdx % Data.SPARKS.length];
      const script = `${Data.getGreeting()}. Que Dios guarde cada kilómetro de tu jornada hoy. Tu versículo es ${v.ref}: ${v.text}. ${v.prayer} Y tu chispa emprendedora del día es: ${sp.title}. ${sp.tip}. Te quiero mucho, Tía Lupy.`;
      Speech.speak(script);
    });
    $('btnStopSpeech').addEventListener('click', () => Speech.stop());

    document.querySelectorAll('[data-breath-sec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.breathDuration = Number(btn.dataset.breathSec) || 60;
        document.querySelectorAll('[data-breath-sec]').forEach((b) => b.classList.toggle('active', b === btn));
        stopBreathing(false);
      });
    });
    $('btnToggleBreath').addEventListener('click', () => {
      if (state.breathRunning) stopBreathing(false);
      else startBreathing();
    });

    $('btnDelivMinus').addEventListener('click', () => adjustDeliveries(-1));
    $('btnDelivPlus1').addEventListener('click', () => adjustDeliveries(1));
    $('btnDelivPlus5').addEventListener('click', () => adjustDeliveries(5));
    $('btnResetDeliveries').addEventListener('click', () => {
      const prevCount = state.deliveries.count;
      if (prevCount === 0) return;
      state.pendingUndoReset = prevCount;
      state.deliveries.count = 0;
      state.deliveries.date = Data.getTodayKey();
      saveStateOrWarn(KEYS.deliveries, state.deliveries);
      renderDeliveries();
      showToast('Contador reiniciado', 5000, 'Deshacer', () => {
        state.deliveries.count = state.pendingUndoReset || 0;
        saveStateOrWarn(KEYS.deliveries, state.deliveries);
        renderDeliveries();
        showToast('Conteo restaurado');
      });
    });
    $('deliveryGoalInput').addEventListener('change', (e) => {
      ensureDeliveryDate();
      const val = Math.max(1, Math.min(500, Math.round(Number(e.target.value) || 120)));
      state.deliveries.goal = val;
      saveStateOrWarn(KEYS.deliveries, state.deliveries);
      renderDeliveries();
    });

    // Brújula Bíblica
    $('btnToggleFavFilter').addEventListener('click', () => {
      state.favFilterOnly = !state.favFilterOnly;
      $('btnToggleFavFilter').classList.toggle('active', state.favFilterOnly);
      $('btnToggleFavFilter').setAttribute('aria-pressed', String(state.favFilterOnly));
      state.readerIdx = 0;
      syncMoodButtons();
      renderReaderVerse();
    });
    $('btnVersePrev').addEventListener('click', () => { state.readerIdx -= 1; renderReaderVerse(); });
    $('btnVerseNext').addEventListener('click', () => { state.readerIdx += 1; renderReaderVerse(); });
    $('btnVerseRandom').addEventListener('click', () => {
      const list = getCurrentVerseList();
      if (list.length > 1) {
        let next = state.readerIdx;
        while (next === state.readerIdx) next = Math.floor(Math.random() * list.length);
        state.readerIdx = next;
      }
      renderReaderVerse();
      Fractals.burstAt(window.innerWidth * 0.5, window.innerHeight * 0.42, 16, true);
    });
    $('btnVerseFav').addEventListener('click', () => {
      const list = getCurrentVerseList();
      const v = list[state.readerIdx];
      if (!v) return;
      const idx = state.favorites.indexOf(v.id);
      if (idx >= 0) {
        state.favorites.splice(idx, 1);
        showToast('Quitado de Favoritos');
      } else {
        state.favorites.push(v.id);
        showToast('Guardado en Favoritos');
      }
      saveStateOrWarn(KEYS.favs, state.favorites);
      renderReaderVerse();
    });
    $('btnVerseSpeak').addEventListener('click', () => {
      const list = getCurrentVerseList();
      const v = list[state.readerIdx];
      if (v) Speech.speak(`${v.ref}. ${v.text}. ${v.application}. ${v.prayer}`);
    });
    $('btnVerseCard').addEventListener('click', (e) => {
      const list = getCurrentVerseList();
      const v = list[state.readerIdx];
      if (v) openCardModal(v, e.currentTarget);
    });
    $('btnCopyAiPrompt').addEventListener('click', async () => {
      if (!state.lastAiPrompt) return;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(state.lastAiPrompt);
          showToast('Pregunta copiada. Pégala en Gemini para profundizar.', 3500);
          return;
        }
      } catch (_err) {
        /* fallback debajo */
      }
      showToast('Copia este versículo y pégalo en Gemini.');
    });

    // Emprende + Oráculo + Libreta
    $('btnSparkPrev').addEventListener('click', () => { state.sparkIdx -= 1; renderSpark(); });
    $('btnSparkNext').addEventListener('click', () => { state.sparkIdx += 1; renderSpark(); });
    $('btnSaveSpark').addEventListener('click', () => {
      const sp = Data.SPARKS[state.sparkIdx];
      addNote('Idea', `${sp.title}: ${sp.tip}`);
    });
    $('btnSpinOracle').addEventListener('click', () => {
      state.oracle = {
        t: Math.floor(Math.random() * Data.ORACLE.talents.length),
        a: Math.floor(Math.random() * Data.ORACLE.audiences.length),
        l: Math.floor(Math.random() * Data.ORACLE.aiLevers.length)
      };
      renderOracle();
      AudioMod.playChime(0.45, 0.35);
      Fractals.burstAt(window.innerWidth * 0.5, window.innerHeight * 0.42, 14, false);
    });
    $('btnSaveOracle').addEventListener('click', () => {
      const text = `${Data.ORACLE.talents[state.oracle.t]} para ${Data.ORACLE.audiences[state.oracle.a]}, ${Data.ORACLE.aiLevers[state.oracle.l]}.`;
      addNote('Idea', text);
    });
    $('noteForm').addEventListener('submit', (e) => {
      e.preventDefault();
      if (addNote($('noteCategory').value, $('noteInput').value)) {
        $('noteInput').value = '';
      }
    });
    $('notesSearch').addEventListener('input', renderNotes);
    $('btnDictateNote').addEventListener('click', startDictation);

    // Regalo
    $('btnSpeakFullLetter').addEventListener('click', () => Speech.speak(getLetterSpeechText()));
    $('btnNextHug').addEventListener('click', () => {
      state.hugIdx = (state.hugIdx + 1) % Data.NEPHEW_HUGS.length;
      renderHug();
      Fractals.burstAt(window.innerWidth * 0.5, window.innerHeight * 0.42, 18, true);
      AudioMod.playChime(0.8, 0.3);
    });
    $('inputAddPhoto').addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) handleAddPhotoFile(e.target.files[0]);
      e.target.value = '';
    });
    $('inputAddTrack').addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) handleAddTrackFile(e.target.files[0]);
      e.target.value = '';
    });
    document.querySelectorAll('[data-frame]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.prefs.frameStyle = btn.dataset.frame;
        saveStateOrWarn(KEYS.prefs, state.prefs);
        document.querySelectorAll('[data-frame]').forEach((b) => b.classList.toggle('active', b === btn));
        renderHeroPhoto();
      });
    });

    // Modal Exportador WhatsApp
    $('btnCloseCardModal').addEventListener('click', () => closeModal('cardModal'));
    $('cardModal').addEventListener('click', (e) => {
      if (e.target === $('cardModal')) closeModal('cardModal');
    });
    document.querySelectorAll('[data-card-fmt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.cardFormat = btn.dataset.cardFmt;
        document.querySelectorAll('[data-card-fmt]').forEach((b) => b.classList.toggle('active', b === btn));
        updateCardPreview();
      });
    });
    $('chkCardIncludePhoto').addEventListener('change', updateCardPreview);
    $('btnDownloadCard').addEventListener('click', () => {
      if (!state.cardDataUrl || !state.cardVerse) return;
      const fname = `Tarjeta_Lupy_${state.cardVerse.ref.replace(/[^a-zA-Z0-9]+/g, '_')}.png`;
      CardExport.downloadDataUrl(state.cardDataUrl, fname);
      showToast('Tarjeta PNG descargada');
    });
    $('btnShareCard').addEventListener('click', async () => {
      if (!state.cardCanvas || !state.cardDataUrl || !state.cardVerse) return;
      const result = await CardExport.shareOrDownload(state.cardCanvas, state.cardDataUrl, state.cardVerse);
      if (result === 'shared') showToast('Tarjeta compartida');
      else if (result === 'downloaded') showToast('Tarjeta PNG lista para enviar por WhatsApp');
    });

    // Instalación PWA
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      state.deferredInstallPrompt = e;
      $('btnInstallPwa').classList.remove('hidden');
    });
    $('btnInstallPwa').addEventListener('click', async () => {
      if (!state.deferredInstallPrompt) return;
      state.deferredInstallPrompt.prompt();
      try { await state.deferredInstallPrompt.userChoice; } catch (_err) { /* noop */ }
      state.deferredInstallPrompt = null;
      $('btnInstallPwa').classList.add('hidden');
    });

    // Escape cierra apertura, modales y modo Cuadro Vivo
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!$('openingOverlay').classList.contains('is-closing')) {
          $('openingOverlay').classList.add('is-closing');
        }
        closeModal('cardModal');
        closeModal('welcomeLetterModal');
        document.body.classList.remove('zen-mode');
        $('zenOverlay').classList.add('hidden');
        Speech.stop();
      }
    });
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (window.location.protocol !== 'http:' && window.location.protocol !== 'https:') return;
    const doReg = () => {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).then((reg) => {
        reg.addEventListener('updatefound', () => {
          const worker = reg.installing;
          if (!worker) return;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
              showToast('Nueva versión lista', 7000, 'Actualizar', () => {
                let reloaded = false;
                const doReload = () => {
                  if (reloaded) return;
                  reloaded = true;
                  window.location.reload();
                };
                navigator.serviceWorker.addEventListener('controllerchange', doReload, { once: true });
                worker.postMessage({ type: 'SKIP_WAITING' });
                window.setTimeout(doReload, 1500);
              });
            }
          });
        });
      }).catch(() => {
        /* Silencioso en entornos restringidos */
      });
    };
    // Registrar de inmediato (no esperar a que recursos externos completen window.load)
    doReg();
  }

  function loadGoogleFontsAsync() {
    if (window.location.protocol !== 'http:' && window.location.protocol !== 'https:') return;
    if (document.getElementById('gfontsAsync')) return;
    window.setTimeout(() => {
      if (navigator.onLine === false) return;
      const link = document.createElement('link');
      link.id = 'gfontsAsync';
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,700;1,500;1,600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap';
      document.head.appendChild(link);
    }, 150);
  }

  function init() {
    loadGoogleFontsAsync();
    // Restaurar datos persistidos con validacion defensiva de tipos
    const rawFavs = Storage.getJSON(KEYS.favs, []);
    state.favorites = Array.isArray(rawFavs) ? rawFavs.filter((x) => typeof x === 'string') : [];
    const rawNotes = Storage.getJSON(KEYS.notes, []);
    state.notes = Array.isArray(rawNotes) ? rawNotes.filter((x) => x && typeof x === 'object' && typeof x.text === 'string') : [];
    const rawPrefs = Storage.getJSON(KEYS.prefs, {});
    if (rawPrefs && typeof rawPrefs === 'object' && !Array.isArray(rawPrefs)) {
      state.prefs = Object.assign(state.prefs, rawPrefs);
    }
    const savedDeliv = Storage.getJSON(KEYS.deliveries, null);
    const today = Data.getTodayKey();
    if (savedDeliv && typeof savedDeliv === 'object' && !Array.isArray(savedDeliv)) {
      state.deliveries = {
        date: today,
        count: savedDeliv.date === today ? Math.max(0, Number(savedDeliv.count) || 0) : 0,
        goal: Math.max(1, Math.min(500, Number(savedDeliv.goal) || 120))
      };
    } else {
      state.deliveries = { date: today, count: 0, goal: 120 };
    }

    state.dailyVerseIdx = Data.getDailyIndex(Data.VERSES.length);
    state.sparkIdx = Data.getDailyIndex(Data.SPARKS.length);
    state.hugIdx = Data.getDailyIndex(Data.NEPHEW_HUGS.length);
    state.oracle = {
      t: Data.getDailyIndex(Data.ORACLE.talents.length),
      a: (Data.getDailyIndex(Data.ORACLE.audiences.length) + 3) % Data.ORACLE.audiences.length,
      l: (Data.getDailyIndex(Data.ORACLE.aiLevers.length) + 5) % Data.ORACLE.aiLevers.length
    };

    $('greetingText').textContent = Data.getGreeting();
    document.body.classList.toggle('high-contrast', !!state.prefs.highContrast);
    $('btnContrast').classList.toggle('is-active', !!state.prefs.highContrast);

    Fractals.init($('glCanvas'), $('geoCanvas'), () => {
      const v = Data.VERSES[Math.floor(Math.random() * Data.VERSES.length)];
      return v.petalNote || 'Dios te bendice';
    });

    // Callbacks separados: progreso NO reconstruye el DOM de la lista de canciones
    AudioMod.setCallbacks({
      onSynthStateChange: syncAudioUI,
      onTrackProgress: (prog) => {
        $('trackTimeCur').textContent = formatTime(prog.currentTime);
        $('trackTimeDur').textContent = formatTime(prog.duration);
        if (!state.isSeekingTrack && prog.duration > 0) {
          $('trackSeek').value = String(Math.round((prog.currentTime / prog.duration) * 1000));
        }
      },
      onTrackStateChange: (info) => {
        syncAudioUI();
        if (info.track) {
          $('trackTitleDisplay').textContent = info.track.title || 'Canción';
          $('trackMetaDisplay').textContent = `${info.index + 1} de ${info.count} · Reactivo a fractales FFT`;
        } else {
          $('trackTitleDisplay').textContent = 'Sin canciones cargadas aún';
          $('trackMetaDisplay').textContent = 'Añade tus MP3, M4A o WAV y los fractales bailarán con ellos.';
        }
        $('btnTrackPlay').textContent = info.playing ? '❚❚ Pausar' : '▶ Reproducir';
        $('trackTimeCur').textContent = formatTime(info.currentTime);
        $('trackTimeDur').textContent = formatTime(info.duration);
        if (!state.isSeekingTrack && info.duration > 0) {
          $('trackSeek').value = String(Math.round((info.currentTime / info.duration) * 1000));
        }
        const errEl = $('trackErrorNote');
        if (info.error) {
          errEl.textContent = info.error;
          errEl.classList.remove('hidden');
        } else {
          errEl.classList.add('hidden');
        }
        syncActiveTrackRowHighlight();
      }
    });

    Speech.setCallback((speaking) => {
      $('btnStopSpeech').classList.toggle('hidden', !speaking);
      $('speechStatus').textContent = speaking ? 'Leyendo en voz alta (música suavizada)...' : '';
    });

    renderLetterInto($('welcomeLetterBody'));
    renderLetterInto($('fullLetterBody'));
    renderFractalChips();
    renderSoundscapeButtons();
    renderMoodButtons();
    applyMoodTheme('ruta', false);
    selectFractal('shader_kaleido');
    renderDailyVerse();
    renderReaderVerse();
    renderSpark();
    renderOracle();
    renderHug();
    renderNotes();
    renderDeliveries();
    document.querySelectorAll('[data-frame]').forEach((b) => {
      b.classList.toggle('active', b.dataset.frame === (state.prefs.frameStyle || 'gold'));
    });

    bindEvents();
    loadAllMedia();
    registerServiceWorker();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window, document);
