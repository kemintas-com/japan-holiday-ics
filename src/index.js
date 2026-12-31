'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');

const DEFAULT_SOURCE_URL = 'https://www8.cao.go.jp/chosei/shukujitsu/syukujitsu.csv';
const DEFAULT_OUT_DIR = 'dist';
const DEFAULT_CALENDAR_NAME = 'Japan Holidays';
const DEFAULT_ESTIMATE_YEARS = 10;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

class StopError extends Error {
  constructor(message) {
    super(message);
    this.name = 'StopError';
  }
}

function parseArgs(argv) {
  const parsed = {};

  const args = [...argv];
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (!arg.startsWith('--')) {
      throw new StopError(`Unknown argument: ${arg}`);
    }

    const equalsIndex = arg.indexOf('=');
    if (equalsIndex !== -1) {
      parsed[arg.slice(2, equalsIndex)] = arg.slice(equalsIndex + 1);
      continue;
    }

    const key = arg.slice(2);
    const next = args[i + 1];
    if (!next || next.startsWith('--')) {
      parsed[key] = true;
    } else {
      parsed[key] = next;
      i += 1;
    }
  }

  return parsed;
}

function normalizeCliOptions(rawOptions = {}) {
  const outDir = rawOptions['out-dir'] || rawOptions.outDir || rawOptions.outputDir || DEFAULT_OUT_DIR;
  const output = rawOptions.output || path.join(String(outDir), 'japan-holidays.ics');
  const metaOutput = rawOptions['meta-output'] || rawOptions.metaOutput || path.join(String(outDir), 'meta.json');
  const estimateYears = rawOptions['estimate-years'] || rawOptions.estimateYears || DEFAULT_ESTIMATE_YEARS;
  const input = rawOptions['csv-file'] || rawOptions.input;
  const url = rawOptions['csv-url'] || rawOptions.url || DEFAULT_SOURCE_URL;
  const calendarName = rawOptions['calendar-name'] || rawOptions.calendarName || DEFAULT_CALENDAR_NAME;

  return {
    ...rawOptions,
    outDir,
    output,
    metaOutput,
    input,
    url,
    calendarName,
    'estimate-years': estimateYears
  };
}

function parseDate(value) {
  const match = String(value || '').trim().match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (!match) {
    throw new StopError(`Invalid date: ${value}`);
  }

  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  const day = Number.parseInt(match[3], 10);
  // UTC keeps calendar dates independent of the host time zone. Check all three
  // parts because Date normalizes impossible dates into a different month.
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new StopError(`Invalid date: ${value}`);
  }

  return date;
}

function formatDate(date) {
  const year = String(date.getUTCFullYear()).padStart(4, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatIcsDate(date) {
  return formatDate(date).replaceAll('-', '');
}

function addDays(date, days) {
  return new Date(date.getTime() + days * MS_PER_DAY);
}

function createHolidayRow(year, month, day, name, source = 'official') {
  const date = new Date(Date.UTC(year, month - 1, day));
  return {
    date,
    dateKey: formatDate(date),
    name,
    source
  };
}

function nthWeekdayOfMonth(year, month, weekday, nth) {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const offset = (weekday - first.getUTCDay() + 7) % 7;
  return 1 + offset + (nth - 1) * 7;
}

function getVernalEquinoxDay(year) {
  // Formula published by the National Astronomical Observatory of Japan for 1980-2099.
  return Math.floor(20.8431 + 0.242194 * (year - 1980) - Math.floor((year - 1980) / 4));
}

function getAutumnalEquinoxDay(year) {
  // Formula published by the National Astronomical Observatory of Japan for 1980-2099.
  return Math.floor(23.2488 + 0.242194 * (year - 1980) - Math.floor((year - 1980) / 4));
}

function parseCsvLine(line) {
  const values = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      values.push(current);
      current = '';
    } else {
      current += char;
    }
  }

  values.push(current);
  return values;
}

function parseHolidayCsv(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((line) => line.trim() !== '');
  const rows = lines.slice(1).map((line) => {
    const [dateText, name] = parseCsvLine(line);
    return {
      date: parseDate(dateText),
      dateKey: formatDate(parseDate(dateText)),
      name: String(name || '').trim(),
      source: 'official'
    };
  });

  rows.sort((a, b) => a.date.getTime() - b.date.getTime());
  return rows;
}

