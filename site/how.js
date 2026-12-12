"use strict";
/* ======================================================================
   Portada y «Cómo funciona»: qué es el proyecto, cómo está hecho y qué
   ha salido al medirlo. Se escribe directamente en los dos idiomas (no
   pasa por el traductor de i18n.js) porque es la página que se enseña.
   ====================================================================== */
window.HOW = (() => {
  const EN = () => (typeof I18N !== "undefined" && I18N.lang === "en");
  const t = (es, en) => (EN() ? en : es);
  const loc = () => (EN() ? "en-GB" : "es-ES");
  const n = (x, d = 3) => (x == null || !isFinite(x) ? "–" : Number(x).toLocaleString(loc(), { minimumFractionDigits: d, maximumFractionDigits: d }));
  const p = (x, d = 0) => (x == null || !isFinite(x) ? "–" : `${n(100 * x, d)} %`);
  const sp = (x, d = 1) => (x == null || !isFinite(x) ? "–" : `${x > 0 ? "+" : x < 0 ? "−" : ""}${n(Math.abs(100 * x), d)} %`);
  const REPO = "https://github.com/SergioMS02/laliga-predictor";
  // DATA se declara con «let» en app.js: no cuelga de window
  const getD = () => (typeof DATA !== "undefined" && DATA) || {};

  function numbers() {
    const D = getD();
    const ov = ((D.backtest || {}).overall) || {};
    const bb = ((D.bets_backtest || {}).strategies) || {};
    const ours = ov.stacker_mercado || ov.stacker || {};
    const mkt = ov.mercado || {};
    return {
      ours, mkt, close: ov.mercado_cierre || {}, pure: ov.stacker || {}, elo: ov.elo || {}, dc: ov.dixon_coles || {},
      unif: ov.uniforme || {}, gap: ours.log_loss && mkt.log_loss ? ours.log_loss / mkt.log_loss - 1 : null,
      seasons: (D.backtest || {}).test_seasons || [], sharp: bb.mercado || null, valor: bb.valor || null,
      live: D.live || {}, qbt: ((D.quiniela_backtest || {}).summary) || {}, mr: D.market_ratings || {},
      poly: D.polymarket_eval || {},
    };
  }
  const seasonSpan = (s) => (s.length ? `${s[0]}/${String(s[0] + 1).slice(2)}–${s[s.length - 1]}/${String(s[s.length - 1] + 1).slice(2)}` : "");

  /* ---------- Portada ---------- */
  function heroHtml() {
    const N = numbers();
    if (!N.ours.log_loss) return "";
    const stat = (v, k, title) => `<div class="hero__stat"${title ? ` title="${title}"` : ""}><b>${v}</b><span>${k}</span></div>`;
    const stats = [
      stat(p(N.gap, 1), t("más error que las casas de apuestas", "more error than the bookmakers"),
        t(`Log-loss ${n(N.ours.log_loss)} frente a ${n(N.mkt.log_loss)}`, `Log-loss ${n(N.ours.log_loss)} vs ${n(N.mkt.log_loss)}`)),
      stat(p(N.ours.accuracy, 1), t(`resultados acertados en ${(N.ours.n || 0).toLocaleString(loc())} partidos de prueba`, `results called right in ${(N.ours.n || 0).toLocaleString(loc())} test matches`)),
    ];
    stats.push(N.sharp && N.sharp.beat_close_fair != null
      ? stat(p(N.sharp.beat_close_fair), t("de las apuestas contra Pinnacle mejoran su cuota de cierre", "of the bets against Pinnacle beat its closing price"))
      : stat(String(N.seasons.length || 6), t("temporadas de validación sin fuga de datos", "validation seasons with no data leakage")));
    return stats.join("");
  }

  /* ---------- Diagrama del proceso ---------- */
  function pipelineSvg() {
    const cols = [
      { h: t("Datos", "Data"), items: ["football-data", "ESPN", "Understat", "Polymarket", "Open-Meteo", t("Noticias", "News")] },
      { h: t("Variables", "Features"), items: ["Elo", t("xG y tiros", "xG and shots"), t("Bajas", "Absences"), t("Árbitro y clima", "Referee, weather"), t("Calendario", "Schedule")] },
      { h: t("Modelos", "Models"), items: ["Dixon-Coles", "Elo", t("Fuerza según cuotas", "Market ratings"), t("Apilado (logística)", "Stacker (logistic)")] },
      { h: t("Mezcla", "Blend"), items: [t("Cuotas de casas", "Bookmaker odds"), "Polymarket", t("Pesos medidos", "Measured weights")] },
      { h: t("Salidas", "Outputs"), items: ["1X2", t("Goles y córners", "Goals, corners"), t("Quiniela", "Pools"), t("Temporada", "Season sim"), t("Apuestas simuladas", "Simulated bets")] },
    ];
    const W = 1000, colW = 172, gap = (W - cols.length * colW) / (cols.length - 1), top = 34, rowH = 30;
    const H = top + 6 * rowH + 64;
    let g = "";
    cols.forEach((c, i) => {
      const x = i * (colW + gap);
      g += `<text class="pp__h" x="${x + colW / 2}" y="20" text-anchor="middle">${c.h}</text>`;
      const h = c.items.length * rowH + 10;
      g += `<rect class="pp__box" x="${x}" y="${top}" width="${colW}" height="${h}" rx="6"/>`;
      c.items.forEach((it, k) => { g += `<text class="pp__i" x="${x + colW / 2}" y="${top + 26 + k * rowH}" text-anchor="middle">${it}</text>`; });
      if (i < cols.length - 1) {
        const ax = x + colW + 6, bx = x + colW + gap - 6, ay = top + 60;
        g += `<path class="pp__arrow" d="M${ax} ${ay} H${bx}"/><path class="pp__head" d="M${bx - 7} ${ay - 5} L${bx} ${ay} L${bx - 7} ${ay + 5}"/>`;
      }
    });
    const by = H - 34;
    g += `<rect class="pp__band" x="0" y="${by}" width="${W}" height="30" rx="6"/>`;
    g += `<text class="pp__bt" x="${W / 2}" y="${by + 20}" text-anchor="middle">${t("GitHub Actions: predicciones a diario y al salir las alineaciones · reentrenamiento y validación cada semana · web estática en GitHub Pages",
      "GitHub Actions: daily predictions and again when line-ups are out · weekly retraining and validation · static site on GitHub Pages")}</text>`;
    return `<figure class="pp"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t("Proceso: datos, variables, modelos, mezcla y salidas", "Pipeline: data, features, models, blend and outputs")}">${g}</svg></figure>`;
  }
  // en el móvil el diagrama horizontal no cabe: la misma información en lista
  function pipelineList() {
    const steps = [
      [t("Datos", "Data"), t("resultados y cuotas (football-data), alineaciones y directo (ESPN), tiros y xG (Understat), Polymarket, clima (Open-Meteo) y noticias de bajas.", "results and odds (football-data), line-ups and live data (ESPN), shots and xG (Understat), Polymarket, weather (Open-Meteo) and injury news.")],
      [t("Variables", "Features"), t("Elo, xG, bajas ponderadas por minutos, árbitro, clima, descanso y calendario europeo.", "Elo, xG, absences weighted by minutes, referee, weather, rest and European schedule.")],
      [t("Modelos", "Models"), t("Dixon-Coles para los goles, Elo, fuerza de cada equipo deducida de las cuotas y un modelo apilado que los combina.", "Dixon-Coles for goals, Elo, team strength implied by the odds and a stacked model that combines them.")],
      [t("Mezcla", "Blend"), t("con las cuotas de las casas y Polymarket, con pesos medidos en partidos pasados.", "with bookmaker odds and Polymarket, using weights measured on past matches.")],
      [t("Salidas", "Outputs"), t("1X2, goles, córners y tarjetas, quiniela, simulación de la temporada y apuestas simuladas.", "1X2, goals, corners and cards, pools coupon, season simulation and simulated bets.")],
    ];
    return `<ol class="pp-list">${steps.map(([h, d]) => `<li><b>${h}:</b> ${d}</li>`).join("")}</ol>`;
  }

  function modelsTable(N) {
    const rows = [
      ["mercado_cierre", t("Casas de apuestas (cierre)", "Bookmakers (closing)")], ["mercado", t("Casas de apuestas (previas)", "Bookmakers (opening)")],
      ["stacker_mercado", t("Este modelo, con cuotas", "This model, with odds")], ["stacker", t("Este modelo, sin cuotas", "This model, no odds")],
      ["dixon_coles", "Dixon-Coles"], ["elo", "Elo"], ["frecuencias", t("Repetir lo habitual", "Base rates")], ["uniforme", t("Al azar", "Random")],
    ];
    const ov = (getD().backtest || {}).overall || {};
    const body = rows.filter(([k]) => ov[k]).map(([k, l]) => `<tr class="${k.startsWith("stacker") ? "ours" : ""}"><th scope="row" class="l">${l}</th><td class="num">${n(ov[k].log_loss)}</td><td class="num">${n(ov[k].rps, 4)}</td><td class="num">${p(ov[k].accuracy, 1)}</td></tr>`).join("");
    return `<div class="tbl-wrap"><table class="track"><thead><tr><th scope="col" class="l">${t("Modelo", "Model")}</th><th scope="col" class="num">Log-loss</th><th scope="col" class="num">RPS</th><th scope="col" class="num">${t("Acierto", "Accuracy")}</th></tr></thead><tbody>${body}</tbody></table></div>
      <p class="quiet small">${t(`${(N.ours.n || 0).toLocaleString(loc())} partidos de ${seasonSpan(N.seasons)}. Cada uno se predijo solo con lo que se sabía antes de jugarse (validación temporal, sin fuga de datos). Menos es mejor en log-loss y RPS.`,
        `${(N.ours.n || 0).toLocaleString(loc())} matches from ${seasonSpan(N.seasons)}. Each one was predicted using only what was known before kick-off (walk-forward validation, no leakage). Lower is better for log-loss and RPS.`)}</p>`;
  }

  function marketHtml(N) {
    const s = N.sharp, v = N.valor, q = N.qbt;
    const items = [];
    if (v) items.push(`<li><b>${t("Apostar con el modelo", "Betting with the model")}</b>: ${t(`${v.bets} apuestas en las temporadas de prueba, rentabilidad ${sp(v.roi)}.`, `${v.bets} bets over the test seasons, return ${sp(v.roi)}.`)}${v.clv_fair != null ? t(` Frente al cierre de Pinnacle: ${sp(v.clv_fair)}.`, ` Versus Pinnacle's close: ${sp(v.clv_fair)}.`) : ""} ${t("El modelo no supera a las casas: es lo esperable en un mercado tan eficiente como LaLiga.", "The model does not beat the bookmakers, as expected in a market as efficient as LaLiga.")}</li>`);
    if (s) items.push(`<li><b>${t("Mejor cuota contra Pinnacle", "Best price against Pinnacle")}</b>: ${t(`sin usar el modelo, apostar cuando alguna casa paga más que la probabilidad de Pinnacle. ${s.bets.toLocaleString(loc())} apuestas desde ${s.first_season}/${String(s.first_season + 1).slice(2)}: el ${p(s.beat_close_fair)} mejora la cuota de cierre (CLV medio ${sp(s.clv_fair)}), pero la rentabilidad (${sp(s.roi)}, intervalo del 90 % de ${sp(s.roi_ci90 && s.roi_ci90[0])} a ${sp(s.roi_ci90 && s.roi_ci90[1])}) aún no se distingue de cero.`,
      `without the model, bet whenever some bookmaker pays more than Pinnacle's probability. ${s.bets.toLocaleString(loc())} bets since ${s.first_season}/${String(s.first_season + 1).slice(2)}: ${p(s.beat_close_fair)} beat the closing price (mean CLV ${sp(s.clv_fair)}), but the return (${sp(s.roi)}, 90 % interval ${sp(s.roi_ci90 && s.roi_ci90[0])} to ${sp(s.roi_ci90 && s.roi_ci90[1])}) is not yet distinguishable from zero.`)}</li>`);
    if (q.valor) items.push(`<li><b>${t("Quiniela", "Pools coupon")}</b>: ${t(`en ${q.valor.jornadas} jornadas reales, la sencilla devolvió ${p(q.sencilla ? q.sencilla.premios / q.sencilla.coste : null)} de lo jugado y la reducida ${p(q.reducida ? q.reducida.premios / q.reducida.coste : null)}. Loterías se queda con el 45 % de lo recaudado, así que perder es lo normal.`,
      `over ${q.valor.jornadas} real rounds, the single ticket returned ${p(q.sencilla ? q.sencilla.premios / q.sencilla.coste : null)} of the stake and the reduced one ${p(q.reducida ? q.reducida.premios / q.reducida.coste : null)}. The operator keeps 45 % of the pool, so losing is the norm.`)}</li>`);
    return `<ul class="how-list">${items.join("")}</ul>`;
  }

  function lessonsHtml(N) {
    const L = [
      [t("Las cuotas ya lo saben casi todo", "The odds already know almost everything"),
        t(`Sin cuotas, el modelo da ${n(N.pure.log_loss)}; las casas, ${n(N.mkt.log_loss)}. Añadir clima, árbitro o noticias mejora poco porque esa información ya está en el precio. Lo que más aporta es combinar el modelo con el mercado.`,
          `Without odds the model scores ${n(N.pure.log_loss)}; the bookmakers, ${n(N.mkt.log_loss)}. Adding weather, referee or news helps little because that information is already in the price. What helps most is blending the model with the market.`)],
      [t("Mejor deducir la fuerza de las cuotas que de los goles", "Better to infer strength from odds than from goals"),
        N.mr.by_horizon ? t(`Ajustar cada equipo a las cuotas de sus partidos anteriores predice los siguientes mejor que Dixon-Coles (${n((N.mr.by_horizon["0-7d"] || {}).mercado, 4)} frente a ${n((N.mr.by_horizon["0-7d"] || {}).dixon_coles, 4)}). Ahora mueve la proyección de la temporada y los partidos sin cuotas.`,
          `Fitting each team to the odds of its previous matches predicts the next ones better than Dixon-Coles (${n((N.mr.by_horizon["0-7d"] || {}).mercado, 4)} vs ${n((N.mr.by_horizon["0-7d"] || {}).dixon_coles, 4)}). It now drives the season projection and matches without odds.`)
          : t("Ajustar cada equipo a las cuotas de sus partidos anteriores predice los siguientes mejor que Dixon-Coles.", "Fitting each team to the odds of its previous matches predicts the next ones better than Dixon-Coles.")],
      [t("Polymarket iguala a las casas, no las supera", "Polymarket matches the bookmakers, it does not beat them"),
        t("Con dinero real detrás, su precio acierta lo mismo que el cierre de las casas y más que el modelo; por eso pesa mucho cuando hay volumen.", "With real money behind it, its price is as accurate as the bookmakers' close and better than the model, so it gets a large weight when volume is high.")],
      [t("Lo que se probó y se quitó", "What was tried and removed"),
        t("Ajustar el importe con Kelly (sin ventaja demostrada solo amplifica pérdidas), apostar siempre al favorito, y el premio esperado del boleto de quiniela «contra la mayoría»: prometía más de lo jugado y en jornadas reales no cobró nada, porque suponía que cada apostante elige cada partido por separado.", "Kelly staking (without a proven edge it only amplifies losses), always backing the favourite, and the expected prize of the contrarian pools ticket: it promised more than the stake and won nothing in real rounds, because it assumed each bettor picks every match independently.")],
      [t("Medir antes de creer", "Measure before believing"),
        t("Cada cambio se valida con partidos pasados antes de entrar en producción, y el resultado, sea bueno o malo, se publica en la pestaña Análisis.", "Every change is validated on past matches before it goes live, and the result, good or bad, is published in the Analysis tab.")],
    ];
    return `<div class="lessons">${L.map(([h, d]) => `<div class="lesson"><h4>${h}</h4><p>${d}</p></div>`).join("")}</div>`;
  }

  function stackHtml() {
    const s = [
      ["Python", "pandas, NumPy, SciPy, scikit-learn"], [t("Modelos", "Models"), "Dixon-Coles, Elo, " + t("regresión logística apilada, simulación Monte Carlo", "stacked logistic regression, Monte Carlo simulation")],
      [t("Automatización", "Automation"), t("GitHub Actions (diario, alineaciones, semanal), unas 150 pruebas automáticas", "GitHub Actions (daily, line-ups, weekly), about 150 automated tests")],
      ["Web", t("HTML, CSS y JavaScript sin frameworks, PWA, español e inglés, sin cookies ni analítica", "Plain HTML, CSS and JavaScript, PWA, Spanish and English, no cookies or analytics")],
      [t("Coste", "Cost"), t("0 €: solo datos públicos y gratuitos", "€0: only free public data")],
    ];
    return `<dl class="stack">${s.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
  }

  function howHtml() {
    const N = numbers();
    const calib = typeof calibChart === "function" ? calibChart((getD().backtest || {}).calibration) : "";
    return `<section aria-labelledby="how-title" class="how">
        <div class="section-head"><h2 id="how-title" class="section-title">${t("Cómo funciona", "How it works")}</h2>
        <p class="section-note">${t("Un modelo que predice cada partido de LaLiga, se compara con las casas de apuestas y publica todo lo que mide, también lo que no funciona.",
          "A model that predicts every LaLiga match, compares itself with the bookmakers and publishes everything it measures, including what does not work.")}</p></div>
        ${pipelineSvg()}${pipelineList()}
      </section>
      <section aria-labelledby="how-res">
        <div class="section-head"><h2 id="how-res" class="section-title">${t("Resultados", "Results")}</h2>
        <p class="section-note">${N.gap != null ? t(`Con cuotas, el modelo queda a un ${p(N.gap, 1)} del error de las casas de apuestas; sin ellas, mejora a Dixon-Coles y a Elo por separado.`, `With odds, the model is within ${p(N.gap, 1)} of the bookmakers' error; without them, it beats Dixon-Coles and Elo on their own.`) : ""}</p></div>
        <div class="trust"><div class="trust__table">${modelsTable(N)}</div>
          <figure class="trust__chart">${calib}<figcaption>${t("Calibración: si el modelo dice 40 %, ese resultado debería ocurrir unas 40 de cada 100 veces.", "Calibration: when the model says 40 %, that result should happen about 40 times in 100.")}</figcaption></figure></div>
      </section>
      <section aria-labelledby="how-mkt">
        <div class="section-head"><h2 id="how-mkt" class="section-title">${t("Contra el mercado", "Against the market")}</h2>
        <p class="section-note">${t("Todo con dinero ficticio. La métrica que usan los profesionales es el CLV: si apuestas a una cuota mejor que la de cierre de Pinnacle, has encontrado valor aunque esa apuesta la pierdas.", "All with play money. The metric professionals use is CLV: if you bet at a better price than Pinnacle's close, you found value even if that bet loses.")}</p></div>
        ${marketHtml(N)}
        <p><a href="#apuestas">${t("Ver las apuestas simuladas", "See the simulated bets")} →</a></p>
      </section>
      <section aria-labelledby="how-les">
        <div class="section-head"><h2 id="how-les" class="section-title">${t("Lo aprendido", "What I learned")}</h2></div>
        ${lessonsHtml(N)}
      </section>
      <section aria-labelledby="how-stack">
        <div class="section-head"><h2 id="how-stack" class="section-title">${t("Cómo está hecho", "How it is built")}</h2></div>
        ${stackHtml()}
        <p><a class="hero__cta" href="${REPO}" rel="noopener">${t("Código en GitHub", "Code on GitHub")} <span aria-hidden="true">→</span></a></p>
      </section>`;
  }

  return { heroHtml, howHtml };
})();
