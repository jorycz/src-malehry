'use strict';

// Jemné hluboké ťuknutí při dotyku kartičky: tapSound()
const tapSound = (() => {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return () => {};
  const context = new Context();

  // Prohlížeč pustí zvuk až po doteku
  function unlock() {
    if (context.state !== 'running') context.resume();
  }
  for (const name of ['pointerdown', 'pointerup', 'touchend', 'keydown']) document.addEventListener(name, unlock, true);

  return () => {
    unlock();
    const start = context.currentTime;
    const end = start + .14;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(.35, start + .008);
    gain.gain.exponentialRampToValueAtTime(.001, end);
    gain.connect(context.destination);
    const oscillator = context.createOscillator();
    oscillator.frequency.setValueAtTime(280, start);
    oscillator.frequency.exponentialRampToValueAtTime(130, end);
    oscillator.connect(gain);
    oscillator.start(start);
    oscillator.stop(end);
  };
})();
