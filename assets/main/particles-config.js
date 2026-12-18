particlesJS('particles-js', {
  particles: {
    number: { value: 100, density: { enable: true, value_area: 900 } },
    color: { value: ["#00ffff", "#ff00ff", "#00ff88"] },
    shape: { type: "circle" },
    opacity: { value: 0.4, random: true, anim: { enable: true, speed: 1, opacity_min: 0.1 } },
    size: { value: 2.5, random: true },
    line_linked: { enable: true, distance: 130, color: "#00ffff", opacity: 0.15, width: 1 },
    move: { enable: true, speed: 1.8, direction: "none", random: true, out_mode: "out" }
  },
  interactivity: {
    detect_on: "canvas",
    events: {
      onhover: { enable: true, mode: "grab" },
      onclick: { enable: true, mode: "push" }
    },
    modes: {
      grab: { distance: 180, line_linked: { opacity: 0.5 } },
      push: { particles_nb: 4 }
    }
  },
  retina_detect: true
});
