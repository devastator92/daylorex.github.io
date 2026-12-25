// Se ejecuta en <head>, antes de pintar: aplica el tema guardado o el del sistema.
(function () {
  var elegido = 'sistema';
  try {
    elegido = localStorage.getItem('hexencolor:tema') || 'sistema';
  } catch (e) {}
  var oscuro = elegido === 'oscuro' || (elegido !== 'claro' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-theme', oscuro ? 'oscuro' : 'claro');
})();
