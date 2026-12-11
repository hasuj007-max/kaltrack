# KalTrack

Contador de calorías, peso, medidas y pesas. Es la app personal del usuario, instalada en su iPhone (PWA). Habla en español sencillo y usa kg/cm. Al explicar algo, usa términos simples y un ejemplo con números.

## Archivos
- `index.html`: toda la app (~3,200 líneas, 205 KB). **No lo leas completo.** Busca la sección con `grep -n "/\* =\+ " index.html`. Las secciones son DATOS, GUARDADO COMPACTO, ESTADO, INICIO, COMIDA, EJERCICIO, PESO, GRÁFICAS, PROGRESO, BALANCE DEL DÍA, MEDIDAS, FUERZA, AJUSTES, RESPALDO, ONBOARDING, NUBE y RENDER GLOBAL. Lee solo ese rango. El `<script type="module">` del final solo hace la conexión con Firebase y expone `window.Nube`.
- `sw.js` (caché `kaltrack-v5`), `manifest.webmanifest`, los íconos y `ex2/` (ilustraciones de ejercicios hechas en Google Flow; `ex/` es la carpeta vieja, sin uso).
- `firebase.json`, `firestore.rules` y `.firebaserc` (proyecto `kaltrack-app`).
- `.claude/agents/coach-kaltrack.md`: el subagente coach. Analiza un respaldo con `.claude/coach/analizar.mjs`.
- `.claude/sim/`: el simulador de 3 años de uso (datos de prueba).
- `respaldos/`: respaldos reales del usuario. Están ignorados por git y Firebase, y nunca se suben ni se copian a otro lado.

## Publicar (solo cuando el usuario diga "publícalo", cada vez)
1. `firebase deploy --only hosting --project kaltrack-app` publica la app real en https://kaltrack-app.firebaseapp.com.
2. `git push origin main` sube a github.com/hasuj007-max/kaltrack (público a propósito). Su GitHub Pages solo muestra el aviso "KalTrack se mudó": con `OLD_HOST` ahí no se carga Firebase.
3. Verifica dos cosas:
   - `curl -s "https://kaltrack-app.firebaseapp.com/?cb=$RANDOM" | grep -c "<algo nuevo>"` encuentra el cambio.
   - `/.git/HEAD` y `/.claude/agents/coach-kaltrack.md` dan 404. `**/.*` NO excluye el contenido de las carpetas ocultas, por eso existen las reglas `**/.*/**`, `.git/**` y `.claude/**`.
- El iPhone toma el cambio al cerrar la app por completo y abrirla con internet. El SW es "red primero", y el HTML y `sw.js` van con no-cache.
- iOS solo toma un ícono nuevo si se vuelve a agregar la app a Inicio.

## Probar
- Usa `preview_start "contador-calorias"` (puerto 8742). Si el servidor se apaga, el SW sirve la copia vieja y parece que el cambio no se aplicó.
- **Nunca inicies sesión real de Google**, ni en el preview ni en el simulador, y nunca escribas credenciales. Sin sesión, la nube no corre.
- Datos de prueba: en el preview carga `/.claude/sim/sim3y.js` con un `<script>` y luego corre `SIM3Y(FOODS, LIB_BY, dkey(today()))`. Devuelve `{DB}`: asígnalo a `DB` y llama `migrate()`, `save()` y `renderAll()`. Solo en el preview sin sesión.
- Para el coach, `node .claude/sim/run3y.js <scratchpad>/sim.json` genera un respaldo simulado.
- Simulador iOS: iPhone 17 Pro, `AF6EF2A3-7FD6-48FA-8FD3-B19235F97A6A`.
  - Para instalar la app: Safari → `http://localhost:8742` → ••• → Compartir → Ver más → Agregar a Inicio.
  - Para recargar la app instalada: `xcrun simctl terminate <udid> com.apple.webapp`.
- El viewport del preview es más corto que el real. Para tocar la barra de abajo usa clicks por JS.

