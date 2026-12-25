export function PrivacidadPage() {
  return (
    <article className="flex max-w-2xl flex-col gap-4">
      <h1 tabIndex={-1} className="text-2xl font-extrabold tracking-tight">Privacidad</h1>
      <p>HexenColor funciona por completo en tu navegador. No hay cuentas, servidor propio ni base de datos externa.</p>
      <ul className="list-disc space-y-2 pl-5">
        <li>Tus paletas, su historial, los degradados y las mallas se guardan en este navegador (IndexedDB). El tema elegido se guarda en localStorage. Todo lleva el prefijo «hexencolor».</li>
        <li>Las imágenes que analizas se procesan en tu equipo y no se suben ni se guardan.</li>
        <li>No usamos cookies, rastreadores, analítica ni publicidad, y no recopilamos datos personales.</li>
        <li>Los enlaces para compartir llevan la paleta después del «#» de la dirección, una parte que el navegador no envía al servidor.</li>
        <li>El sitio no pide recursos a terceros: la tipografía y la lista de nombres de colores se sirven desde aquí.</li>
      </ul>
      <p>Si borras los datos del navegador, usas modo incógnito o cambias de equipo, tus paletas no estarán. Descarga un respaldo desde Guardadas.</p>
    </article>
  );
}

export function PendientePage({ title }: { title: string }) {
  return (
    <div className="flex flex-col gap-4">
      <h1 tabIndex={-1} className="text-2xl font-extrabold tracking-tight">{title}</h1>
      <p className="text-muted">Esta sección está en construcción.</p>
    </div>
  );
}
