<h1 align="center">ＤＡＹＬＯＲＥＸ</h1>

<p align="center">
  <samp>// CYBERPAW DIVISION · FURRY OPERATIVES //</samp><br><br>
  <strong>Un escuadrón. Una misión. Sin límites.</strong>
</p>

<p align="center">
  <a href="https://daylorex.cl/"><strong>Entrar a Daylorex</strong></a> ·
  <a href="https://daylorex.cl/#lore">Leer la transmisión</a> ·
  <a href="https://daylorex.cl/legacy/">Explorar Valiren Collection</a>
</p>

## Escuadrón activo

| Rexus | Daikeru CS | Nylo | Daikeru CW | Claw | Hoomi |
|:---:|:---:|:---:|:---:|:---:|:---:|
| <img src="assets/main/RexusGTA2-768.webp" alt="Rexus, lobo zorro de pelaje azul" width="100" height="160" style="object-fit: cover; object-position: center;" /> | <img src="assets/main/DaikerucsGTA-768.webp" alt="Daikeru CS, de ojos rojos y pelaje eléctrico" width="100" height="160" style="object-fit: cover; object-position: center;" /> | <img src="assets/main/NyloGTA-768.webp" alt="Nylo, conejo de pelaje crema y ojos naranja ámbar" width="100" height="160" style="object-fit: cover; object-position: center;" /> | <img src="assets/main/DaikerucwGTA-768.webp" alt="Daikeru CW, lobo gris con un ojo cian y otro amarillo" width="100" height="160" style="object-fit: cover; object-position: center;" /> | <img src="assets/main/ClawGTA-768.webp" alt="Claw, cuervo de ojos verdes con abrigo esmeralda" width="100" height="160" style="object-fit: cover; object-position: center;" /> | <img src="assets/main/HoomiGTA-768.webp" alt="Hoomi, búho antropomórfico de estética ultravioleta" width="100" height="160" style="object-fit: cover; object-position: center;" /> |
| Guardián protector | Catalizador de anomalías | Observador silencioso | Forma original y protector | Archivista del Reverso | Observador |

En las ciudades de Daylorex mandan las corporaciones. Al otro lado de la fractura, las emociones toman forma. Los agentes de **Cyberpaw Division** sobrevivieron al encuentro de esos dos mundos. Ahora les toca decidir cuándo intervenir.

> «Si el mundo quiere convertirme en ruido… haré que el ruido aprenda a sentir.»  
> — Daikeru CS

[Explora las fichas del escuadrón](https://daylorex.cl/#heroes) para conocer sus historias, habilidades y anomalías.

## Detrás de la pantalla

Este repositorio contiene la portada de [daylorex.cl](https://daylorex.cl/) y el [archivo Legacy](legacy/), que reúne [Valiren Origins](legacy/furrydefense/) y [Valiren Survival](legacy/valirensurvival/). GitHub Pages publica el sitio estático y Cloudflare gestiona la entrega en producción.

- **Movimiento.** El fondo de partículas y los efectos de interferencia respetan la preferencia de movimiento reducido. El botón de la esquina inferior derecha permite cambiarla para el sitio y guarda la elección en el navegador.
- **Ilustraciones.** El navegador elige entre imágenes AVIF de 480, 768 y 1024 px. Cada personaje conserva un respaldo WebP.
- **Carga inicial.** La portada incluye los estilos en el HTML y difiere la ejecución de los scripts. Las URL de los recursos locales llevan una versión basada en su contenido.

## Desarrollo local

Con Git y Python 3, ejecuta estos comandos desde una terminal.

```sh
git clone https://github.com/devastator92/daylorex.github.io.git
cd daylorex.github.io
python -m http.server 8000 --bind 127.0.0.1
```

Abre [la portada](http://127.0.0.1:8000/) o [Legacy](http://127.0.0.1:8000/legacy/). En Windows puedes sustituir `python` por `py`. El servidor local permite revisar la interfaz sin reproducir las reglas de Cloudflare.

<details>
<summary><strong>Guía de archivos y publicación</strong></summary>

| Para modificar… | Edita |
|---|---|
| Textos, navegación y fichas | [index.html](index.html) |
| Diseño, colores y animaciones CSS | [styles.css](assets/main/styles.css) |
| Partículas y preferencias de movimiento | [particles-config.js](assets/main/particles-config.js) |
| Entrada de las tarjetas e interacción con imágenes | [main.js](assets/main/main.js) |
| Ilustraciones y favicon | [assets/main/](assets/main/) |
| Selector de juegos | [legacy/index.html](legacy/index.html) |
| Valiren Origins (Furry Defense) | [legacy/furrydefense/](legacy/furrydefense/) |
| Valiren Survival | [legacy/valirensurvival/](legacy/valirensurvival/) |

### Actualizar los recursos de la portada

Edita los estilos en `assets/main/styles.css`. El bloque de estilos de `index.html` se genera a partir de ese archivo.

Desde la raíz del repositorio, prepara los recursos que quieras publicar. Si todos los cambios de `assets/main/` pertenecen a la actualización, ejecuta lo siguiente.

```sh
git add assets/main/
python _tools/version_assets.py
git add index.html
git diff --cached --stat
```

[El script de versionado](_tools/version_assets.py) lee los archivos preparados en Git, actualiza los parámetros `?v=` e integra el CSS en la portada. Si vuelves a modificar un recurso, repite los pasos antes de confirmar los cambios.

Comprueba que las seis fichas carguen en móvil y escritorio, que el botón pause y reactive los efectos y que los enlaces al juego funcionen.

> [!IMPORTANT]
> Si actualizas `particles.js`, revisa el atributo `integrity` de la portada y el hash permitido por la política CSP del Worker. El script de versionado solo actualiza las URL y el CSS.

</details>

---

<p align="center">
  <samp>DAYLOREX · CYBERPAW DIVISION</samp><br>
  <sub>Fondo interactivo con <a href="assets/main/particles.js">particles.js</a> de Vincent Garreau · <a href="assets/main/particles.LICENSE.txt">Licencia MIT de la biblioteca</a></sub>
</p>
