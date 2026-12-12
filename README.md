# LaLiga Predictor

**Web en directo: [sergioms02.github.io/laliga-predictor](https://sergioms02.github.io/laliga-predictor/)** — partidos, quiniela oficial, apuestas simuladas, clasificación proyectada, equipos y aciertos. Se actualiza sola.

**En resumen.** Un modelo propio (Dixon-Coles, Elo, fuerza deducida de las cuotas y un modelo apilado) que predice cada partido de LaLiga, se valida sin fuga de datos en seis temporadas y se compara con las casas de apuestas, Polymarket y la quiniela. Con cuotas queda a un 0,5 % del error de las casas; apostando no les gana, y la web lo publica igual que lo que sí funciona. La explicación completa, con el diagrama del proceso, está en la pestaña **Cómo funciona** de la web.

Predicciones probabilísticas (1X2, goles esperados, marcador, +2.5, ambos marcan) para cada partido de LaLiga, actualizadas con toda la información disponible hasta el pitido inicial: resultados, tiros y xG de las últimas temporadas, cuotas de mercado y su movimiento, árbitro, estadio y desplazamiento, descanso real (incluidos partidos de Champions, Europa League, Conference y Copa), lo que se juega cada equipo en la clasificación, historial directo, sanciones probables, horario, parones internacionales, derbis, cambios de entrenador, clima previsto, bajas detectadas en noticias y, cuando se publica, la alineación oficial (separando el impacto en ataque y en defensa).

Coste: 0 €. Todo funciona sin claves; las claves gratuitas (Telegram, Gemini) solo activan extras.

## Resultados (backtest honesto)

Walk-forward: cada partido se predice solo con información anterior a él. Hiperparámetros y selección de variables se eligieron con las temporadas 2016/17-2020/21 (validación) y se evalúan en 2021/22-hoy (test), que nunca se usaron para decidir nada.

| Modelo | Log-loss ↓ | Brier ↓ | RPS ↓ | Acierto |
|---|---|---|---|---|
| Casas de apuestas (cierre) | 0.9612 | 0.5705 | 0.1914 | 54.4% |
| Casas de apuestas (previas) | 0.9622 | 0.5711 | 0.1918 | 54.3% |
| **Este modelo, con cuotas** | 0.9673 | 0.5743 | 0.1934 | 53.5% |
| **Este modelo, sin cuotas** | 0.9819 | 0.5838 | 0.1972 | 53.2% |
| Dixon-Coles | 0.9826 | 0.5847 | 0.1977 | 53.0% |
| Solo Elo | 0.9862 | 0.5862 | 0.1983 | 53.3% |
| Frecuencias históricas 1X2 | 1.0673 | 0.6448 | 0.2260 | 45.4% |
| Uniforme (1/3 cada uno) | 1.0986 | 0.6667 | 0.2344 | 45.4% |

2.051 partidos de test (2021/22 a 2026/27). según el último reentrenamiento semanal (`data/processed/backtest.json`). Con cuotas. el modelo queda a un 0.5 % del error de las casas; sin ellas. mejora a Dixon-Coles y a Elo.

Qué aportaron las variables nuevas en test: con solo las variables originales, el meta-modelo seleccionado da 0,9795; con todas disponibles y la selección actual, 0,9774. La selección final solo conserva `form_shots` y `timing` (vuelta de parón, primeras jornadas, entre semana). El resto de grupos con datos no superó el filtro: mejoras de ±0,001, indistinguibles del ruido.

Calibración del modelo final (probabilidad predicha → frecuencia real):

| Rango | Predicho | Observado | n |
|---|---|---|---|
| 0.0-0.1 | 0.068 | 0.087 | 231 |
| 0.1-0.2 | 0.157 | 0.154 | 830 |
| 0.2-0.3 | 0.257 | 0.255 | 2058 |
| 0.3-0.4 | 0.338 | 0.329 | 1200 |
| 0.4-0.5 | 0.448 | 0.472 | 625 |
| 0.5-0.6 | 0.549 | 0.508 | 447 |
| 0.6-0.7 | 0.643 | 0.700 | 293 |
| 0.7-0.8 | 0.746 | 0.745 | 141 |
| 0.8-0.9 | 0.839 | 0.835 | 79 |

Referencias: log-loss de 1,0986 = tirar una moneda de tres caras. Las casas de apuestas en LaLiga suelen quedar en torno a 0,96-0,97 con cuotas de cierre. Cuando se ejecuta con conexión a football-data.co.uk, el backtest añade automáticamente las filas `mercado`, `mercado_cierre` y `stacker_mercado` para que veas si el modelo aporta algo frente a las cuotas. **Si no las mejora, no apuestes con él.**

## Puesta en marcha (local)

```bash
git clone <tu-repo> && cd laliga-predictor
python -m venv .venv && source .venv/bin/activate    # Windows: .venv\Scripts\activate
pip install -e ".[dev]"

python -m laliga backfill-espn   # una vez (~40 min): alineaciones, árbitros y calendario europeo/Copa desde 2016
python -m laliga tune            # una vez (~10 min): elige hiperparámetros y variables con 2016-2020
python -m laliga all       # descarga datos + backtest + entrena + predice
python -m laliga predict   # a partir de aquí, cuando quieras
```

Salida en `predictions/latest.md` (tabla legible) y `predictions/latest.json` (todo el detalle: xG, bajas, árbitro, clima, cuotas, modelo usado).

Con el historial de alineaciones cargado, estima cuánto pesan realmente las bajas con tus datos:

```bash
python -m laliga calibrate-availability
```

Ejecuta `tune` después de `backfill-espn`: así la selección de variables puede valorar árbitro, alineaciones y congestión europea con datos completos. Sin ese paso, los grupos sin datos en validación se descartan solos.

## Historial y cambios importantes

Cada vez que cambia la predicción de un partido se guarda una línea en `predictions/history.jsonl` con las probabilidades y una "foto" de todo lo que las produjo (goles esperados, bajas, forma, calendario, cuotas, árbitro, clima).

Si alguna probabilidad cambia **4 puntos o más** (configurable en `movements.threshold_pts`), el sistema explica el porqué. Para ello recalcula la predicción anterior cambiando un grupo de datos cada vez y mide cuánto mueve cada uno:

```
La Coruna – Vallecano: gana La Coruna 56% → 47%
  -9.8 pts · Bajas y alineaciones: alineaciones oficiales publicadas · La Coruna: no salen de inicio: …; déficit ataque 0%→40%, defensa 0%→54%
  +1.2 pts · Árbitro designado: designado José Luis Munuera Montero
```

Causas posibles: bajas y alineaciones (con nombres), resultados y forma (con los marcadores que hubo entre medias), calendario (Europa/Copa, descanso, horario), cuotas, árbitro, clima y reentrenamiento del modelo. Lo que no se puede separar aparece como "efecto combinado".

- `predictions/latest.md`: columna *Evolución 1* (mini-gráfico de la victoria local) y sección *Cambios importantes*.
- `predictions/evolucion.md`: por partido, todas las actualizaciones con hora, si ya había alineación y la explicación de cada cambio importante.
- `predictions/movements.jsonl`: los cambios importantes en formato máquina.
- Con Telegram configurado, cada cambio importante llega como aviso con sus causas, y también las apuestas nuevas, las liquidadas con el balance, el boleto de la quiniela al cerrarse y sus aciertos.

**Activar Telegram (2 minutos, gratis):** en Telegram habla con `@BotFather` → `/newbot` → copia el token. Escribe cualquier cosa a tu bot y abre `https://api.telegram.org/bot<TOKEN>/getUpdates` para ver tu `chat.id`. En GitHub: *Settings → Secrets and variables → Actions → New repository secret*: `TELEGRAM_BOT_TOKEN` y `TELEGRAM_CHAT_ID`.

## Web

La carpeta `site/` es una web estática con forma de boleto de quiniela: casillas 1/X/2 rellenas según la probabilidad, evolución de cada partido, explicación de los cambios importantes, marcadores probables y cuánto acierta el modelo. Se publica gratis con GitHub Pages y se regenera sola cada vez que cambian las predicciones.

Pestañas:

- **Partidos**: boleto 1X2, evolución, por qué cambian, y en cada partido alineaciones dibujadas en el campo (oficiales o probables) y comparativa de estadísticas.
- **Clasificación**: tabla actual y proyección de final de temporada (10.000 simulaciones Monte Carlo: título, Champions, Europa, descenso y probabilidad de cada puesto).
- **Equipos**: ficha de cada equipo (forma, xG, Elo, jugadores clave, casa/fuera).
- **Aciertos**: rendimiento real de las predicciones ya emitidas, comparación con las casas y estado de cada fuente de datos (`predictions/sources.json`).
- **En directo**: todos los partidos del día de LaLiga, Segunda, Copa, Champions, Europa League, Conference, Liga F y las grandes ligas europeas, con marcador, minuto, goles, tarjetas, cambios, estadísticas y alineaciones. La web los pide directamente a la API pública de ESPN cada 30 segundos (no gasta minutos de GitHub). Para los partidos con predicción, **probabilidad en directo**: se recalcula con el marcador, el minuto y las expulsiones a partir de los goles esperados del modelo.
- **Bajas**: lesionados y sancionados de futbolfantasy.com (listas estructuradas: tipo de lesión, hasta cuándo, duda o baja, sanciones con partidos cumplidos), con respaldo de las tarjetas de la temporada (ESPN). En cada partido, plantilla completa con disponibilidad y once probable con sustitutos; el efecto de las bajas en los goles esperados y los goleadores. Medido con 1.895 partidos de 2021-2025 (`laliga calibrate-availability`, flujo «Histórico de alineaciones»): las cuotas de las casas ya descuentan bajas y onces, así que con cuotas la probabilidad final no lo vuelve a sumar.
- **Tarjetas y córners** (`props.py`): esperadas por equipo, según lo que ve cada equipo, lo que provoca el rival y el árbitro (historial de árbitros de ESPN); probabilidad de más de 4,5 tarjetas y 9,5 córners, de alguna roja, y jugadores con más papeletas de ver amarilla. En 2023-2025 falla de media por 1,81 amarillas (la media de la liga, 1,87) y 2,57 córners (2,62).
- **Seguimiento de mercados secundarios** (pestaña Aciertos): +2,5 goles, ambos marcan, goleadores, tarjetas y córners predichos frente a lo que pasó (`predictions/props_log.csv`).
- **Pichichi** (en Clasificación): probabilidad de cada jugador de acabar máximo goleador (goles actuales + goles esperados de su equipo en lo que queda × su parte del xG del equipo).
- **Polymarket** (`data/polymarket.py`, solo lectura de precios; el proyecto no opera allí): ver abajo.
- **Más mercados** (`markets.py`): de la matriz de marcadores salen doble oportunidad, empate no válido, hándicap asiático (con la línea del mercado y su valor), más/menos de 0,5 a 4,5, goles de cada equipo, descanso, descanso/final, marcador exacto y Quinigol, junto a los precios de Polymarket con volumen.
- **Clasificación**: puntos que harán falta para cada zona, **simulador «¿y si…?»** (fijas resultados y se simula en el navegador), **tabla de la suerte** (puntos frente a xPts de Understat), premios (máximo asistente, Zamora aproximado, equipo más y menos goleado). La proyección incluye la incertidumbre de la fuerza de cada equipo (8 %, medida con 60 proyecciones de 2015 a 2025; el efecto es pequeño).
- **Equipos**: estilo de juego (presión PPDA, llegadas, ocasiones; agrupado en estilos con k-medias) y Elo de cada temporada desde 2005. **Jugadores**: goles, xG, asistencias, xA, minutos, tarjetas, penaltis y mapa de tiros (tiros de Understat). **Árbitros**: tarjetas, faltas, goles y victorias locales.
- **Otras ligas** (`leagues.py`): Segunda, Liga F, Premier, Serie A, Bundesliga y Ligue 1 con clasificación, proyección, próximos partidos (mercado + Dixon-Coles; en todas el mercado acierta más que el modelo propio) y seguimiento; Copa del Rey, Liga F y equipos españoles en Europa con el Elo europeo.
- **Previas automáticas** de cada partido a partir de los datos (sin inventar nada).
- **Directo con tiros a puerta**: la probabilidad en directo se ajusta con los tiros a puerta (γ medido con 2.000 partidos de Understat minuto a minuto; aporta poco frente al marcador y el minuto, y así se explica en Aciertos). También para otras ligas.
- **Quinigol** (`quinigol.py`): los 6 partidos oficiales y lo que juega la gente (marcador público de dataradar.es), boleto del modelo y seguimiento.
- **Versión en inglés** (botón EN/ES) e **instalable** como app (manifiesto y service worker: abre sin conexión con los últimos datos).
- **Quiniela** y **Apuestas**: ver abajo.
- En cada partido: más/menos de 2,5 goles (modelo combinado con el mercado), ambos marcan, cuotas de Bet365 y **probables goleadores** (probabilidad de que marque cada titular, con su xG por 90 de Understat y los goles esperados de su equipo).

### Polymarket

Polymarket es un mercado de predicción: el precio del «Sí» de cada contrato es la probabilidad que le asigna el dinero, casi sin margen. Su API pública (`gamma-api.polymarket.com`, `clob.polymarket.com`) no necesita clave y permite peticiones desde el navegador. Se usa para tres cosas:

- **Partidos**: precio 1X2 al momento. Medido con 424 partidos de LaLiga desde agosto de 2025 (precio justo antes del inicio, partidos con ≥ 50.000 $ negociados): log-loss 0,9531, igual que el cierre de las casas (0,9529; diferencia dentro del ruido) y mejor que el modelo (0,9596). La ventaja es que está disponible al momento y para todos los partidos, mientras que las cuotas de football-data se actualizan pocas veces por semana. Por eso, si el partido tiene **volumen ≥ 50.000 $ y liquidez ≥ 10.000 $** (`config.yaml → polymarket`), la predicción final es una mezcla de Polymarket y modelo. El peso del modelo se mide cada semana en el reentrenamiento (`laliga backtest` → `data/state/polymarket_eval.json`, con el histórico en `data/processed/polymarket_history.csv`); hoy la medida dice 0 y se deja un mínimo del 10 %. Con poco volumen se ignora. En cada partido se ve el precio, si se usa y la probabilidad del modelo solo; los cambios de probabilidad se atribuyen a «Precio de Polymarket» cuando es el motivo.
- **Temporada** (en Clasificación): campeón, top 2, Champions, descenso y Pichichi del modelo frente a Polymarket, con el volumen de cada contrato (los de menos de 1.000 $ salen en gris: su precio puede ser de una sola orden). En la columna de Pichichi también aparece el precio.
- **En directo**: la web lee el precio del partido cada 30 segundos y lo muestra junto a la probabilidad en directo del modelo (línea discontinua en el gráfico).

### Quiniela oficial

Cada jornada se lee el boleto real (14 partidos + Pleno al 15) de combinacionganadora.com (la web de Loterías bloquea las peticiones automáticas) y se rellena:

- LaLiga: el modelo de esta web. El resto, por orden: probabilidades del mercado de Betfair que publica eduardolosilla.es para todos los partidos del boleto; cuotas de Segunda (en Segunda el mercado acierta claramente más que un Dixon-Coles propio: log-loss 1,037 frente a 1,057 en 2016-2025) o un Dixon-Coles de Segunda; un **Elo europeo** (`eurelo.py`: ligas de football-data.co.uk de 25 países y cruces de Champions/Europa/Conference de ESPN, escala con LaLiga = 1500) y un **Elo de la Liga F** (resultados de ESPN); y, para equipos sin datos (regionales), una estimación por categoría, marcada como tal.
- **Contra la mayoría**: con los porcentajes de lo que juega la gente en Loterías (también de eduardolosilla.es) se calcula el premio esperado de cada boleto (los premios se reparten entre los acertantes) y se busca el reducido con más premio esperado. Medido con 13 jornadas reales, ese cálculo falla: estimaba 241 € de premios de 10 a 13 aciertos (329 € con el pleno) por 156 € jugados y no cobró nada. Supone que cada apostante elige cada partido por separado, cuando quien juega sorpresas suele jugar varias, así que en las jornadas raras hay más acertantes. Por eso ese boleto ya no muestra premio esperado; en la sencilla y la reducida el cálculo sí se acerca a lo cobrado.
- Dos boletos: **sencillo** (1 apuesta) y **reducido** (dobles y triples elegidos con programación dinámica para maximizar la probabilidad de 14 dentro de `quiniela.max_bets` apuestas). Pleno al 15 con la matriz de marcadores.
- El boleto se congela al empezar el primer partido y se liquida con los resultados y la **tabla oficial de premios**. Historial, aciertos, premios y balance en `predictions/quiniela.json`. Un boleto rellenado con la jornada ya empezada queda fuera del balance.

### Apuestas simuladas (dinero ficticio)

Cada vez que se predice, el bot "apuesta" 10 € ficticios con tres estrategias:

- **Valor**: cuando probabilidad del modelo × cuota de Bet365 ≥ 1,05 (y cuota ≤ 8).
- **Goles**: a más/menos de 2,5 cuando esa cuota de Bet365 tiene valor (margen 2 %).
- **Contra Pinnacle**: sin usar el modelo, a la mejor cuota del mercado cuando paga al menos un 3 % más que la probabilidad de Pinnacle sin margen (y menos de un 25 %, que suele ser una cuota errónea). Es lo que hacen los apostadores profesionales: Pinnacle es la casa que mejor acierta y las demás a veces se quedan atrás.

La apuesta se actualiza con la última cuota hasta que empieza el partido, se congela y se liquida **en cuanto termina**. Para cada apuesta se guarda el **CLV**: la primera cuota vista frente a la probabilidad de cierre de Pinnacle sin margen. Si es positivo, se apostó mejor que el precio final del mercado más fino; con pocas apuestas es mucho más fiable que el beneficio.

Resultados en temporadas pasadas: «valor» pierde (−9,6 % en 402 apuestas de 2021-2026) porque el modelo no supera a las casas: frente a la cuota de cierre de Bet365 parecía ganar al cierre (+3,6 %), pero frente al cierre de Pinnacle sin margen queda en −2,8 %. «Contra Pinnacle» (1.277 apuestas desde 2012-13) mejora el cierre de Pinnacle en el 71 % de las apuestas (CLV medio +4,5 %), pero su rentabilidad (−1,6 %, intervalo del 90 % de −10 % a +7 %) todavía no se distingue de cero; además, la «mejor cuota» mezcla casas de todo el mundo, algunas sin licencia en España, que limitan a quien gana. Con solo Bet365 casi nunca hay ocasión. Se retiraron «Kelly» (el importe según la ventaja solo amplifica pérdidas si la ventaja no existe) y «favorito» (apostar siempre al más probable pierde el margen de la casa por construcción).

Todo queda en `predictions/bets.csv`, `predictions/bets_summary.json` y `predictions/betting_backtest.json` (con la tabla de sensibilidad al margen mínimo). Se configura en `config.yaml → betting`. **No es un consejo de apuesta**: las casas aciertan algo más que el modelo y cobran margen, así que lo esperable es perder a la larga.

Para activarla (una vez): *Settings → Pages → Build and deployment → Source:* **GitHub Actions**. Después, *Actions → Web → Run workflow*. Quedará en `https://<tu-usuario>.github.io/laliga-predictor/` (la de este repositorio: https://sergioms02.github.io/laliga-predictor/).

Para verla en local: `python site/build.py && python -m http.server -d site` y abre `http://localhost:8000`.

## Automatización gratis (GitHub Actions)

1. Crea un repositorio en GitHub y sube el proyecto.
2. *Settings → Actions → General → Workflow permissions →* **Read and write**.
3. (Opcional) *Settings → Secrets and variables → Actions*: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `GEMINI_API_KEY`.
4. Listo. Los flujos hacen:

| Flujo | Cuándo | Qué |
|---|---|---|
| `predict.yml` | Diario 06:17 UTC | Actualiza datos y predice los próximos 8 días. Resumen por Telegram de las próximas 48 h. |
| `predict.yml` | Cada 20 min (10-22 UTC) | Vigila partidos que empiezan en <100 min. Si ESPN ya publica la alineación, re-predice y avisa con el cambio. |
| `predict.yml` | Cada 30 min (13-24 UTC) | `settle`: si algún partido con apuesta ya ha terminado (o la jornada de quiniela), liquida apuestas y quiniela, actualiza la web y avisa del balance. |
| `weekly.yml` | Martes | Guarda alineaciones/árbitros de la jornada, rehace backtest, reentrena, recalibra bajas y mide el acierto real de lo predicho. |
| `pages.yml` | Tras cada cambio de predicciones | Regenera y publica la web. |
| `tests.yml` | Cada push | Ejecuta los tests. |

Minutos: repo público = ilimitado. Repo privado = 2.000 min/mes gratis; este uso ronda 1.000 (la vigilancia de alineaciones termina en segundos si no hay ningún partido a menos de 2 horas, pero GitHub cobra cada ejecución como mínimo 1 minuto). GitHub Pages en repos privados requiere un plan de pago: para la web, mantén el repo público.

## Fuentes de datos (todas gratuitas)

| Dato | Fuente | Notas |
|---|---|---|
| Resultados, tiros, córners, tarjetas, cuotas (2005-hoy) | football-data.co.uk | Cuotas previas (Pinnacle > media > Bet365) y de cierre. Respaldo sin cuotas en GitHub. |
| Cuotas de los próximos partidos | football-data.co.uk/fixtures.csv | |
| Precios de mercados de predicción (partidos y temporada) | Polymarket (API pública Gamma y CLOB) | Solo lectura. Se usan en la predicción solo con volumen y liquidez suficientes. |
| Calendario, horarios, resultados recientes | ESPN (API pública) + openfootball | ESPN es la fuente principal en la temporada en curso. |
| Alineaciones oficiales y árbitro | ESPN `summary` | API no documentada: el parser es defensivo y si falla el modelo sigue sin ese dato. |
| Clima a la hora del partido | Open-Meteo (previsión y archivo ERA5) | Sin clave. |
| Noticias de lesiones/sanciones/dudas | Google News RSS por equipo (+ RSS que añadas) | |
| Lectura de noticias | Gemini (tier gratis), Groq/OpenRouter u Ollama local; si no, reglas | El LLM solo puede devolver un JSON validado y los nombres deben existir en la plantilla. |
| xG por partido y por jugador (2014-hoy) | Understat (API interna, mismo método que la librería soccerdata) | Modelo de fuerza sobre xG, forma de xG y peso ofensivo de cada jugador. |
| Partidos de Champions, Europa League, Conference y Copa | openfootball (histórico) + ESPN (temporada actual y `backfill-espn`) | Solo fechas: descanso real, rotaciones previsibles. |
| Cambios de entrenador | Wikidata (P286 con fecha de inicio) + `data/coaches_manual.csv` | Cobertura irregular: el CSV manual tiene prioridad (`team,date,coach`). |
| Árbitro manual | `data/referee_overrides.csv` | LaLiga publica las designaciones ~48 h antes; ver `.example.csv`. |
| Otros partidos manuales | `data/other_matches_manual.csv` (`date,team,comp`) | Por si falta algún partido de Copa o Europa. |

## Cómo funciona

```
histórico ─┬─ Dixon-Coles (goles, ponderado en el tiempo) ─────┐
           ├─ mismo modelo sobre tiros a puerta y sobre xG ────┤
           ├─ Elo con multiplicador de goles ──────────────────┤
           └─ variables de contexto (ver tabla) ───────────────├─► meta-modelo (logística ─► 1 / X / 2
cuotas y su movimiento (si las hay) ───────────────────────────┘   multinomial)
bajas: alineación oficial > noticias ─► ajusta los goles esperados (ataque y defensa por separado)
```

Variables del meta-modelo, agrupadas. `tune` prueba los grupos uno a uno (selección hacia delante sobre validación) y solo deja los que mejoran; el resto se ignora sin coste.

| Grupo | Qué mide |
|---|---|
| `sot_model`, `xg_model` | Fuerza de ataque/defensa estimada sobre tiros a puerta y sobre xG |
| `form_shots`, `form_goals`, `form_xg` | Forma reciente (media exponencial) de tiros, córners, goles, puntos y xG |
| `momentum` | Forma de las últimas 2-3 jornadas frente a la de fondo |
| `venue`, `venue_form` | Rendimiento del local en casa y del visitante fuera |
| `rest`, `travel` | Días de descanso en liga; distancia del viaje y desplazamientos a las islas |
| `congestion` | Partido europeo/Copa en los 4 días anteriores o posteriores (rotaciones), descanso real, carga de 14 días |
| `stakes` | Lo que se juega cada equipo (título, Europa, descenso) según clasificación y jornadas restantes; equipos sin nada en juego |
| `h2h` | Diferencia de goles y empates en los últimos enfrentamientos directos |
| `discipline` | Roja en el partido anterior (sanción probable) y tendencia a amarillas |
| `timing` | Entre semana, hora de inicio, vuelta de parón internacional, primeras jornadas |
| `derby` | Derbi de ciudad o regional |
| `promoted` | Recién ascendidos |
| `coach` | Entrenador nuevo (≤ 60 días) |
| `referee` | Sesgo local y tarjetas del árbitro (con contracción a la media) |
| `weather` | Lluvia, viento y temperatura extrema |
| `no_fans` | Partidos a puerta cerrada (2020-21), para que no distorsionen la ventaja de local |
| `market_move` | Movimiento de las cuotas entre la primera lectura y el cierre |

- **Dixon-Coles**: ataque/defensa por equipo, nivel medio de la liga, ventaja de local, corrección de marcadores bajos, decaimiento exponencial, regularización y prior para ascendidos. Gradiente analítico (se ajusta en milisegundos).
- **Bajas**: importancia de cada jugador = % de titularidades en los últimos 10 partidos. En ataque se pondera por su xG + xA por 90 minutos (Understat); en defensa, por su posición (portero > defensa > medio > delantero). Los goles esperados propios se multiplican por `exp(-a·déficit_ataque)` y los del rival por `exp(b·déficit_defensa)`; `calibrate-availability` estima `a` y `b` con tus datos.
- **Sin fugas**: todas las variables se calculan en orden cronológico; hay tests que alteran el futuro y comprueban que el pasado no cambia. Excepción deliberada: el calendario europeo futuro (se conoce de antemano).

## LLM gratis para las noticias

En `config.yaml`, sección `news`:

- `llm_backend: gemini` + `GEMINI_API_KEY` (Google AI Studio, gratis con límites diarios).
- `llm_backend: openai_compatible` + `openai_base_url`:
  - Ollama local (`http://localhost:11434/v1`, sin clave, p. ej. `qwen2.5:7b-instruct`).
  - Groq (`https://api.groq.com/openai/v1`) u OpenRouter con `LLM_API_KEY`.
- `llm_backend: none` (por defecto): extracción por reglas, más conservadora.

Las noticias solo cuentan para jugadores que ya aparecen en el historial de alineaciones del equipo, así que ejecuta `backfill-espn` al menos una vez.

## Comandos

| Comando | Qué hace |
|---|---|
| `laliga update` | Descarga/actualiza datos |
| `laliga tune` | Ajusta hiperparámetros y elige variables (validación 2016-2020) → `data/state/tuned.json` |
| `laliga backtest [--weather]` | Evaluación en temporadas de test → `data/processed/backtest.json` |
| `laliga train` | Entrena el meta-modelo final |
| `laliga predict [--days N] [--notify]` | Predice los próximos partidos |
| `laliga watch-lineups [--notify]` | Re-predice partidos inminentes con alineación oficial |
| `laliga backfill-espn [--seasons 2016-2026]` | Historial de alineaciones, árbitros y calendario europeo/Copa |
| `laliga calibrate-availability` | Estima el peso real de las bajas |
| `laliga evaluate-live` | Rendimiento de las predicciones ya emitidas |
| `laliga settle` | Liquida apuestas y quiniela de los partidos terminados |
| `laliga quiniela` | Lee el boleto de la quiniela, lo rellena y lo liquida |
| `laliga export-site` | Proyección de temporada, fichas de equipos y aciertos para la web |
| `laliga all` | update + backtest + train + predict |

Todos aceptan `--offline` (solo caché) y `-v` (registro detallado).

## Limitaciones

- Los números de arriba se obtuvieron sin cuotas, sin xG, sin alineaciones ni árbitros históricos y con calendario europeo solo desde 2020. Repite `backfill-espn` → `tune` → `backtest` en tu máquina para medirlo con todo.
- `tune` es conservador a propósito: un grupo entra solo si mejora la log-loss media en ≥0,0005, mejora en al menos el 60 % de las temporadas de validación y tiene datos en la mitad de las filas. Así se evita que variables con efecto mínimo metan ruido.
- **El mercado es muy difícil de batir.** El valor realista del proyecto es tener probabilidades bien calibradas y entender qué mueve cada partido, no ganar dinero.
- La API de ESPN no es oficial y puede cambiar. Si deja de responder, el sistema sigue con calendario de openfootball y sin alineaciones.
- Para entrenar, el clima histórico es el observado (ERA5), no la previsión que había antes del partido: sesgo optimista pequeño en esa variable.
- El efecto de árbitro y clima es pequeño. `tune` los descarta si no mejoran la validación; con `backtest --weather` puedes comprobarlo tú.
- Las variables modernas (xG desde 2014, horarios desde 2019, alineaciones y árbitros según lo que devuelva ESPN) no existen para temporadas antiguas: por eso validación y test empiezan en 2016 y 2021.
- Wikidata no tiene todos los cambios de entrenador; complétalo con `data/coaches_manual.csv` si quieres que esa variable cuente.
- El movimiento de cuotas en predicción se mide entre lecturas propias (cada ejecución guarda una); en entrenamiento, entre la cuota previa y la de cierre de football-data. Son parecidos, no idénticos.
- Google News puede limitar peticiones si se abusa; el flujo lo consulta solo para los partidos del horizonte.

## Estructura

```
config.yaml                 parámetros (los de tuned.json tienen prioridad)
src/laliga/
  data/      results · openfootball · espn · understat · other_comps · coaches · weather · news · http
  features/  sequential (Elo, forma, descanso, viaje, árbitro) · context (clasificación, h2h, Europa,
             horario, derbi, entrenador...) · availability (bajas ataque/defensa)
  models/    dixon_coles · stacker · market
  pipeline.py  backtest walk-forward y tabla de entrenamiento
  predict.py   predicción con toda la información del momento
  movements.py historial de probabilidades y explicación de cambios
  tune.py · history.py · notify.py · cli.py
tests/       102 tests, sin red (liga sintética + ejemplos reales de cada fuente)
.github/workflows/  predict · weekly · tests
```