## Datos (localStorage `kaltrack_v1`)
- La estructura de `DB`:
  ```
  DB = {goals:{cal,p,c,f,burn}, profile:{weight,target,age,height,sex,act,goalType,steps,sleepH},
        logs:{'AAAA-MM-DD':{foods:[], ex:[]}}, weights:[{d,kg}], measures:[{d,leg,bic,chest,waist}],
        lifts:[{id,ex,d,sets:[{kg,reps}]}], customFoods, customEx, liftEx, favs, recents, celebratedDays, exAdd, onboarded}
  ```
- Cada comida es `{n,e,portion,qty,meal,fid,kcal,p,c,f,grams,unit}`. `qty` es un múltiplo de la porción y `grams` solo existe si se capturó en gramos.
- Se guarda compacto con `packDB`/`unpackDB`, porque Safari limita localStorage a ~2.6 M caracteres cuando hay emoji (3 años de uso ocupan 0.87 M). `save()` tiene try/catch con alerta y banner. En memoria y en el respaldo exportado los datos van completos.
- Reasigna `DB.goals` siempre con `Object.assign({}, DB.goals, …)`. Si no, se pierde `burn`.
- Todo texto que escribe el usuario pasa por `esc()`.

## Catálogo de alimentos
- Los ids son posicionales (`b{cat}_{idx}`). **Agrega solo al final de su categoría**, o crea una categoría nueva al final. Nunca insertes ni reordenes en RAW: el orden visible lo da `FOODS.sort`.
- El usuario pesa todo **crudo**:
  - Las carnes, aves y pescados cocidos están ocultos (`RAW_TWIN` cocido→crudo, `f.hidden`), pero siguen en FOODS para los registros viejos.
  - `migrate()` pasa los favoritos a su versión cruda.
- Valores: USDA SR Legacy por 100 g. El API DEMO_KEY topa a 30 consultas por hora; usa el CSV oficial. Valida con Atwater (4/4/9, ±15%).
- La búsqueda es por inicio de palabra sobre `f.words` (nombre + grupo + `ALIAS` de carnicería).

## Nube (Firebase con login de Google)
- La app debe abrirse en **kaltrack-app.firebaseapp.com**, que es igual al `authDomain`. El login usa popup y la redirección solo como respaldo. El SW no toca otros dominios ni `/__/`.
- Firestore guarda todo como `{u, datos}` en dos lugares:
  - `usuarios/{uid}`: perfil, metas, pesajes, medidas, favoritos y alimentos propios.
  - `usuarios/{uid}/meses/{AAAA-MM}`: comida, ejercicio y pesas.
  - Reglas: solo el dueño accede y `datos` pesa menos de 1 MB.
- La lógica vive en el script clásico (`cloudParts`, `pendingParts`, `mergeFromCloud`, `syncMeta` en `kaltrack_sync`). `mergeFromCloud` reemplaza o une registro por registro. Candados:
  - Lee toda la nube antes de subir.
  - Un teléfono vacío no sobrescribe la nube, salvo con Borrar todo (`permitirVacio`).
  - Cerrar sesión borra el teléfono solo si ya subió todo.
- Trampa de la pantalla negra (oct-2026): la marca `pushing` la libera solo quien la creó. En código async con "marca de ocupado", prueba también el camino que termina sin ningún `await`.

## iPhone / CSS
- En la PWA instalada de iOS 26, html y body miden la pantalla menos la barra de estado (812 de 874). `100dvh` y `position:fixed` no lo arreglan. Lo arregla un JS: si `screen.height - innerHeight` está entre 0 y 100, pone `#app.style.height = screen.height`.
- Los campos van a 16px (si no, iOS hace zoom al tocar), con `touch-action:manipulation`.
- Para un gesto horizontal dentro de algo con scroll usa `touch-action:pan-y` + `setPointerCapture`. Sin eso funciona en escritorio y falla en el iPhone.
- En SVG no uses `var()` dentro de atributos: va en `style` o en una regla CSS (los anillos de Hoy toman su color de `#garc` y `#barc`). Lo que se dibuja desde JS usa la constante `COL`.

