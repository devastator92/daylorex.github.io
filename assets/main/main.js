// Keep cards readable if scripting or IntersectionObserver is unavailable.
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.12 });
  document.documentElement.classList.add('reveal');
  document.querySelectorAll('.hero-card').forEach(card => observer.observe(card));
}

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
