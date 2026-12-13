// Timeline UI: single continuous slider + play/pause + speed, with the
// phase and date integrated into the timeline bar (no phase buttons, no
// text box behind the timeline).

import { simState, T_TOTAL, phaseLabel, dateLabel, phaseProgress, T_INTERSEISMIC, T_RUPTURE, T_TSUNAMI } from '../simulation/clock.js';

export function initUI() {
  const slider = document.getElementById('timeSlider');
  const playBtn = document.getElementById('playBtn');
  const speedBtn = document.getElementById('speedBtn');
  const phaseEl = document.getElementById('phaseLabel');
  const dateEl = document.getElementById('dateLabel');

  slider.max = String(T_TOTAL);

  function setPlaying(p) {
    simState.playing = p;
    playBtn.innerHTML = p ? '&#10074;&#10074;' : '&#9654;';
  }

  playBtn.addEventListener('click', () => {
    if (!simState.playing && simState.t >= T_TOTAL) simState.t = 0;
    setPlaying(!simState.playing);
  });

  speedBtn.addEventListener('click', () => {
    const speeds = [1, 2, 4, 8];
    simState.speed = speeds[(speeds.indexOf(simState.speed) + 1) % speeds.length];
    speedBtn.textContent = `${simState.speed}&times;`.replace('&times;', '×');
  });

  slider.addEventListener('input', () => {
    simState.t = Number(slider.value);
    setPlaying(false);
  });

  function update() {
    if (document.activeElement !== slider) {
      slider.value = String(simState.t);
    }
    phaseEl.textContent = phaseLabel(simState.phase);
    dateEl.textContent = dateLabel(simState.t);
  }

  setPlaying(true);
  return { update };
}
