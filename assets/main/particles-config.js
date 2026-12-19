(() => {
  const button = document.querySelector('#motion');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'daylorex-motion';
  let choice;
  try { choice = localStorage.getItem(key); } catch {}
  let engine;
  function apply() {
    const active = choice ? choice === 'on' : !preference.matches;
    document.documentElement.dataset.motion = active ? 'on' : 'off';
    button.hidden = false;
    button.setAttribute('aria-pressed', String(active));
    button.textContent = active ? 'Ⅱ  Pausar animaciones' : '▶  Activar animaciones';
    if (!active) {
      if (engine) cancelAnimationFrame(engine.fn.drawAnimFrame);
      return;
    }
    if (engine) {
      cancelAnimationFrame(engine.fn.drawAnimFrame);
      engine.fn.vendors.draw();
    } else if (typeof particlesJS === 'function') {
      start();
      engine = window.pJSDom[0].pJS;
    }
  }
  button.addEventListener('click', () => {
    choice = button.getAttribute('aria-pressed') === 'true' ? 'off' : 'on';
    try { localStorage.setItem(key, choice); } catch {}
    apply();
  });
  preference.addEventListener('change', apply);
  apply();
  function start() {
    particlesJS('particles-js', {
      particles: {
        number: { value: 115, density: { enable: true, value_area: 900 } },
        color: { value: ["#00ffff", "#ff00ff", "#00ff88"] },
        shape: { type: "circle" },
        opacity: { value: 0.65, random: false, anim: { enable: true, speed: 1, opacity_min: 0.32 } },
        size: { value: 2.5, random: true },
        line_linked: { enable: true, distance: 130, color: "#00ffff", opacity: 0.32, width: 1 },
        move: { enable: true, speed: 1.8, direction: "none", random: false, out_mode: "out" }
      },
      interactivity: {
        detect_on: "window",
        events: {
          onhover: { enable: true, mode: "grab" },
          onclick: { enable: false, mode: "push" }
        },
        modes: {
          grab: { distance: 180, line_linked: { opacity: 0.5 } },
          push: { particles_nb: 4 }
        }
      },
      retina_detect: true
    });
  }
})();
