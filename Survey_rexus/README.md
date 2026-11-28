# Autoevaluación 2026 — versión 0.3 de pruebas
Sin Docker. Abrir index.html para probar el cuestionario sin guardar datos.
## Instalación
1. Crear un proyecto Supabase nuevo y ejecutar schema.sql en SQL Editor.
2. Crear manualmente el usuario administrador en Authentication > Users, con correo propio y contraseña nueva. Desactivar registro público. Copiar su UUID y ejecutar: `insert into public.ev_admins(uid) values ('UUID_DEL_ADMIN');`
3. Completar config.js con URL del proyecto, clave publishable/anon y correo de administrador. Nunca usar service_role ni publicar contraseñas. El nombre de acceso en la interfaz es Rexus.
4. Subir index.html y config.js a GitHub Pages. No subir datos de guardias al repositorio.
5. Ingresar como administrador, registrar guardias ficticios, abrir encuesta y probar envíos simultáneos, duplicados, cierre y permisos. Imprimir desde el panel para PDF.
## Límites
No se ha ejecutado el SQL contra Supabase real. Revisar antes de producción. El RUT solo no autentica identidad: cualquiera que lo conozca podría votar por otro o consultar su nombre. Para producción añadir PIN individual o autenticación, limitación de intentos y validación de dígito verificador. No usar datos reales hasta aprobar estos controles y la política de privacidad interna. Los votos se guardan sin RUT ni fecha explícita, separados de participación, pero operadores de infraestructura y grupos pequeños pueden inferir identidades. Resultados ocultos hasta tres votos; se recomienda revisar el umbral y publicar resultados solo al cierre. No se incluye logo oficial. No hay recuperación de contraseña desde la interfaz; usar Supabase. No cambiar RUT de un guardia que ya votó.