function generateEstimatedNationalHolidays(year) {
  return [
    createHolidayRow(year, 1, 1, '元日', 'estimated'),
    createHolidayRow(year, 1, nthWeekdayOfMonth(year, 1, 1, 2), '成人の日', 'estimated'),
    createHolidayRow(year, 2, 11, '建国記念の日', 'estimated'),
    createHolidayRow(year, 2, 23, '天皇誕生日', 'estimated'),
    createHolidayRow(year, 3, getVernalEquinoxDay(year), '春分の日', 'estimated'),
    createHolidayRow(year, 4, 29, '昭和の日', 'estimated'),
    createHolidayRow(year, 5, 3, '憲法記念日', 'estimated'),
    createHolidayRow(year, 5, 4, 'みどりの日', 'estimated'),
    createHolidayRow(year, 5, 5, 'こどもの日', 'estimated'),
    createHolidayRow(year, 7, nthWeekdayOfMonth(year, 7, 1, 3), '海の日', 'estimated'),
    createHolidayRow(year, 8, 11, '山の日', 'estimated'),
    createHolidayRow(year, 9, nthWeekdayOfMonth(year, 9, 1, 3), '敬老の日', 'estimated'),
    createHolidayRow(year, 9, getAutumnalEquinoxDay(year), '秋分の日', 'estimated'),
    createHolidayRow(year, 10, nthWeekdayOfMonth(year, 10, 1, 2), 'スポーツの日', 'estimated'),
    createHolidayRow(year, 11, 3, '文化の日', 'estimated'),
    createHolidayRow(year, 11, 23, '勤労感謝の日', 'estimated')
  ];
}

function getMaxHolidayYear(rows) {
  return Math.max(...rows.map((row) => row.date.getUTCFullYear()));
}

function isEstimatedRangeDate(date, startYear, endYear) {
  const year = date.getUTCFullYear();
  return year >= startYear && year <= endYear;
}

function addEstimatedHolidays(rows, years) {
  const estimateYears = Number.parseInt(years, 10);
  if (!Number.isInteger(estimateYears) || estimateYears <= 0 || rows.length === 0) {
    return rows;
  }

  const startYear = getMaxHolidayYear(rows) + 1;
  const endYear = startYear + estimateYears - 1;
  // Seed the map with official dates. Estimates may only fill unused keys.
  const holidaysByDate = new Map(rows.map((row) => [row.dateKey, row]));

  for (let year = startYear; year <= endYear; year += 1) {
    for (const row of generateEstimatedNationalHolidays(year)) {
      if (!holidaysByDate.has(row.dateKey)) {
        holidaysByDate.set(row.dateKey, row);
      }
    }
  }

  // Substitute holidays are assigned to the first non-holiday after a Sunday holiday.
  for (const row of [...holidaysByDate.values()].sort((a, b) => a.date - b.date)) {
    if (!isEstimatedRangeDate(row.date, startYear, endYear) || row.date.getUTCDay() !== 0) {
      continue;
    }

    let cursor = addDays(row.date, 1);
    while (holidaysByDate.has(formatDate(cursor))) {
      cursor = addDays(cursor, 1);
    }

    if (isEstimatedRangeDate(cursor, startYear, endYear)) {
      const substitute = createHolidayRow(
        cursor.getUTCFullYear(),
        cursor.getUTCMonth() + 1,
        cursor.getUTCDate(),
        '休日',
        'estimated'
      );
      holidaysByDate.set(substitute.dateKey, substitute);
    }
  }

  // Citizen's holidays are weekdays sandwiched between two national holidays.
  for (let year = startYear; year <= endYear; year += 1) {
    let cursor = new Date(Date.UTC(year, 0, 2));
    const end = new Date(Date.UTC(year, 11, 30));
    while (cursor <= end) {
      const dateKey = formatDate(cursor);
      const previousKey = formatDate(addDays(cursor, -1));
      const nextKey = formatDate(addDays(cursor, 1));
      if (
        !holidaysByDate.has(dateKey) &&
        holidaysByDate.has(previousKey) &&
        holidaysByDate.has(nextKey)
      ) {
        const citizen = createHolidayRow(
          year,
          cursor.getUTCMonth() + 1,
          cursor.getUTCDate(),
          '休日',
          'estimated'
        );
        holidaysByDate.set(citizen.dateKey, citizen);
      }
      cursor = addDays(cursor, 1);
    }
  }

  return [...holidaysByDate.values()].sort((a, b) => a.date - b.date);
}

