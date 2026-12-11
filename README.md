# EngLearn

**Inglés con cultura, un día a la vez.** La interfaz está en inglés; los significados y explicaciones, en español. Una app web para el celular que entrega una cápsula diaria (*Daily Drop*) con historia, arte, cine y música en inglés, a tu nivel y un poco más arriba.

Funciona sin servidor ni instalación: se publica gratis con **GitHub Pages** y se agrega a la pantalla de inicio del teléfono como si fuera una app.

---

## Qué hace

Cada día tiene cinco partes, pensadas para 15 a 20 minutos:

| # | Parte | Qué haces |
|---|---|---|
| 1 | **Cultural hook** | Lees una historia real en inglés. Tocas las expresiones subrayadas para ver su significado. Puedes escucharla en voz alta. |
| 2 | **Word & phrase vault** | Ves 6 expresiones nativas con pronunciación figurada, significado y dos ejemplos (vida diaria y cine o música). |
| 3 | **Media del día** | Recibes una canción, escena o podcast con lo que debes notar exactamente, más una mini-regla de gramática. |
| 4 | **Micro-reto** | Respondes en inglés, escribiendo o dictando. La app marca en vivo si usaste las expresiones y te corrige con «Dijiste → Natural». |
| 5 | **Cierre** | Guardas el progreso y se genera tu **Daily Log** en Markdown o JSON, listo para subir a este repositorio. |

Además:

- **Bóveda con repaso espaciado.** Cada expresión vuelve a los 1, 2, 4, 7, 15 y 30 días mientras la recuerdes.
- **Progresión.** El nivel sube un escalón cada 3 días (A2+ → B1− → B1 → …).
- **Funciona sin conexión** después de la primera visita.
- **Modo claro y oscuro**, y letra grande opcional.

### Sin IA o con IA

| | Sin clave | Con tu clave de Claude |
|---|---|---|
| Cápsulas | 7 días curados | Una cápsula nueva cada día, sin fin |
| Corrección del reto | Revisión básica de errores típicos | Corrección completa y versión natural de tu texto |
| «¿Qué significa…?» | Busca en tu bóveda | Pregunta lo que quieras |

---

## Publicarla en GitHub Pages (una sola vez)

1. **Crea un repositorio** en GitHub, por ejemplo `englearn`.
   - Con una cuenta gratuita, GitHub Pages necesita un repositorio **público**. Tus Daily Logs también serán públicos. Si prefieres que sean privados, usa un segundo repositorio privado solo para los logs (ver abajo).
2. **Sube los archivos.** En el repositorio: *Add file → Upload files* y arrastra todo el contenido de esta carpeta (incluido `.nojekyll`). Luego *Commit changes*.
3. **Activa Pages.** *Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `(root)` → Save*.
4. Espera uno o dos minutos y abre en tu celular:
   `https://juancho-meching.github.io/englearn/`
5. **Instálala en el teléfono:**
   - **iPhone (Safari):** botón Compartir → *Agregar a inicio*.
   - **Android (Chrome):** menú ⋮ → *Instalar app* o *Agregar a pantalla principal*.

## Guardar el progreso en GitHub desde el celular

1. En la app, ve a **Ajustes → GitHub** y escribe `Juancho-meching/englearn` (o el repositorio privado de logs).
2. Al terminar cada día, toca **Guardar progreso → Crear archivo en GitHub**.
3. Se abre GitHub con el archivo `logs/AAAA-MM-DD-dia-NN.md` ya escrito. Solo toca **Commit changes**.

También puedes copiar el log o compartirlo con el botón del sistema.

## Activar el modo IA (opcional)

1. Crea una cuenta en [console.anthropic.com](https://console.anthropic.com), agrega saldo y crea una **API key**.
2. **Pon un límite de gasto mensual** en la consola. Una cápsula diaria más las correcciones cuesta muy poco, pero el límite te protege.
3. En la app: **Ajustes → Modo IA**, pega la clave y elige el modelo (Opus 5.5 recomendado; Haiku 5.5 si quieres gastar menos).

**Seguridad de la clave:**

- Se guarda solo en el almacenamiento local de tu teléfono y viaja únicamente a `api.anthropic.com`.
- **Nunca** la pegues en un archivo del repositorio ni en un commit.
- El respaldo exportado no incluye la clave.
- Si pierdes el teléfono, revoca la clave desde la consola.

---

## Estructura

```
englearn/
├── index.html            Entrada de la app
├── manifest.webmanifest  Datos para instalarla en el teléfono
├── sw.js                 Funcionamiento sin conexión
├── css/app.css           Estructura y componentes
├── css/acid.css          Identidad «Digital ácido» (colores, tipografías, neón por tema)
├── js/
│   ├── app.js            Interfaz y navegación (Hoy, Juegos, Bóveda, Progreso, Ajustes)
│   ├── ui.js             Íconos, hojas, voz y avisos compartidos
│   ├── games.js          Minijuegos: Match, Verdadero o falso, Completa la frase, Escucha y escribe
│   ├── trivia.js         Datos culturales para «¿Verdadero o falso?» (agrega los tuyos)
│   ├── content.js        Une las 3 semanas de cápsulas
│   ├── explore.js        Explorar: áreas, selección del día y filtros
│   ├── explore-a.js      Recomendaciones: cine, música, arte, diseño, mitología, inglés
│   ├── explore-b.js      Recomendaciones: historia, ciencia, tecnología, deporte, gastronomía, sociedad
│   ├── drops.js          Semana 1: días 1–7
│   ├── drops-w2.js       Semana 2: días 8–14
│   ├── drops-w3.js       Semana 3: días 15–21
│   ├── store.js          Progreso, niveles, repaso espaciado, XP y logros
│   ├── review.js         Revisión básica sin IA
│   └── ai.js             Modo IA con el SDK oficial de Anthropic
├── icons/                Íconos de la app
└── logs/                 Aquí se guardan tus Daily Logs
```

## Personalizar

- **Agregar cápsulas curadas:** crea `js/drops-w4.js` con el mismo formato y súmalo en `js/content.js`. Marca las expresiones en el texto con `[[id|texto visible]]`.
- **Agregar datos curiosos:** añade un objeto a `js/trivia.js` con la frase en inglés, si es verdadera o falsa y la explicación. Marca las palabras difíciles con `[[clave|texto]]` y pon su traducción en `gloss`.
- **Agregar recomendaciones:** añade un objeto a `js/explore-a.js` o `js/explore-b.js` (área, tipo, título, por qué y enlace o búsqueda).
- **Música:** los enlaces abren Apple Music (o Apple TV y Apple Podcasts según el tipo), además de YouTube.
- **Después de cambiar archivos:** sube el número de `VERSION` en `sw.js` (por ejemplo `cf-v6`) para que el teléfono descargue la versión nueva.

## Probar en la computadora

Los módulos de JavaScript necesitan un servidor local (abrir `index.html` con doble clic no funciona):

```bash
python -m http.server 8000
```

Luego abre `http://localhost:8000`.

## Privacidad

Tu progreso vive en el navegador de tu teléfono. La app no tiene servidor propio ni analítica. Solo se conecta a Google Fonts, a `esm.sh` (para cargar el SDK cuando usas el modo IA) y a la API de Claude si activas el modo IA.
