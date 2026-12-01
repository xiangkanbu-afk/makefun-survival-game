// Thornwild Hollow — day/night cycle.
// One full day lasts DAY_LENGTH seconds. The first 55% is daylight, then a
// short dusk, then night, then a brief dawn that rolls into the next day.
window.THORN = window.THORN || {};

THORN.DAY_LENGTH = 110;

THORN.createClock = function createClock(startFrac) {
  return { t: (startFrac || 0.12) * THORN.DAY_LENGTH, day: 1 };
};

THORN.advanceClock = function advanceClock(clock, dt) {
  clock.t += dt;
  while (clock.t >= THORN.DAY_LENGTH) { clock.t -= THORN.DAY_LENGTH; clock.day += 1; }
  return clock;
};

// Returns { frac, darkness 0..1, isNight, label } for the current moment.
THORN.phaseOf = function phaseOf(clock) {
  const frac = clock.t / THORN.DAY_LENGTH;
  let darkness;
  if (frac < 0.5) darkness = 0;                       // full day
  else if (frac < 0.58) darkness = (frac - 0.5) / 0.08; // dusk falls
  else if (frac < 0.9) darkness = 1;                  // night
  else darkness = 1 - (frac - 0.9) / 0.1;             // dawn
  const label = frac < 0.5 ? 'Day' : frac < 0.58 ? 'Dusk' : frac < 0.9 ? 'Night' : 'Dawn';
  return { frac, darkness, isNight: frac >= 0.58 && frac < 0.9, label };
};

THORN.clockText = function clockText(clock) {
  const p = THORN.phaseOf(clock);
  const totalMinutes = Math.floor(p.frac * 24 * 60) + 360; // frac 0 is 06:00, first light
  const hour = Math.floor(totalMinutes / 60) % 24;
  const minute = totalMinutes % 60;
  const pad = (v) => String(v).padStart(2, '0');
  return `Day ${clock.day} · ${p.label} ${pad(hour)}:${pad(minute)}`;
};