## Diseño: estilo "Grafito Brasa" (dic-2026)
En nov-2026 eligió "Grafito" entre tres bocetos. El 6-dic-2026 pidió algo "más innovador" y mandó de referencia una app de gym oscura con acento naranja. Se le hizo el estilo "Brasa", y pidió dejarle **el verde lima original**. Los bocetos (A–J) están en el lienzo de Claude Design https://claude.ai/artifact/8WaNfw2qCRgd3YRKe3W2i8. Reglas:
- **Un solo acento, el lima**: la acción principal (`.btn`, el +, "Registrar otra vez"), el progreso y **lo seleccionado** (día de la tira, chips `.chip2.on`, segmentos `.seg button.on`, pestaña activa de la barra). Ámbar = aviso o mejor día, coral = se pasó o va mal (grasa >110%, superávit si el objetivo es bajar).
- Fondo de `#app` con un brillo lima muy suave arriba a la derecha (`radial-gradient` con `#1c240f`). Tarjetas con `--rad:24px` y borde fino.
- Se permiten degradados solo para oscurecer fotos (`.liftcard::after`) y el fondo. Sin `box-shadow` de color.
- **Sin emojis en títulos, botones, etiquetas ni avisos.** Solo quedan los de alimentos y ejercicios del catálogo. Los íconos son de línea como `<symbol>` (`#ifork`, `#iflame`…).
- Los colores viven en `:root` y, para SVG hecho desde JS, en `COL` (mismos valores). No escribas hex sueltos.
- Hoy: arriba la fecha (`#gdate`) y un titular grande (`#herotitle`: "Te quedan X kcal para cerrar el día", "Te pasaste…" en coral, o "Comiste X kcal el 3 dic" en días pasados). Los dos círculos y el balance van en una sola tarjeta `.hero`; el balance es un trío con ícono (comiste, gastas, déficit/superávit) y su desglose. Debajo, `#liftcard`: foto del último ejercicio de pesas con "Registrar otra vez" (`renderLiftCard`, se oculta sin pesas). Los macros son tres tarjetas.
- **Tu actividad** (`renderActivity`, dic-2026): dos tarjetas en Hoy, entre la `.hero` y `#liftcard`: "Calorías quemadas" (kcal de ejercicio) y "Kilos levantados" (peso × reps de todas las series de todos los ejercicios). Cada una tiene gráfica de **línea** como la de Fuerza (primero se hizo con barritas y no le gustó) y rangos Semana, 15 días, Mes, 3M, 6M y Año (`kaltrack_actrango`, por tarjeta), que terminan en el día elegido. Solo se dibujan los días con actividad; de 3M para arriba, un punto por semana completa (suma de la semana), porque día por día era un serrucho.
- La barra de abajo flota como pastilla y solo muestra íconos (el texto queda con `font-size:0` para lectores de pantalla).
- En la hoja de pesas la foto del ejercicio va grande (2:1) y la segunda foto en miniatura en la esquina.
- En las barras de Progreso, la última (hoy) va en lima pleno y las demás al 55%.
- No se usó fuente de Google (Space Grotesk, como en los bocetos) porque la app funciona sin internet; se queda la del sistema.

## Fuerza
- El 1RM se estima con Epley. **Récord = tu mejor serie** (`bestSet`, la de 1RM más alto): un 1RM mejor que todos los anteriores. En dic-2026 se quitó "Tu máximo" (el peso más alto, `maxSet`) porque contradecía al récord: 50×13 → 48×20 era récord (1RM 72 → 80) pero el "máximo" seguía en 50 kg. El usuario eligió dejar solo la mejor serie. Al registrar, si no es récord, dice "Para romperlo: 50 kg × 14" (reps que faltan con el peso de tu mejor serie de hoy).
- En peso corporal, el campo kg es peso extra. La carga es `bodyOn(fecha) × bwf` + el extra:

  | Ejercicio | bwf |
  |---|---|
  | Lagartijas | .64 |
  | Dominadas y fondos | .95 |
  | Fondos en banco | .6 |
  | Piernas colgado | .34 |
