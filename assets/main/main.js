// Card entrance
const observer = new IntersectionObserver((entries) => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); observer.unobserve(e.target); } });
}, { threshold: 0.15 });
document.querySelectorAll('.hero-card').forEach(c => observer.observe(c));

// === IMAGE PROTECTION ===
// Disable right-click on images
document.addEventListener('contextmenu', function(e) {
  if (e.target.tagName === 'IMG' || e.target.closest('.card-image-wrap')) {
    e.preventDefault();
  }
});

// Disable drag on images
document.querySelectorAll('img').forEach(img => {
  img.setAttribute('draggable', 'false');
  img.addEventListener('dragstart', e => e.preventDefault());
});

// Disable long-press save on mobile
document.addEventListener('touchstart', function(e) {
  if (e.target.tagName === 'IMG') {
    e.target.style.pointerEvents = 'none';
    setTimeout(() => { e.target.style.pointerEvents = 'auto'; }, 300);
  }
});

// Block common keyboard shortcuts for saving
document.addEventListener('keydown', function(e) {
  if (e.ctrlKey && (e.key === 's' || e.key === 'S' || e.key === 'u' || e.key === 'U')) {
    e.preventDefault();
  }
});
