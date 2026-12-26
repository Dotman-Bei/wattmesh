// @ts-check

const SVG_NS = "http://www.w3.org/2000/svg";

/**
 * @typedef {import("../../../shared/open-meteo.js").HourlyGridPoint} HourlyGridPoint
 * @typedef {import("../../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js").ClearingCandidate} ClearingCandidate
 */

/**
 * Create a namespaced SVG element safely (Trusted-Types safe, DOM APIs only).
 * @param {Document} doc
 * @param {string} tag
 * @param {Record<string, string | number>} [attrs]
 * @param {string} [text]
 * @returns {SVGElement}
 */
function svgEl(doc, tag, attrs = {}, text) {
  const node = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * Render interactive 24-hour feeder shortfall SVG chart (clicking any hour selects peak focus).
 * @param {Document} doc
 * @param {HourlyGridPoint[]} hourly
 * @param {number | null} selectedHour
 * @param {(hour: number) => void} onSelectHour
 * @returns {SVGElement}
 */
export function renderHourlyFeederSvg(doc, hourly, selectedHour, onSelectHour) {
  const width = 620;
  const height = 196;
  const padLeft = 36;
  const padBottom = 28;
  const padTop = 18;
  const plotW = width - padLeft - 12;
  const plotH = height - padBottom - padTop;
  const maxDeficit = Math.max(100, ...hourly.map((p) => p.netDeficitKw));

  const svg = svgEl(doc, "svg", {
    viewBox: `0 0 ${width} ${height}`,
    class: "wm-svg-chart",
    role: "img",
    "aria-label": "24-hour microgrid feeder shortfall chart",
  });

  // Subtle horizontal calibration rules
  for (let step = 0; step <= 2; step++) {
    const y = Math.round(padTop + (plotH * step) / 2);
    const val = Math.round(maxDeficit * (1 - step / 2));
    svg.appendChild(svgEl(doc, "line", { x1: padLeft, y1: y, x2: width - 8, y2: y, class: "wm-chart-gridline" }));
    svg.appendChild(svgEl(doc, "text", { x: padLeft - 6, y: y + 4, "text-anchor": "end", class: "wm-chart-axis" }, `${val}`));
  }

  const slotW = plotW / Math.max(1, hourly.length);
  const barW = Math.max(10, Math.floor(slotW - 5));

  for (let i = 0; i < hourly.length; i++) {
    const pt = hourly[i];
    const barH = Math.max(6, Math.round((pt.netDeficitKw / maxDeficit) * plotH));
    const x = Math.round(padLeft + i * slotW + (slotW - barW) / 2);
    const y = padTop + plotH - barH;
    const isSelected = selectedHour === pt.hour;
    const isPeak = pt.peakSeverity === "peak";
    const fillClass = isSelected
      ? "wm-bar-selected"
      : isPeak
        ? "wm-bar-peak"
        : pt.peakSeverity === "elevated"
          ? "wm-bar-elevated"
          : "wm-bar-calm";

    const g = svgEl(doc, "g", {
      class: "wm-chart-bar-group",
      tabindex: "0",
      role: "button",
      "data-wm-hour": String(pt.hour),
      "aria-label": `${pt.label} shortfall ${pt.netDeficitKw} kW, ${pt.temperatureC} C`,
    });

    g.appendChild(svgEl(doc, "rect", { x, y, width: barW, height: barH, rx: 2, class: fillClass }));
    if (i % 3 === 0 || isSelected || pt.hour === 17) {
      g.appendChild(
        svgEl(doc, "text", { x: x + barW / 2, y: height - 8, "text-anchor": "middle", class: "wm-chart-axis" }, pt.label.slice(0, 2)),
      );
    }

    g.addEventListener("click", () => onSelectHour(pt.hour));
    g.addEventListener("keydown", (ev) => {
      const ke = /** @type {KeyboardEvent} */ (ev);
      if (ke.key === "Enter" || ke.key === " ") {
        ke.preventDefault();
        onSelectHour(pt.hour);
      }
    });
    svg.appendChild(g);
  }

  return svg;
}

/**
 * Render interactive CRUSE v1 Pareto Frontier SVG chart comparing Clearing Price (c/kWh) and CO2 Avoided (kg).
 * @param {Document} doc
 * @param {ClearingCandidate[]} frontier
 * @param {string | null} selectedId
 * @param {(candidateId: string) => void} onSelectPoint
 * @returns {SVGElement}
 */
export function renderParetoFrontierSvg(doc, frontier, selectedId, onSelectPoint) {
  const width = 560;
  const height = 216;
  const padLeft = 40;
  const padBottom = 42;
  const padTop = 22;
  const plotW = width - padLeft - 16;
  const plotH = height - padBottom - padTop;

  const svg = svgEl(doc, "svg", {
    viewBox: `0 0 ${width} ${height}`,
    class: "wm-svg-chart",
    role: "img",
    "aria-label": "CRUSE Pareto frontier comparing clearing price and CO2 avoided",
  });

  const points = frontier.slice(0, 8);
  const maxCo2 = Math.max(10, ...points.map((p) => p.co2AvoidedKg));
  const maxPrice = Math.max(25, ...points.map((p) => p.clearingCentsKwh));

  for (let step = 0; step <= 2; step++) {
    const y = Math.round(padTop + (plotH * step) / 2);
    svg.appendChild(svgEl(doc, "line", { x1: padLeft, y1: y, x2: width - 12, y2: y, class: "wm-chart-gridline" }));
    const co2Tick = Math.round(maxCo2 * (1 - step / 2));
    svg.appendChild(svgEl(doc, "text", { x: padLeft - 6, y: y + 4, "text-anchor": "end", class: "wm-chart-axis" }, `${co2Tick}`));
  }

  const slotW = plotW / Math.max(1, points.length);
  const barW = Math.max(12, Math.min(26, Math.floor(slotW * 0.34)));

  for (let i = 0; i < points.length; i++) {
    const cand = points[i];
    const baseX = Math.round(padLeft + i * slotW + (slotW - barW * 2 - 4) / 2);
    const co2H = Math.max(6, Math.round((cand.co2AvoidedKg / maxCo2) * plotH));
    const priceH = Math.max(6, Math.round((cand.clearingCentsKwh / maxPrice) * plotH));
    const isSelected = cand.id === selectedId;

    const g = svgEl(doc, "g", {
      class: isSelected ? "wm-pareto-group wm-pareto-selected" : "wm-pareto-group",
      tabindex: "0",
      role: "button",
      "data-wm-frontier-id": cand.id,
      "aria-label": `${cand.label}: ${cand.clearingCentsKwh} cents per kWh, ${cand.co2AvoidedKg} kg CO2 avoided`,
    });

    g.appendChild(
      svgEl(doc, "rect", {
        x: baseX,
        y: padTop + plotH - co2H,
        width: barW,
        height: co2H,
        rx: 2,
        class: isSelected ? "wm-pareto-co2-active" : "wm-pareto-co2",
      }),
    );
    g.appendChild(
      svgEl(doc, "rect", {
        x: baseX + barW + 4,
        y: padTop + plotH - priceH,
        width: barW,
        height: priceH,
        rx: 2,
        class: "wm-pareto-price",
      }),
    );

    const shortLabel = cand.label.replace(/\s+Solar.*$/i, "").slice(0, 9);
    g.appendChild(
      svgEl(doc, "text", { x: baseX + barW + 2, y: height - 22, "text-anchor": "middle", class: "wm-chart-axis" }, shortLabel),
    );
    g.appendChild(
      svgEl(
        doc,
        "text",
        { x: baseX + barW + 2, y: height - 8, "text-anchor": "middle", class: "wm-chart-axis" },
        `${cand.clearingCentsKwh}c`,
      ),
    );

    g.addEventListener("click", () => onSelectPoint(cand.id));
    g.addEventListener("keydown", (ev) => {
      const ke = /** @type {KeyboardEvent} */ (ev);
      if (ke.key === "Enter" || ke.key === " ") {
        ke.preventDefault();
        onSelectPoint(cand.id);
      }
    });
    svg.appendChild(g);
  }

  return svg;
}
