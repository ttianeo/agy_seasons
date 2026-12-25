/**
 * Zero-dependency seasonal date resolver supporting:
 * - meteorological seasons (default: Mar-May / Jun-Aug / Sep-Nov / Dec-Feb)
 * - 24 solar terms (Start of Spring 315° / Start of Summer 45° / Start of Autumn 135° / Start of Winter 225°)
 * - astronomical seasons (vernal equinox 0° / summer solstice 90° / autumnal equinox 180° / winter solstice 270°)
 * - northern and southern hemispheres
 * - explicit manual season override
 */

export const SEASONS = Object.freeze(['spring', 'summer', 'autumn', 'winter']);
export const CALENDARS = Object.freeze(['meteorological', 'solar-terms', 'astronomical']);
export const HEMISPHERES = Object.freeze(['north', 'south']);
export const OVERRIDES = Object.freeze(['auto', ...SEASONS]);

const OPPOSITE_SEASON = Object.freeze({
  spring: 'autumn',
  summer: 'winter',
  autumn: 'spring',
  winter: 'summer',
});

const SOLAR_TERMS_24 = Object.freeze([
  { deg: 0, name: 'Vernal Equinox' },
  { deg: 15, name: 'Pure Brightness' },
  { deg: 30, name: 'Grain Rain' },
  { deg: 45, name: 'Start of Summer' },
  { deg: 60, name: 'Grain Buds' },
  { deg: 75, name: 'Grain in Ear' },
  { deg: 90, name: 'Summer Solstice' },
  { deg: 105, name: 'Minor Heat' },
  { deg: 120, name: 'Major Heat' },
  { deg: 135, name: 'Start of Autumn' },
  { deg: 150, name: 'End of Heat' },
  { deg: 165, name: 'White Dew' },
  { deg: 180, name: 'Autumnal Equinox' },
  { deg: 195, name: 'Cold Dew' },
  { deg: 210, name: 'Frost Descent' },
  { deg: 225, name: 'Start of Winter' },
  { deg: 240, name: 'Minor Snow' },
  { deg: 255, name: 'Major Snow' },
  { deg: 270, name: 'Winter Solstice' },
  { deg: 285, name: 'Minor Cold' },
  { deg: 300, name: 'Major Cold' },
  { deg: 315, name: 'Start of Spring' },
  { deg: 330, name: 'Rain Water' },
  { deg: 345, name: 'Awakening of Insects' },
]);

/**
 * Normalize angle into [0, 360).
 * @param {number} deg
 */
function normDeg(deg) {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

/**
 * Parse a Date or YYYY-MM-DD / ISO string into a UTC instant and calendar month.
 * Date-only `YYYY-MM-DD` strings are evaluated at 16:00Z (= 00:00 CST next day boundary? No:
 * 12:00Z = midday UTC, and we keep exact parsed month for meteorological lookup so
 * timezone offsets never shift month boundaries).
 *
 * For `solar-terms`, Chinese solar terms are classically observed on CST (UTC+8) dates;
 * evaluating date-only `YYYY-MM-DD` at `15:59:59Z` (23:59:59 UTC+8) ensures any solar term
 * crossing that falls on that CST calendar day is already active on that day!
 * For full ISO timestamps or `Date` instances, the exact instant is used directly.
 *
 * @param {Date|string|undefined} input
 * @param {'meteorological'|'solar-terms'|'astronomical'} calendar
 */
export function parseDateInput(input, calendar = 'meteorological') {
  if (input === undefined || input === null || input === '') {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth() + 1;
    const d = now.getDate();
    const dateIso = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    return { instant: now, year: y, month: m, day: d, dateIso, isDateOnly: false };
  }

  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) {
      throw new Error('Invalid Date instance');
    }
    const y = input.getUTCFullYear();
    const m = input.getUTCMonth() + 1;
    const d = input.getUTCDate();
    const dateIso = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    return { instant: input, year: y, month: m, day: d, dateIso, isDateOnly: false };
  }

  if (typeof input === 'string') {
    const trimmed = input.trim();
    const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (dateOnlyMatch) {
      const year = Number(dateOnlyMatch[1]);
      const month = Number(dateOnlyMatch[2]);
      const day = Number(dateOnlyMatch[3]);
      const check = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
      if (
        check.getUTCFullYear() !== year ||
        check.getUTCMonth() + 1 !== month ||
        check.getUTCDate() !== day
      ) {
        throw new Error(`Invalid calendar date: "${trimmed}"`);
      }
      // For solar-terms on date-only strings, use 15:59:59Z (23:59:59 UTC+8) so a solar term
      // occurring anytime during that China Standard Time date activates on that date.
      // For astronomical seasons on date-only strings, use 23:59:59Z so an equinox/solstice
      // occurring anytime during that UTC calendar date activates on that date.
      const instant =
        calendar === 'solar-terms'
          ? new Date(Date.UTC(year, month - 1, day, 15, 59, 59))
          : new Date(Date.UTC(year, month - 1, day, 23, 59, 59));
      return { instant, year, month, day, dateIso: trimmed, isDateOnly: true };
    }

    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) {
      throw new Error(`Invalid date string: "${trimmed}"`);
    }
    const y = parsed.getUTCFullYear();
    const m = parsed.getUTCMonth() + 1;
    const d = parsed.getUTCDate();
    const dateIso = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    return { instant: parsed, year: y, month: m, day: d, dateIso, isDateOnly: false };
  }

  throw new Error(`Unsupported date input type: ${typeof input}`);
}

