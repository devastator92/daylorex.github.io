# Camino a la Pawstral 2027

Bitácora personal para Rexus y Daikeru. Plan estimado en CLP: cuatro cuotas de $75.000 (diciembre 2026 a marzo 2027), cinco cuotas de $65.000 (abril a agosto), total $625.000 por persona y $1.250.000 entre ambos.

## Probar ahora
Extrae el ZIP y abre index.html. Marca las cuotas completas. Los cambios se guardan en el almacenamiento local del navegador, que no se comparte con otros dispositivos. Conserva un respaldo JSON con Descargar respaldo. El historial local puede borrarse al limpiar datos del sitio o usar modo incógnito.

## Publicar y sincronizar (Daikeru)
1. Crea o elige un proyecto Supabase dedicado a este plan. No uses credenciales privadas en el frontend.
2. En Authentication > Users crea dos cuentas con correo y contraseña fuertes. Deshabilita el registro público si no es necesario.
3. Ejecuta supabase.sql en SQL Editor. Copia los UUID de ambos usuarios en la última instrucción de ese archivo, descoméntala y ejecútala por separado. Esto autoriza solo estas dos cuentas; ambas pueden registrar cuotas de cualquiera de los dos.
4. Desde el panel de Supabase, copia Project URL y la clave publicable (o anon) a config.js. Nunca uses service_role, secret key o contraseñas en el código. La URL debe ser HTTPS.
5. Sube index.html, style.css, app.js, config.js y assets/ al directorio raíz del repositorio. Activa GitHub Pages desde Settings > Pages y selecciona la rama y directorio correspondientes. El código también funciona en otro alojamiento estático.
6. Abre la URL de Pages, inicia sesión desde dos navegadores distintos y marca una cuota de prueba. En el segundo navegador pulsa Actualizar o espera hasta 20 segundos. Desmárcala luego de la prueba.
7. Las marcas realizadas antes de configurar Supabase son locales y no se migran automáticamente. Anótalas y vuelve a marcarlas tras iniciar sesión. La base de datos es el registro compartido; garantiza acceso y mantén copias de respaldo.

No se ha creado ni conectado un proyecto Supabase ni un repositorio remoto. La integración y la sincronización de dos dispositivos requieren completar la configuración. El fondo es una ilustración original no oficial y los sprites provienen de los archivos de personajes del usuario. No es una página oficial de Pawstral.
