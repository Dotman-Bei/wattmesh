// @ts-check
/**
 * Live zero-key CORS Open-Meteo telemetry loader with deterministic offline fixtures.
 */

/**
 * @typedef {{
 *   id: string,
 *   name: string,
 *   latitude: number,
 *   longitude: number,
 *   baseLoadKw: number,
 *   feederLabel: string,
 * }} CityPreset
 * @typedef {{
 *   hourly: {
 *     time: string[],
 *     temperature_2m: number[],
 *     shortwave_radiation: number[],
 *   },
 * }} OpenMeteoPayload
 * @typedef {{
 *   hour: number,
 *   label: string,
 *   temperatureC: number,
 *   shortwaveWm2: number,
 *   projectedLoadKw: number,
 *   solarBaselineKw: number,
 *   netDeficitKw: number,
 *   peakSeverity: "calm" | "elevated" | "peak",
 * }} HourlyGridPoint
 * @typedef {{
 *   city: CityPreset,
 *   source: "live-open-meteo" | "offline-fixture",
 *   fetchedAt: string,
 *   endpointUrl: string,
 *   hourly: HourlyGridPoint[],
 *   recommendedPeakHour: number,
 *   peakDeficitKw: number,
 * }} TelemetrySnapshot
 */

/** @type {readonly CityPreset[]} */
export const CITY_PRESETS = Object.freeze([
  { id: "austin", name: "Austin, TX", latitude: 30.27, longitude: -97.74, baseLoadKw: 310, feederLabel: "Mueller-East Feeder 4B" },
  { id: "phoenix", name: "Phoenix, AZ", latitude: 33.45, longitude: -112.07, baseLoadKw: 345, feederLabel: "Sonoran-West Feeder 7A" },
  { id: "sandiego", name: "San Diego, CA", latitude: 32.72, longitude: -117.16, baseLoadKw: 275, feederLabel: "Mission-Bay Feeder 2C" },
  { id: "berlin", name: "Berlin, DE", latitude: 52.52, longitude: 13.41, baseLoadKw: 260, feederLabel: "Kreuzberg-South Feeder 9D" },
]);

const HOURS_24 = Array.from({ length: 24 }, (_, h) => `2026-12-25T${String(h).padStart(2, "0")}:00`);

/** @type {Record<string, OpenMeteoPayload>} */
export const OFFLINE_WEATHER_FIXTURES = Object.freeze({
  austin: {
    hourly: {
      time: HOURS_24,
      temperature_2m: [24.2, 23.8, 23.4, 23.0, 22.7, 22.5, 22.9, 24.4, 26.8, 29.5, 32.1, 34.4, 36.2, 37.5, 38.4, 39.1, 39.6, 39.2, 37.4, 34.8, 32.1, 29.9, 28.0, 26.3],
      shortwave_radiation: [0, 0, 0, 0, 0, 0, 22, 165, 360, 560, 735, 855, 920, 910, 825, 675, 470, 215, 55, 0, 0, 0, 0, 0],
    },
  },
  phoenix: {
    hourly: {
      time: HOURS_24,
      temperature_2m: [27.5, 26.9, 26.2, 25.8, 25.3, 25.0, 25.6, 27.8, 30.9, 34.0, 36.8, 39.1, 41.0, 42.3, 43.2, 43.8, 43.5, 42.4, 40.1, 37.2, 34.5, 32.1, 30.2, 28.8],
      shortwave_radiation: [0, 0, 0, 0, 0, 0, 35, 195, 410, 625, 795, 910, 965, 945, 860, 710, 495, 235, 60, 0, 0, 0, 0, 0],
    },
  },
  sandiego: {
    hourly: {
      time: HOURS_24,
      temperature_2m: [19.4, 19.1, 18.8, 18.5, 18.3, 18.2, 18.7, 20.1, 22.3, 24.8, 26.9, 28.6, 29.9, 30.7, 31.2, 31.4, 30.8, 29.5, 27.3, 25.1, 23.4, 22.0, 21.0, 20.2],
      shortwave_radiation: [0, 0, 0, 0, 0, 0, 18, 150, 340, 535, 700, 825, 880, 865, 780, 625, 420, 190, 42, 0, 0, 0, 0, 0],
    },
  },
  berlin: {
    hourly: {
      time: HOURS_24,
      temperature_2m: [15.0, 14.6, 14.3, 14.0, 13.8, 13.9, 14.8, 16.5, 18.9, 21.4, 23.8, 25.7, 27.1, 28.0, 28.6, 28.9, 28.4, 27.2, 25.1, 22.8, 20.5, 18.8, 17.4, 16.2],
      shortwave_radiation: [0, 0, 0, 0, 0, 12, 85, 210, 355, 495, 610, 690, 715, 685, 605, 480, 310, 135, 28, 0, 0, 0, 0, 0],
    },
  },
});