function decodeCabinetOfficeCsv(buffer) {
  return new TextDecoder('shift_jis').decode(buffer);
}

async function fetchHolidayCsv(sourceUrl) {
  let response;
  try {
    response = await fetch(sourceUrl, {
      headers: {
        'user-agent': 'japan-holiday-ics/1.0'
      }
    });
  } catch (error) {
    throw new StopError(`CSV fetch failed: ${error.message}`);
  }

  if (!response.ok) {
    throw new StopError(`CSV fetch failed: HTTP ${response.status}`);
  }

  return decodeCabinetOfficeCsv(Buffer.from(await response.arrayBuffer()));
}

async function readHolidayCsv(inputPath) {
  const buffer = await fs.readFile(inputPath);
  return decodeCabinetOfficeCsv(buffer);
}

function getSubstituteSource(row, holidaysByDate) {
  if (row.name.includes('振替休日')) {
    return null;
  }
  if (row.name !== '休日') {
    return null;
  }

  let cursor = addDays(row.date, -1);
  // Official CSV rows named "休日" can mean either a substitute holiday or a citizen's holiday.
  // Looking backward across a holiday run identifies the Sunday holiday that caused substitution.
  while (holidaysByDate.has(formatDate(cursor))) {
    const holiday = holidaysByDate.get(formatDate(cursor));
    if (cursor.getUTCDay() === 0 && holiday.name !== '休日') {
      return holiday;
    }
    cursor = addDays(cursor, -1);
  }

  return null;
}

function annotateHolidays(rows) {
  const holidaysByDate = new Map(rows.map((row) => [row.dateKey, row]));

  return rows.map((row) => {
    const substituteSource = getSubstituteSource(row, holidaysByDate);
    const isNamedSubstitute = row.name.includes('振替休日');
    const isSubstitute = isNamedSubstitute || Boolean(substituteSource);
    const type = isSubstitute ? 'substitute' : row.name === '休日' ? 'citizen' : 'national';
    const displayName = isSubstitute && row.name === '休日'
      ? '振替休日'
      : type === 'citizen'
        ? '国民の休日'
        : row.name;

    return {
      ...row,
      displayName,
      type,
      isSubstitute,
      substituteSource: substituteSource
        ? {
            dateKey: substituteSource.dateKey,
            name: substituteSource.name
          }
        : null
    };
  });
}

function filterByDateRange(rows, fromText, toText) {
  const from = fromText ? parseDate(fromText) : null;
  const to = toText ? parseDate(toText) : null;
  return rows.filter((row) => {
    if (from && row.date < from) {
      return false;
    }
    if (to && row.date > to) {
      return false;
    }
    return true;
  });
}

function escapeIcsText(value) {
  return String(value)
    .replaceAll('\\', '\\\\')
    .replaceAll(';', '\\;')
    .replaceAll(',', '\\,')
    .replaceAll('\r\n', '\\n')
    .replaceAll('\n', '\\n');
}

function foldIcsLine(line) {
  // RFC 5545 lines are limited to 75 octets. Count UTF-8 bytes, not JS string length.
  const chars = [...line];
  const lines = [];
  let current = '';
  let currentBytes = 0;

  for (const char of chars) {
    const bytes = Buffer.byteLength(char, 'utf8');
    if (currentBytes + bytes > 75) {
      lines.push(current);
      current = ` ${char}`;
      // The continuation space counts toward the next line’s byte limit.
      currentBytes = 1 + bytes;
    } else {
      current += char;
      currentBytes += bytes;
    }
  }

  lines.push(current);
  return lines.join('\r\n');
}

