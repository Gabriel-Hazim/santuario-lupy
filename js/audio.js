/* Motor Sonoro Dual (Web Audio API + Reproductor Musica Extra) + AnalyserNode FFT + TTS */
(function (window) {
  'use strict';

  const FFT_SIZE = 256;
  const BIN_COUNT = FFT_SIZE / 2;

  let ctx = null;
  let masterGain = null;
  let synthGain = null;
  let musicGain = null;
  let rainGain = null;
  let chimeGain = null;
  let analyser = null;
  let delayNode = null;
  let delayFeedback = null;
  let compressor = null;
  const freqData = new Uint8Array(BIN_COUNT);

  let audioEl = null;
  const connectedElements = new WeakSet();
  let mediaSourceRouted = false; // Solo true si realmente se conecto al grafo Web Audio
  let activeObjectUrl = null;
  let currentTrack = null;
  let trackList = [];
  let currentTrackIndex = -1;

  let synthPlaying = false;
  let trackPlaying = false;
  let activeSource = 'synth'; // 'synth' | 'track'
  let rainEnabled = false;
  let chimesEnabled = true;
  let tuningHz = 432;
  let soundscapeIndex = 0;
  let volume = 0.72;
  let ducked = false;

  let chordTimer = null;
  let arpTimer = null;
  let chordStep = 0;
  let activePadNodes = [];
  let rainSourceNode = null;
  let rainStopTimer = null;
  let lastChimeAt = 0;

  let onTrackStateChange = null;
  let onTrackProgress = null;
  let onSynthStateChange = null;

  /* 432 Hz -> A4=432 Hz; 440 Hz -> A4=440 Hz; 528 Hz -> Solfeggio C5=528 Hz (A4 ≈ 444.00 Hz) */
  function getReferenceA4(hz) {
    if (hz === 528) return 528 * Math.pow(2, -3 / 12);
    return hz;
  }

  function midiToFreq(midi) {
    return getReferenceA4(tuningHz) * Math.pow(2, (midi - 69) / 12);
  }

  function effectiveMasterVolume() {
    const base = Math.max(0, Math.min(1, volume)) * 0.68;
    return ducked ? base * 0.22 : base;
  }

  function applyAudioElementVolume() {
    if (!audioEl) return;
    if (mediaSourceRouted) {
      audioEl.volume = 1.0;
    } else {
      audioEl.volume = Math.max(0, Math.min(1, volume * (ducked ? 0.25 : 1.0)));
    }
  }

  function ensureContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();

      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.02;
      compressor.release.value = 0.25;

      masterGain = ctx.createGain();
      masterGain.gain.value = effectiveMasterVolume();

      synthGain = ctx.createGain();
      synthGain.gain.value = 0.9;

      musicGain = ctx.createGain();
      musicGain.gain.value = 0.95;

      chimeGain = ctx.createGain();
      chimeGain.gain.value = 0.55;

      rainGain = ctx.createGain();
      rainGain.gain.value = 0.0;

      delayNode = ctx.createDelay(1.2);
      delayNode.delayTime.value = 0.38;
      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 1650;
      delayFeedback = ctx.createGain();
      delayFeedback.gain.value = 0.28;

      const delayWet = ctx.createGain();
      delayWet.gain.value = 0.30;

      analyser = ctx.createAnalyser();
      analyser.fftSize = FFT_SIZE;
      analyser.smoothingTimeConstant = 0.82;

      synthGain.connect(masterGain);
      synthGain.connect(delayNode);
      chimeGain.connect(masterGain);
      chimeGain.connect(delayNode);
      rainGain.connect(masterGain);
      musicGain.connect(masterGain);

      delayNode.connect(delayFilter);
      delayFilter.connect(delayFeedback);
      delayFeedback.connect(delayNode);
      delayFilter.connect(delayWet);
      delayWet.connect(masterGain);

      masterGain.connect(analyser);
      analyser.connect(compressor);
      compressor.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function ensureAudioElement() {
    if (!audioEl) {
      audioEl = new Audio();
      audioEl.preload = 'metadata';
      audioEl.crossOrigin = 'anonymous';
      audioEl.playsInline = true;

      audioEl.addEventListener('play', () => {
        trackPlaying = true;
        activeSource = 'track';
        emitTrackState();
      });
      audioEl.addEventListener('pause', () => {
        trackPlaying = false;
        emitTrackState();
      });
      // Solo progreso (NO reconstruye la lista DOM)
      audioEl.addEventListener('timeupdate', () => emitTrackProgress());
      audioEl.addEventListener('loadedmetadata', () => emitTrackProgress());
      audioEl.addEventListener('ended', () => {
        trackPlaying = false;
        if (trackList.length > 1) {
          nextTrack(true);
        } else {
          emitTrackState();
        }
      });
      audioEl.addEventListener('error', () => {
        trackPlaying = false;
        emitTrackState('No se pudo reproducir este archivo de audio.');
      });
      applyAudioElementVolume();
    }
    return audioEl;
  }

  function connectAudioElementToAnalyser() {
    const c = ensureContext();
    const el = ensureAudioElement();
    if (!c || !el) return false;
    if (connectedElements.has(el)) {
      applyAudioElementVolume();
      return mediaSourceRouted;
    }
    try {
      const node = c.createMediaElementSource(el);
      node.connect(musicGain);
      connectedElements.add(el);
      mediaSourceRouted = true;
    } catch (_err) {
      // Mantiene mediaSourceRouted = false para que setVolume / ducking actuen sobre audioEl.volume
      mediaSourceRouted = false;
    }
    applyAudioElementVolume();
    return mediaSourceRouted;
  }

  function clearPadNodes() {
    const now = ctx ? ctx.currentTime : 0;
    while (activePadNodes.length) {
      const item = activePadNodes.pop();
      try {
        item.gain.gain.cancelScheduledValues(now);
        item.gain.gain.setTargetAtTime(0.0001, now, 0.35);
        item.osc.stop(now + 1.9);
      } catch (_err) {
        /* noop */
      }
    }
  }

  function getSoundscape() {
    const list = (window.LupyData && window.LupyData.SOUNDSCAPES) || [];
    return list[soundscapeIndex % list.length] || list[0];
  }

  function triggerPadChord() {
    if (!synthPlaying || !ctx) return;
    const sc = getSoundscape();
    if (!sc) return;

    const chord = sc.chords[chordStep % sc.chords.length];
    chordStep += 1;
    const now = ctx.currentTime;
    const dur = sc.chordSec;

    chord.forEach((semi, idx) => {
      const baseFreq = midiToFreq(sc.rootMidi + semi);
      [-4.2, 4.2].forEach((detune, dIdx) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = dIdx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.detune.setValueAtTime(detune + idx * 0.4, now);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(520 + idx * 90, now);
        filter.frequency.linearRampToValueAtTime(980 + idx * 120, now + dur * 0.45);
        filter.frequency.linearRampToValueAtTime(480, now + dur + 1.4);

        const peak = (idx === 0 ? 0.085 : 0.052) * (dIdx === 0 ? 0.9 : 1.0);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peak, now + Math.min(2.1, dur * 0.32));
        gain.gain.setValueAtTime(peak * 0.85, now + dur * 0.72);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur + 2.4);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(synthGain);

        osc.start(now);
        osc.stop(now + dur + 2.6);
        activePadNodes.push({ osc, gain });
      });
    });

    if (activePadNodes.length > 48) {
      activePadNodes = activePadNodes.slice(-32);
    }
  }

  function triggerArpNote() {
    if (!synthPlaying || !ctx) return;
    const sc = getSoundscape();
    if (!sc) return;

    const now = ctx.currentTime;
    const noteOffset = sc.arp[Math.floor(Math.random() * sc.arp.length)];
    const freq = midiToFreq(sc.rootMidi + noteOffset + (Math.random() > 0.72 ? 12 : 0));

    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const gain = ctx.createGain();
    const filt = ctx.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    harm.type = 'triangle';
    harm.frequency.setValueAtTime(freq * 2, now);

    const harmGain = ctx.createGain();
    harmGain.gain.value = 0.14;

    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(2800, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.085);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);

    osc.connect(filt);
    harm.connect(harmGain);
    harmGain.connect(filt);
    filt.connect(gain);
    gain.connect(synthGain);

    osc.start(now);
    harm.start(now);
    osc.stop(now + 2.95);
    harm.stop(now + 2.95);
  }

  function startSynthTimers() {
    stopSynthTimers();
    const sc = getSoundscape();
    triggerPadChord();
    chordTimer = window.setInterval(triggerPadChord, Math.round(sc.chordSec * 1000));
    arpTimer = window.setInterval(() => {
      if (Math.random() > 0.2) triggerArpNote();
    }, sc.arpMs);
  }

  function stopSynthTimers() {
    if (chordTimer) {
      window.clearInterval(chordTimer);
      chordTimer = null;
    }
    if (arpTimer) {
      window.clearInterval(arpTimer);
      arpTimer = null;
    }
  }

  function stopRainNoiseImmediate() {
    if (rainStopTimer) {
      window.clearTimeout(rainStopTimer);
      rainStopTimer = null;
    }
    if (rainSourceNode) {
      try { rainSourceNode.stop(); } catch (_err) { /* noop */ }
      try { rainSourceNode.disconnect(); } catch (_err) { /* noop */ }
      rainSourceNode = null;
    }
  }

  function startRainNoise() {
    const c = ensureContext();
    if (!c) return;
    if (rainStopTimer) {
      window.clearTimeout(rainStopTimer);
      rainStopTimer = null;
    }
    if (rainSourceNode) return;

    const bufferSize = c.sampleRate * 3;
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
      b6 = white * 0.115926;
    }

    const src = c.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1150;

    src.connect(filter);
    filter.connect(rainGain);
    src.start();
    rainSourceNode = src;
  }

  function setRain(enabled) {
    rainEnabled = !!enabled;
    const c = ensureContext();
    if (!c) return;
    if (rainEnabled) {
      startRainNoise();
      rainGain.gain.cancelScheduledValues(c.currentTime);
      rainGain.gain.setTargetAtTime(0.38, c.currentTime, 0.25);
    } else {
      rainGain.gain.cancelScheduledValues(c.currentTime);
      rainGain.gain.setTargetAtTime(0.0, c.currentTime, 0.2);
      if (rainStopTimer) window.clearTimeout(rainStopTimer);
      rainStopTimer = window.setTimeout(() => {
        if (!rainEnabled) stopRainNoiseImmediate();
      }, 900);
    }
    emitSynthState();
  }

  function setChimes(enabled) {
    chimesEnabled = !!enabled;
    emitSynthState();
  }

  function setVolume(val) {
    volume = Math.max(0, Math.min(1, Number(val)));
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(effectiveMasterVolume(), ctx.currentTime, 0.06);
    }
    applyAudioElementVolume();
  }

  function setDucked(flag) {
    ducked = !!flag;
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(effectiveMasterVolume(), ctx.currentTime, 0.14);
    }
    applyAudioElementVolume();
  }

  function startSynth() {
    ensureContext();
    if (audioEl && !audioEl.paused) {
      audioEl.pause();
    }
    activeSource = 'synth';
    if (!synthPlaying) {
      synthPlaying = true;
      startSynthTimers();
    }
    emitSynthState();
    emitTrackState();
  }

  function stopSynth() {
    synthPlaying = false;
    stopSynthTimers();
    clearPadNodes();
    emitSynthState();
  }

  function togglePlayback() {
    if (activeSource === 'track' && currentTrack) {
      if (trackPlaying) pauseTrack();
      else playCurrentTrack();
      return;
    }
    if (synthPlaying) stopSynth();
    else startSynth();
  }

  function setSoundscape(idx) {
    soundscapeIndex = Math.max(0, idx | 0);
    chordStep = 0;
    if (synthPlaying) {
      clearPadNodes();
      startSynthTimers();
    }
    emitSynthState();
  }

  function setTuning(hz) {
    const allowed = [432, 528, 440];
    tuningHz = allowed.includes(Number(hz)) ? Number(hz) : 432;
    if (synthPlaying && ctx) {
      clearPadNodes();
      triggerPadChord();
    }
    emitSynthState();
  }

  function playChime(nx, ny) {
    if (!chimesEnabled) return;
    const nowMs = Date.now();
    if (nowMs - lastChimeAt < 95) return;
    lastChimeAt = nowMs;

    const c = ensureContext();
    if (!c) return;
    const sc = getSoundscape();
    const scale = (sc && sc.arp) || [12, 14, 16, 19, 21, 24, 26];
    const idx = Math.min(scale.length - 1, Math.max(0, Math.floor((nx || 0.5) * scale.length)));
    const octBoost = (ny != null && ny < 0.35) ? 12 : 0;
    const freq = midiToFreq((sc ? sc.rootMidi : 48) + scale[idx] + octBoost);

    const now = c.currentTime;
    const osc = c.createOscillator();
    const overtone = c.createOscillator();
    const gain = c.createGain();
    const overGain = c.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2.002, now);
    overGain.gain.value = 0.2;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(chimeGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 2.0);
    overtone.stop(now + 2.0);
  }

  function playBreathCue(phase) {
    const c = ensureContext();
    if (!c) return;
    const map = {
      inhale: [60, 64, 67],
      hold: [67, 71],
      exhale: [64, 60, 55],
      done: [60, 64, 67, 72]
    };
    const notes = map[phase] || map.inhale;
    const now = c.currentTime;
    notes.forEach((midi, i) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiToFreq(midi), now + i * 0.14);
      gain.gain.setValueAtTime(0.0001, now + i * 0.14);
      gain.gain.linearRampToValueAtTime(0.09, now + i * 0.14 + 0.09);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 2.1);
      osc.connect(gain);
      gain.connect(chimeGain);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 2.2);
    });
  }

  /* --- Reproductor de Musica Extra --- */
  function setTrackList(list) {
    trackList = Array.isArray(list) ? list.slice() : [];
    if (currentTrack) {
      const idx = trackList.findIndex((t) => t.id === currentTrack.id);
      currentTrackIndex = idx;
      if (idx === -1) {
        pauseTrack();
        revokeActiveObjectUrl();
        currentTrack = null;
      }
    } else if (trackList.length > 0 && currentTrackIndex === -1) {
      currentTrackIndex = 0;
      currentTrack = trackList[0];
    }
    emitTrackState();
  }

  function revokeActiveObjectUrl() {
    if (activeObjectUrl) {
      try { URL.revokeObjectURL(activeObjectUrl); } catch (_err) { /* noop */ }
      activeObjectUrl = null;
    }
  }

  function loadTrackByIndex(index, autoPlay) {
    if (!trackList.length) return;
    const safeIdx = ((index % trackList.length) + trackList.length) % trackList.length;
    const track = trackList[safeIdx];
    const el = ensureAudioElement();
    connectAudioElementToAnalyser();

    currentTrackIndex = safeIdx;
    currentTrack = track;
    revokeActiveObjectUrl();

    let src = track.src || '';
    if (track.blob) {
      activeObjectUrl = URL.createObjectURL(track.blob);
      src = activeObjectUrl;
    }
    el.src = src;
    el.load();

    if (autoPlay) {
      stopSynth();
      activeSource = 'track';
      el.play()
        .then(() => emitTrackState())
        .catch(() => emitTrackState('Toca Play para iniciar esta canción.'));
    } else {
      emitTrackState();
    }
  }

  function playCurrentTrack() {
    if (!trackList.length) return;
    if (!currentTrack || currentTrackIndex < 0) {
      loadTrackByIndex(0, true);
      return;
    }
    const el = ensureAudioElement();
    connectAudioElementToAnalyser();
    if (!el.src) {
      loadTrackByIndex(currentTrackIndex, true);
      return;
    }
    stopSynth();
    activeSource = 'track';
    el.play()
      .then(() => emitTrackState())
      .catch(() => emitTrackState('Toca Play nuevamente para permitir el audio.'));
  }

  function pauseTrack() {
    if (audioEl && !audioEl.paused) {
      audioEl.pause();
    }
    trackPlaying = false;
    emitTrackState();
  }

  function nextTrack(autoPlay) {
    if (!trackList.length) return;
    loadTrackByIndex(currentTrackIndex + 1, autoPlay !== false);
  }

  function prevTrack(autoPlay) {
    if (!trackList.length) return;
    loadTrackByIndex(currentTrackIndex - 1, autoPlay !== false);
  }

  function seekTrack(ratio) {
    if (!audioEl || !isFinite(audioEl.duration) || audioEl.duration <= 0) return;
    audioEl.currentTime = Math.max(0, Math.min(1, ratio)) * audioEl.duration;
    emitTrackProgress();
  }

  function getAudioData() {
    const t = performance.now() * 0.001;
    const isAnyPlaying = synthPlaying || trackPlaying;
    if (!analyser || !isAnyPlaying) {
      const pulse = 0.14 + 0.06 * Math.sin(t * 0.85);
      const bins = new Float32Array(64);
      for (let i = 0; i < 64; i++) {
        bins[i] = 0.08 + 0.07 * Math.sin(t * 1.1 + i * 0.28);
      }
      return {
        bass: pulse,
        mid: pulse * 0.78,
        high: pulse * 0.55,
        energy: pulse * 0.8,
        bins,
        isPlaying: false,
        activeSource
      };
    }

    analyser.getByteFrequencyData(freqData);
    let bass = 0, mid = 0, high = 0;
    for (let i = 0; i < 12; i++) bass += freqData[i];
    for (let i = 12; i < 48; i++) mid += freqData[i];
    for (let i = 48; i < 96; i++) high += freqData[i];

    bass = Math.min(1, (bass / (12 * 255)) * 1.65);
    mid = Math.min(1, (mid / (36 * 255)) * 1.9);
    high = Math.min(1, (high / (48 * 255)) * 2.35);
    const energy = Math.min(1, bass * 0.45 + mid * 0.35 + high * 0.2);

    const bins = new Float32Array(64);
    for (let i = 0; i < 64; i++) {
      bins[i] = Math.min(1, ((freqData[i] || 0) / 255) * 1.35);
    }
    return { bass, mid, high, energy, bins, isPlaying: true, activeSource };
  }

  function emitSynthState() {
    if (typeof onSynthStateChange === 'function') {
      onSynthStateChange({
        synthPlaying,
        trackPlaying,
        isAnyPlaying: synthPlaying || trackPlaying,
        activeSource,
        soundscapeIndex,
        tuningHz,
        rainEnabled,
        chimesEnabled,
        volume
      });
    }
  }

  function emitTrackProgress() {
    if (typeof onTrackProgress === 'function') {
      onTrackProgress({
        currentTime: audioEl && isFinite(audioEl.currentTime) ? audioEl.currentTime : 0,
        duration: audioEl && isFinite(audioEl.duration) ? audioEl.duration : 0
      });
    }
  }

  function emitTrackState(errorMsg) {
    if (typeof onTrackStateChange === 'function') {
      onTrackStateChange({
        track: currentTrack,
        index: currentTrackIndex,
        count: trackList.length,
        playing: trackPlaying,
        currentTime: audioEl && isFinite(audioEl.currentTime) ? audioEl.currentTime : 0,
        duration: audioEl && isFinite(audioEl.duration) ? audioEl.duration : 0,
        error: errorMsg || null
      });
    }
  }

  function pauseForBfcache() {
    stopSynth();
    pauseTrack();
    stopRainNoiseImmediate();
  }

  function destroy() {
    pauseForBfcache();
    revokeActiveObjectUrl();
    if (ctx) {
      ctx.close().catch(() => {});
      ctx = null;
      mediaSourceRouted = false;
    }
  }

  window.addEventListener('pagehide', (e) => {
    if (e && e.persisted) pauseForBfcache();
    else destroy();
  });

  /* --- Voz TTS en Español con auto-ducking --- */
  let speaking = false;
  let onSpeechChange = null;

  function pickSpanishVoice() {
    if (!('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;
    const preferred = voices.find((v) => /es[-_](US|MX|ES|CO|VE|419)/i.test(v.lang) && /natural|google|monica|paulina|sabina|helena|sofia/i.test(v.name));
    if (preferred) return preferred;
    return voices.find((v) => /^es/i.test(v.lang)) || null;
  }

  function stopSpeech() {
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (_err) { /* noop */ }
    }
    speaking = false;
    setDucked(false);
    if (typeof onSpeechChange === 'function') onSpeechChange(false);
  }

  function speakText(text, onDone) {
    if (!('speechSynthesis' in window) || !text) {
      if (typeof onDone === 'function') onDone(false);
      return false;
    }
    stopSpeech();
    const utter = new SpeechSynthesisUtterance(String(text));
    const voice = pickSpanishVoice();
    if (voice) utter.voice = voice;
    utter.lang = voice ? voice.lang : 'es-ES';
    utter.rate = 0.94;
    utter.pitch = 1.02;

    utter.onstart = () => {
      speaking = true;
      setDucked(true);
      if (typeof onSpeechChange === 'function') onSpeechChange(true);
    };
    const finalize = () => {
      speaking = false;
      setDucked(false);
      if (typeof onSpeechChange === 'function') onSpeechChange(false);
      if (typeof onDone === 'function') onDone(true);
    };
    utter.onend = finalize;
    utter.onerror = finalize;

    try {
      window.speechSynthesis.speak(utter);
      return true;
    } catch (_err) {
      finalize();
      return false;
    }
  }

  window.LupyAudio = {
    startSynth,
    stopSynth,
    togglePlayback,
    setSoundscape,
    setTuning,
    setRain,
    setChimes,
    setVolume,
    setDucked,
    playChime,
    playBreathCue,
    setTrackList,
    loadTrackByIndex,
    playCurrentTrack,
    pauseTrack,
    nextTrack,
    prevTrack,
    seekTrack,
    getAudioData,
    midiToFreq,
    setCallbacks: (cbs) => {
      if (cbs && cbs.onSynthStateChange) onSynthStateChange = cbs.onSynthStateChange;
      if (cbs && cbs.onTrackStateChange) onTrackStateChange = cbs.onTrackStateChange;
      if (cbs && cbs.onTrackProgress) onTrackProgress = cbs.onTrackProgress;
    },
    getState: () => ({
      synthPlaying,
      trackPlaying,
      isAnyPlaying: synthPlaying || trackPlaying,
      activeSource,
      soundscapeIndex,
      tuningHz,
      rainEnabled,
      chimesEnabled,
      volume,
      currentTrack,
      mediaSourceRouted
    }),
    destroy
  };

  window.LupySpeech = {
    isSupported: () => 'speechSynthesis' in window,
    isSpeaking: () => speaking,
    speak: speakText,
    stop: stopSpeech,
    setCallback: (fn) => { onSpeechChange = fn; }
  };
})(window);