const HOURLY_DEMAND_CURVE = [
  0.62, 0.58, 0.55, 0.54, 0.56, 0.61, 0.70, 0.80,
  0.86, 0.90, 0.94, 0.98, 1.02, 1.06, 1.12, 1.20,
  1.30, 1.40, 1.34, 1.22, 1.08, 0.94, 0.82, 0.70,
];

/**
 * Resolve city preset by id, defaulting to Austin, TX.
 * @param {string} [cityId]
 * @returns {CityPreset}
 */
function resolveCity(cityId) {
  return CITY_PRESETS.find((c) => c.id === cityId) ?? CITY_PRESETS[0];
}

/**
 * Convert 24-hour Open-Meteo weather arrays into feeder load, solar generation, and shortfall.
 * @param {OpenMeteoPayload} weather
 * @param {string} [cityId]
 * @returns {HourlyGridPoint[]}
 */
export function buildHourlyGridSeries(weather, cityId = "austin") {
  const city = resolveCity(cityId);
  const temps = weather?.hourly?.temperature_2m ?? [];
  const rads = weather?.hourly?.shortwave_radiation ?? [];
  const feederHeadroomKw = Math.round(city.baseLoadKw * 1.12);

  /** @type {HourlyGridPoint[]} */
  const out = [];
  for (let hour = 0; hour < 24; hour++) {
    const temperatureC = Number.isFinite(temps[hour]) ? Math.round(temps[hour] * 10) / 10 : 25;
    const shortwaveWm2 = Number.isFinite(rads[hour]) ? Math.max(0, Math.round(rads[hour])) : 0;
    const coolingAdderKw = Math.max(0, temperatureC - 26) * 5.2;
    const projectedLoadKw = Math.round(city.baseLoadKw * HOURLY_DEMAND_CURVE[hour] + coolingAdderKw);
    const solarBaselineKw = Math.round(shortwaveWm2 * 0.14);
    const netLoadKw = Math.max(0, projectedLoadKw - solarBaselineKw);
    const netDeficitKw = Math.max(0, netLoadKw - feederHeadroomKw);

    /** @type {"calm" | "elevated" | "peak"} */
    const peakSeverity = netDeficitKw >= 75 ? "peak" : netDeficitKw > 0 ? "elevated" : "calm";
    out.push({
      hour,
      label: `${String(hour).padStart(2, "0")}:00`,
      temperatureC,
      shortwaveWm2,
      projectedLoadKw,
      solarBaselineKw,
      netDeficitKw,
      peakSeverity,
    });
  }
  return out;
}

/**
 * Fetch live Open-Meteo solar/temperature forecast with deterministic offline fixture fallback.
 * @param {string} [cityId]
 * @param {{ fetchImpl?: typeof fetch | null, timeoutMs?: number, offlineOnly?: boolean }} [options]
 * @returns {Promise<TelemetrySnapshot>}
 */
export async function fetchCityTelemetry(cityId = "austin", options = {}) {
  const city = resolveCity(cityId);
  const fetchImpl = options.offlineOnly
    ? null
    : ("fetchImpl" in options ? options.fetchImpl : globalThis.fetch);
  const timeoutMs = typeof options.timeoutMs === "number" ? options.timeoutMs : 4000;
  const endpointUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${city.latitude}&longitude=${city.longitude}` +
    `&hourly=temperature_2m,shortwave_radiation&forecast_days=1&timezone=auto`;

  /** @type {"live-open-meteo" | "offline-fixture"} */
  let source = "offline-fixture";
  /** @type {OpenMeteoPayload} */
  let payload = OFFLINE_WEATHER_FIXTURES[city.id] ?? OFFLINE_WEATHER_FIXTURES.austin;

  if (typeof fetchImpl === "function") {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetchImpl(endpointUrl, { signal: controller.signal });
      if (res.ok) {
        const json = /** @type {OpenMeteoPayload} */ (await res.json());
        if (
          Array.isArray(json?.hourly?.temperature_2m) &&
          json.hourly.temperature_2m.length >= 24 &&
          Array.isArray(json?.hourly?.shortwave_radiation) &&
          json.hourly.shortwave_radiation.length >= 24
        ) {
          payload = json;
          source = "live-open-meteo";
        }
      }
    } catch {
      source = "offline-fixture";
    } finally {
      clearTimeout(timer);
    }
  }

  const hourly = buildHourlyGridSeries(payload, city.id);
  let peakPoint = hourly[17];
  for (const point of hourly) {
    if (point.netDeficitKw > peakPoint.netDeficitKw) peakPoint = point;
  }
  const peakDeficitKw = peakPoint.netDeficitKw > 0 ? peakPoint.netDeficitKw : 142;

  return {
    city,
    source,
    fetchedAt: new Date().toISOString(),
    endpointUrl,
    hourly,
    recommendedPeakHour: peakPoint.hour,
    peakDeficitKw,
  };
}