- La gráfica tiene tres líneas: "Lo que levantaste cada día" (blanca, pasa por cada registro: baja si cargó menos y sube si cargó más), "Tu récord" (lima, nunca baja) y "Volumen por sesión" (gris punteada, `sessVol` = peso × reps de todas las series). El volumen usa su propia escala a la izquierda (`y2:true` en `drawChart`). Cada línea se apaga tocando su etiqueta (`kaltrack_lineas`). Rangos: 1 mes, 3M, 6M, 1A y Todo (salen si hay más de 30 días de registros).
- **No volver a poner una "tendencia" promediada.** Hubo una (promedio de los últimos 6 registros) y confundía: un día flojo la seguía jalando hacia abajo aunque el siguiente cargara más. El usuario quiere ver la línea subir y bajar con lo que levanta.
- Al registrar, las series salen **vacías**, con lo de la última vez en gris (`liftGhost` como placeholder) y la línea "La vez pasada". Ya no se precargan: si guardaba sin cambiar nada, se registraba lo viejo como si fuera de hoy. Una serie a medias (peso sin reps o reps sin peso) no se guarda y avisa.
- `liftStatus` da récord, estancado (3+ registros y 14+ días sin récord) o "a X% del récord".
- `LIB` = [nombre, grupo, equipo, foto, bwf]. Un ejercicio nuevo lleva su foto en `ex2/` y en `EX_IMGS` de `sw.js`.
  - **Fotos (dic-2026):** ilustraciones anatómicas 3D hechas en Google Flow (Nano Banana 2.1, 3:2): figura gris sin cara marcada, fondo grafito, y en rojo solo los músculos que trabaja ese ejercicio. Las elegió el usuario a partir de una imagen de ejemplo. La carpeta vieja `ex/` (fotos de free-exercise-db) ya no se usa.
  - Las fotos se guardan 7 días en caché (`max-age=604800`). Para cambiar la foto de un ejercicio usa un archivo con **otro nombre** (o carpeta nueva, como se hizo con `ex2/`): si reemplazas el mismo archivo, el teléfono sigue mostrando la vieja.
- **Cómo agregar un ejercicio.** El usuario manda fotos de las máquinas de su gym (Planet Fitness, marca Matrix) o capturas de TikTok y Google.
  1. Revisa si ya existe: `grep -n "'Hombro'" index.html` (o el grupo que sea). Ya pasó que el ejercicio estaba y él no lo había visto.
  2. Genera las dos fotos en Flow (proyecto "dic 06 - 23:50", modo agente apagado, 3:2, x2) con este prompt, una vez con la posición de inicio y otra con la final:
     `Premium 3D anatomical fitness illustration in exercise-guide style, ultra detailed, landscape 3:2. A muscular male anatomy figure with smooth matte light grey skin, bald head and simplified calm face, detailed realistic muscle definition. Exercise: <en inglés>. Position: <pose>. Highlighted working muscles: <músculos>, in vivid red with visible muscle fiber striations and a soft subtle glow; every other muscle in neutral light grey. Equipment rendered realistically in black, dark grey and chrome. Plain deep charcoal graphite background with a very soft radial glow behind the figure, soft studio key light, gentle floor shadow. <Three-quarter front view | Three-quarter rear view | Side view>, full body and the whole equipment visible and centered with margin around, crisp edges, high-end medical illustration quality, correct exercise technique. No text, no labels, no arrows, no logos, no watermarks.`
     Usa vista trasera si los músculos están atrás (espalda, tríceps, femoral, glúteo, pantorrilla). Revisa que el rojo caiga en los músculos correctos y que inicio y final usen la misma vista.
  3. Recórtalas a 3:2, redúcelas a 480×320 con Pillow (JPEG calidad 82) y guárdalas como `ex2/<id>-0.jpg` y `-1.jpg`.
  4. Pon la línea en `LIB`, debajo de su pariente, y las dos fotos en `EX_IMGS` de `sw.js`, en orden alfabético.
  5. Usa nombres de 31 caracteres o menos, o no caben en la hoja de registrar.
  6. Prueba con `openExInfo('<nombre>')` en el preview. Si hay pantalla de bienvenida, ocúltala con `#onboard{display:none}`.
