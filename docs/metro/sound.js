'use strict';

// Zvuky jízdy. Gong, jízda a zastavení se skládají v prohlížeči (Web Audio). Hlášení „Ukončete výstup a nástup,
// dveře se zavírají“ je doors.mp3, výřez z nahrávky z pražského metra (autor Elya, licence CC0):
// https://commons.wikimedia.org/wiki/File:Metro_Prague_Praha_Prag_–_Ukončete,_prosím,_výstup_a_nástup,_dveře_se_zavírají.ogg
const sound = (() => {
  const Context = window.AudioContext || window.webkitAudioContext;
  const context = Context ? new Context() : null;
  const doors = new Audio('doors.mp3');
  doors.preload = 'auto';
  let output = null;    // všechny právě znějící zvuky, odpojením ztichnou
  let unlocked = false;
  let watchdog = null;

  // Prohlížeč pustí zvuk až po doteku, proto se zvuk odemkne při prvním
  function unlock() {
    if (context && context.state !== 'running') context.resume();
    if (unlocked) return;
    unlocked = true;
    doors.muted = true;
    doors.play().then(() => {
      // Hlášení mezitím mohlo začít doopravdy
      if (!doors.muted) return;
      doors.pause();
      doors.currentTime = 0;
    }).catch(() => { unlocked = false; });
  }
  for (const name of ['pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(name, unlock);

  function target() {
    if (!output) {
      output = context.createGain();
      output.connect(context.destination);
    }
    return output;
  }

  // Hlasitost v čase: body [sekundy od začátku, hlasitost]
  function envelope(start, points) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, start);
    for (const [time, volume] of points) gain.gain.linearRampToValueAtTime(volume, start + time);
    gain.connect(target());
    return gain;
  }

  function tone(type, frequency, start, length, into) {
    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.connect(into);
    oscillator.start(start);
    oscillator.stop(start + length);
    return oscillator;
  }

  function noise(start, length, filterType, frequency, into) {
    const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = frequency;
    source.connect(filter);
    filter.connect(into);
    source.start(start);
    source.stop(start + length);
  }

  // Dva tóny zvonku
  function gong() {
    if (!context) return;
    [[659, 0], [523, .45]].forEach(([frequency, delay]) => {
      const start = context.currentTime + delay;
      for (const [multiple, volume] of [[1, .3], [2, .09], [3, .04]]) {
        tone('sine', frequency * multiple, start, 1.2, envelope(start, [[.01, volume], [.4, volume * .4], [1.2, 0]]));
      }
    });
  }

  // Přehraje hlášení a pak zavolá done. Když přehrát nejde nebo se přehrávání zasekne, jízda pokračuje bez něj.
  function announce(done) {
    const finish = () => {
      silence();
      done();
    };
    doors.muted = false;
    doors.currentTime = 0;
    doors.onended = finish;
    // Hlášení trvá 4,2 s
    watchdog = setTimeout(finish, 6000);
    doors.play().catch((error) => {
      // AbortError znamená, že hlášení zastavilo stop()
      if (error.name !== 'AbortError' && doors.onended === finish) finish();
    });
  }

  function silence() {
    clearTimeout(watchdog);
    doors.onended = null;
    if (!doors.muted) doors.pause();
  }

  // Rozjezd, jízda a zabrzdění, celé trvá seconds a pak zasyčí vzduch
  function ride(seconds) {
    if (!context) return;
    const start = context.currentTime;
    const brake = seconds - 1.1;

    // Hučení v tunelu
    noise(start, seconds, 'lowpass', 260, envelope(start, [[.8, .5], [brake, .5], [seconds, 0]]));

    // Kvílení motorů, s rychlostí stoupá a při brzdění klesá
    const filter = context.createBiquadFilter();
    filter.frequency.value = 900;
    filter.connect(envelope(start, [[.4, .07], [brake, .06], [seconds, 0]]));
    for (const pitch of [1, 1.5]) {
      const motor = tone('sawtooth', 90 * pitch, start, seconds, filter);
      motor.frequency.exponentialRampToValueAtTime(420 * pitch, start + seconds * .55);
      motor.frequency.setValueAtTime(420 * pitch, start + brake);
      motor.frequency.exponentialRampToValueAtTime(80 * pitch, start + seconds);
    }

    // Klapání kol na spojích kolejnic, vždy dvakrát po sobě
    for (let time = .7; time < brake; time += .6) {
      for (const at of [start + time, start + time + .13]) {
        noise(at, .06, 'lowpass', 900, envelope(at, [[.005, .45], [.06, 0]]));
      }
    }

    // Pískot brzd a po zastavení vypuštění vzduchu
    const squeal = envelope(start + brake, [[.25, .04], [.9, .03], [1.1, 0]]);
    tone('sine', 2300, start + brake, 1.1, squeal).frequency.linearRampToValueAtTime(1900, start + seconds);
    const end = start + seconds + .15;
    noise(end, .8, 'highpass', 3000, envelope(end, [[.03, .18], [.8, 0]]));
  }

  function stop() {
    silence();
    if (output) output.disconnect();
    output = null;
  }

  return { gong, announce, ride, stop };
})();