function createEvent(row) {
  // An all-day event ends at the exclusive start of the following date.
  const endDate = addDays(row.date, 1);
  const description = row.isSubstitute && row.substituteSource
    ? `振替元: ${row.substituteSource.dateKey} ${row.substituteSource.name}`
    : row.type === 'citizen'
      ? '国民の休日'
      : row.displayName;

  return [
    'BEGIN:VEVENT',
    `UID:japan-holiday-${row.dateKey}@japan-holiday-ics`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')}`,
    `DTSTART;VALUE=DATE:${formatIcsDate(row.date)}`,
    `DTEND;VALUE=DATE:${formatIcsDate(endDate)}`,
    `SUMMARY:${escapeIcsText(row.displayName)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    `CATEGORIES:${row.isSubstitute ? '振替休日' : row.type === 'citizen' ? '国民の休日' : '祝日'}`,
    `X-JP-HOLIDAY-TYPE:${row.type}`,
    `X-JP-SUBSTITUTE-HOLIDAY:${row.isSubstitute ? 'TRUE' : 'FALSE'}`,
    row.substituteSource ? `X-JP-SUBSTITUTE-SOURCE-DATE:${row.substituteSource.dateKey}` : null,
    'TRANSP:TRANSPARENT',
    'END:VEVENT'
  ].filter(Boolean);
}

function createIcs(rows, options = {}) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//japan-holiday-ics//Japanese Holiday ICS//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(options.calendarName || DEFAULT_CALENDAR_NAME)}`,
    'X-WR-TIMEZONE:Asia/Tokyo',
    'REFRESH-INTERVAL;VALUE=DURATION:PT24H',
    'X-PUBLISHED-TTL:PT24H',
    ...rows.flatMap(createEvent),
    'END:VCALENDAR'
  ];

  return `${lines.map(foldIcsLine).join('\r\n')}\r\n`;
}

async function buildCalendar(options = {}) {
  const normalizedOptions = normalizeCliOptions(options);
  const csvText = normalizedOptions.input
    ? await readHolidayCsv(String(normalizedOptions.input))
    : await fetchHolidayCsv(String(normalizedOptions.url));
  // Classify before filtering. A substitute can refer to a Sunday outside the requested range.
  const sourceRows = addEstimatedHolidays(
    parseHolidayCsv(csvText),
    normalizedOptions['estimate-years']
  );
  const rows = filterByDateRange(
    annotateHolidays(sourceRows),
    normalizedOptions.from,
    normalizedOptions.to
  );
  return {
    ics: createIcs(rows, normalizedOptions),
    rows,
    sourceUrl: normalizedOptions.input ? null : normalizedOptions.url,
    sourceFile: normalizedOptions.input ? String(normalizedOptions.input) : null,
    estimateYears: Number.parseInt(normalizedOptions['estimate-years'], 10) || 0
  };
}

async function runBuild(options) {
  const normalizedOptions = normalizeCliOptions(options);
  const output = path.resolve(String(normalizedOptions.output));
  const metaOutput = path.resolve(String(normalizedOptions.metaOutput));
  const result = await buildCalendar(normalizedOptions);
  const rangeFrom = result.rows[0]?.dateKey || null;
  const rangeTo = result.rows[result.rows.length - 1]?.dateKey || null;
  const updatedAt = new Date().toISOString();
  const meta = {
    sourceUrl: result.sourceUrl,
    sourceFile: result.sourceFile,
    calendarUpdatedAt: updatedAt,
    from: rangeFrom,
    to: rangeTo,
    estimateYears: result.estimateYears,
    holidayCount: result.rows.length,
    substituteHolidayCount: result.rows.filter((row) => row.isSubstitute).length
  };

  await fs.mkdir(path.dirname(output), { recursive: true });
  await fs.mkdir(path.dirname(metaOutput), { recursive: true });
  await fs.writeFile(output, result.ics, 'utf8');
  await fs.writeFile(metaOutput, `${JSON.stringify(meta, null, 2)}\n`, 'utf8');
  const substitutes = meta.substituteHolidayCount;
  console.log(`Wrote ${result.rows.length} holidays (${substitutes} substitute holidays) to ${output}`);
  console.log(`Wrote metadata to ${metaOutput}`);
}

async function main() {
  await runBuild(parseArgs(process.argv.slice(2)));
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error instanceof StopError ? error.message : error);
    process.exitCode = 1;
  });
}

module.exports = {
  addEstimatedHolidays,
  annotateHolidays,
  createIcs,
  decodeCabinetOfficeCsv,
  filterByDateRange,
  normalizeCliOptions,
  parseArgs,
  parseHolidayCsv,
  runBuild
};