- **Nombres que confunden:**
  - "Prensa de pierna" usa la foto de la prensa horizontal de placas (`Lying_Machine_Squat`). El usuario la cambió en nov-2026 y se dejó el nombre para no perder su historial: los registros se ligan por nombre.
  - "Remo en máquina" es el remo alto, que jala desde arriba (`Leverage_High_Row`).
  - "Remo sentado en máquina" es el remo de frente con apoyo de pecho (`Leverage_Iso_Row`).
- **Tus ejercicios** (dic-2026): las tarjetas con 1RM van guardadas por categoría, todas cerradas y una abierta a la vez (`exOpen`), igual que la biblioteca. La categoría dice cuántos están en récord.
- **Biblioteca** (nov-2026, a pedido del usuario): solo se ven las 8 categorías (`LGROUPS`) con su número de ejercicios. Al tocar una se abren sus fotos, una categoría a la vez (`libOpen`), y la categoría sube a la vista. Se quitaron los filtros de grupo y de equipo: con los 62 ejercicios a la vista la pantalla medía ~14 pantallas.

## Comportamientos que ya se corrigieron (no los rompas)
- `checkNewDay`: si la app queda abierta de un día a otro y estabas viendo "hoy", pasa al nuevo hoy. Si hay una hoja abierta, espera a que se cierre.
- Los promedios y las barras de Progreso cuentan solo días **con comida**. Un día con solo ejercicio no es "0 kcal".
- Los campos para registrar salen vacíos y lo anterior va en gris: pesas, peso y medidas. Así, guardar sin escribir nada nunca registra un dato viejo como si fuera de hoy.
- Borrar un registro de comida o ejercicio muestra "Deshacer" (`toast(msg, undo)`). Borrar pesajes, pesas, medidas y alimentos propios pide confirmación.
- Pruebas para repetir tras un cambio grande: cargar la simulación de 3 años y recorrer todas las pantallas y rangos buscando "NaN", "undefined" o "Infinity" en textos y atributos SVG. Después, el flujo completo de un usuario nuevo: Borrar todo → registro inicial → agregar, editar y borrar → exportar e importar.

## Decisiones del usuario (no las reviertas sin que lo pida)
- Nada de fibra, azúcar, sodio ni grasa saturada: los quitó porque "no me agradó".
- Garmin se retiró en oct-2026. Si lo vuelve a pedir: el API oficial es solo para empresas, y la vía no oficial con GitHub Actions llegaba 2–6 h tarde.
- El ejercicio va en su propio círculo, al lado del de calorías y no concéntrico.
- El ejercicio no suma a "restantes" (`exAdd` apagado por defecto). El "Balance del día" no cambia la meta.
- Medidas: una por músculo (pierna, bíceps, pecho, cintura), cada semana. Pecho y pierna son neutros. El bíceps solo cuenta como "bueno" al subir si el objetivo es subir.
- Lenguaje en Fuerza: "registro" (no "sesión"), peso×reps, y en mancuernas el peso de una.
- Peso: la línea de tendencia es una regresión local de 21 días (`weightTrend`) y el ritmo es una regresión de 4 semanas (`weightPace`).
- Las fechas llevan año cuando no son del año actual.

## Estado (al 10-dic-2026)
- Lo último publicado (10-dic-2026), en Firebase y GitHub: las tarjetas "Calorías quemadas" y "Kilos levantados" en Hoy, "Tus ejercicios" guardados por categoría y el récord único por mejor serie. Antes, las fotos de Flow (`ex2/`, 7-dic) y el rediseño "Grafito Brasa" (6-dic). No queda nada sin publicar ni sin guardar en git.
- El usuario quiere mejorar el diseño en un chat nuevo de Claude Design (lienzo de arriba).
- Hay una app hermana para sus distribuidores, **Mi Plan**, en `~/mi-plan`. Es independiente: un cambio aquí **no** va allá si el usuario no lo pide.

## Pendiente
- Registro de agua.