/**
 * Compute apparent ecliptic longitude of the Sun in degrees [0, 360).
 * Uses USNO / Meeus low-precision formula (accurate to ~0.01° across 1900–2100).
 *
 * @param {Date} date
 * @returns {number}
 */
export function getSolarLongitude(date) {
  // Julian Day from Unix epoch milliseconds (1970-01-01T00:00:00Z = JD 2440587.5)
  const jd = date.getTime() / 86400000 + 2440587.5;
  const n = jd - 2451545.0; // Days since J2000.0
  const L = normDeg(280.460 + 0.9856474 * n);
  const g = normDeg(357.528 + 0.9856003 * n);
  const gRad = (g * Math.PI) / 180;
  const lambda = L + 1.915 * Math.sin(gRad) + 0.020 * Math.sin(2 * gRad);
  return normDeg(lambda);
}

/**
 * Return the current 24 solar term corresponding to a solar ecliptic longitude.
 * @param {number} longitudeDeg
 */
export function getSolarTerm(longitudeDeg) {
  const norm = normDeg(longitudeDeg);
  const idx = Math.floor(norm / 15) % 24;
  return SOLAR_TERMS_24[idx];
}

/**
 * Resolve northern-hemisphere season from meteorological month (1..12).
 * @param {number} month
 * @returns {'spring'|'summer'|'autumn'|'winter'}
 */
function seasonFromMeteorologicalMonth(month) {
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}

/**
 * Resolve northern-hemisphere season from solar longitude using the 24 solar terms:
 * Start of Spring (315°) -> spring, Start of Summer (45°) -> summer,
 * Start of Autumn (135°) -> autumn, Start of Winter (225°) -> winter.
 * @param {number} lon
 * @returns {'spring'|'summer'|'autumn'|'winter'}
 */
function seasonFromSolarTerms(lon) {
  const l = normDeg(lon);
  if (l >= 315 || l < 45) return 'spring';
  if (l >= 45 && l < 135) return 'summer';
  if (l >= 135 && l < 225) return 'autumn';
  return 'winter';
}

/**
 * Resolve northern-hemisphere season from solar longitude using astronomical equinoxes/solstices:
 * 0° -> spring, 90° -> summer, 180° -> autumn, 270° -> winter.
 * @param {number} lon
 * @returns {'spring'|'summer'|'autumn'|'winter'}
 */
function seasonFromAstronomical(lon) {
  const l = normDeg(lon);
  if (l < 90) return 'spring';
  if (l < 180) return 'summer';
  if (l < 270) return 'autumn';
  return 'winter';
}

/**
 * Resolve the active season given options.
 *
 * @param {object} [options]
 * @param {Date|string} [options.date]
 * @param {'meteorological'|'solar-terms'|'astronomical'} [options.calendar='meteorological']
 * @param {'north'|'south'} [options.hemisphere='north']
 * @param {'auto'|'spring'|'summer'|'autumn'|'winter'} [options.override='auto']
 */
export function resolveSeason(options = {}) {
  const calendar = options.calendar ?? 'meteorological';
  const hemisphere = options.hemisphere ?? 'north';
  const override = options.override ?? 'auto';

  if (!CALENDARS.includes(calendar)) {
    throw new Error(`Invalid calendar "${calendar}". Expected one of: ${CALENDARS.join(', ')}`);
  }
  if (!HEMISPHERES.includes(hemisphere)) {
    throw new Error(`Invalid hemisphere "${hemisphere}". Expected one of: ${HEMISPHERES.join(', ')}`);
  }
  if (!OVERRIDES.includes(override)) {
    throw new Error(`Invalid override "${override}". Expected one of: ${OVERRIDES.join(', ')}`);
  }

  const parsed = parseDateInput(options.date, calendar);
  const solarLongitudeDeg = Number(getSolarLongitude(parsed.instant).toFixed(4));
  const solarTerm = getSolarTerm(solarLongitudeDeg);

  if (override !== 'auto') {
    return {
      season: override,
      source: 'override',
      calendar,
      hemisphere,
      override,
      dateIso: parsed.dateIso,
      solarLongitudeDeg,
      solarTerm,
    };
  }

  let northSeason;
  if (calendar === 'meteorological') {
    northSeason = seasonFromMeteorologicalMonth(parsed.month);
  } else if (calendar === 'solar-terms') {
    northSeason = seasonFromSolarTerms(solarLongitudeDeg);
  } else {
    northSeason = seasonFromAstronomical(solarLongitudeDeg);
  }

  const season = hemisphere === 'south' ? OPPOSITE_SEASON[northSeason] : northSeason;

  return {
    season,
    source: calendar,
    calendar,
    hemisphere,
    override,
    dateIso: parsed.dateIso,
    solarLongitudeDeg,
    solarTerm,
  };
}
