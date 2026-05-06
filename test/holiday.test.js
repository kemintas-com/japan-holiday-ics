'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  addEstimatedHolidays,
  annotateHolidays,
  createIcs,
  parseHolidayCsv
} = require('../src/index');

test('detects substitute holiday after a Sunday holiday chain', () => {
  const rows = parseHolidayCsv(`date,name
2008/5/3,憲法記念日
2008/5/4,みどりの日
2008/5/5,こどもの日
2008/5/6,休日
`);

  const annotated = annotateHolidays(rows);
  const substitute = annotated.find((row) => row.dateKey === '2008-05-06');

  assert.equal(substitute.isSubstitute, true);
  assert.equal(substitute.type, 'substitute');
  assert.equal(substitute.displayName, '振替休日');
  assert.deepEqual(substitute.substituteSource, {
    dateKey: '2008-05-04',
    name: 'みどりの日'
  });
});

test('keeps non-substitute citizen holiday separate', () => {
  const rows = parseHolidayCsv(`date,name
2009/9/21,敬老の日
2009/9/22,休日
2009/9/23,秋分の日
`);

  const citizenHoliday = annotateHolidays(rows).find((row) => row.dateKey === '2009-09-22');

  assert.equal(citizenHoliday.isSubstitute, false);
  assert.equal(citizenHoliday.type, 'citizen');
  assert.equal(citizenHoliday.displayName, '国民の休日');
});

test('outputs all-day ICS events with substitute metadata', () => {
  const rows = annotateHolidays(parseHolidayCsv(`date,name
2026/1/1,元日
2026/5/6,振替休日
`));

  const ics = createIcs(rows);

  assert.match(ics, /BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /DTSTART;VALUE=DATE:20260101\r\n/);
  assert.match(ics, /X-JP-HOLIDAY-TYPE:substitute\r\n/);
  assert.match(ics, /X-JP-SUBSTITUTE-HOLIDAY:TRUE\r\n/);
});

test('adds estimated future holidays after the latest official year', () => {
  const rows = parseHolidayCsv(`date,name
2025/1/1,元日
2025/11/23,勤労感謝の日
`);

  const estimated = addEstimatedHolidays(rows, 1);
  const spring = estimated.find((row) => row.dateKey === '2026-03-20');
  const substitute = annotateHolidays(estimated).find((row) => row.dateKey === '2026-05-06');

  assert.equal(spring.name, '春分の日');
  assert.equal(spring.source, 'estimated');
  assert.equal(substitute.displayName, '振替休日');
  assert.equal(substitute.isSubstitute, true);
});

test('keeps official rows when estimated holidays overlap', () => {
  const rows = parseHolidayCsv(`date,name
2027/1/1,元日
2028/1/1,公式の元日
`);

  const estimated = addEstimatedHolidays(rows, 1);
  const newYear = estimated.find((row) => row.dateKey === '2028-01-01');

  assert.equal(newYear.name, '公式の元日');
  assert.equal(newYear.source, 'official');
});
