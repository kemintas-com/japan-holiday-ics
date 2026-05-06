# japan-holiday-ics

Japanese holiday ICS generator based on Cabinet Office CSV data.

日本の内閣府「国民の祝日」CSVをもとに、購読用のICSカレンダーを生成するツールです。

## Features

- Generates iCalendar `.ics` files for Japanese public holidays
- Uses Cabinet Office CSV data as the primary source
- Adds estimated future holidays when CSV data is not yet available
- Supports substitute holidays
- Supports citizen's holidays
- Generates metadata such as update time and supported date range

## Installation

```bash
npm install
```

## Usage

```bash
npm run generate
```

Generated files are written to `dist/` by default.

```text
dist/japan-holidays.ics
dist/meta.json
```

You can also run the CLI directly.

```bash
node ./bin/japan-holiday-ics --out-dir dist --estimate-years 10
```

Available options:

```text
--out-dir <dir>          Output directory. Default: dist
--estimate-years <n>     Number of future years to estimate after the latest CSV year. Default: 10
--csv-url <url>          Cabinet Office CSV URL. Uses the built-in official URL by default
--csv-file <path>        Read a local CSV file instead of downloading one
--calendar-name <name>   ICS calendar name. Default: Japan Holidays
```

## Public Calendar

A generated public calendar is available here:

```text
https://kemintas.com/japan-holidays/japan-holidays.ics
webcal://kemintas.com/japan-holidays/japan-holidays.ics
```

This hosted calendar is provided as a generated output of this project. The generator itself does not depend on this URL.

## Output Files

`japan-holidays.ics` contains all-day holiday events suitable for calendar subscription.

`meta.json` contains generation metadata:

```json
{
  "sourceUrl": "https://www8.cao.go.jp/chosei/shukujitsu/syukujitsu.csv",
  "sourceFile": null,
  "calendarUpdatedAt": "2026-01-01T00:00:00.000Z",
  "from": "1955-01-01",
  "to": "2036-12-31",
  "estimateYears": 10,
  "holidayCount": 1234,
  "substituteHolidayCount": 100
}
```

## Data Source

This tool uses the official Cabinet Office CSV for Japanese public holidays as the primary data source.

CSV data always takes precedence over estimated holiday rules.

## Why

Many Japanese holiday calendars are outdated, incomplete, or unavailable via stable ICS/webcal URLs.

This project aims to provide a lightweight and reproducible generator based on Cabinet Office CSV data, with estimated future holidays clearly separated from official CSV entries.

## Future Holiday Estimation

For years not yet included in the official CSV, this tool can generate estimated holidays based on Japanese holiday rules.

Estimated future holidays may change due to legal revisions or special one-off holidays. Once official CSV data becomes available, the official CSV entries take precedence.

Substitute holidays and citizen's holidays are calculated from the combined list of official and estimated holidays. CSV entries named `休日` are displayed as `国民の休日` unless they are detected as substitute holidays.

## Development

```bash
npm run check
```

## License

MIT

Please use GitHub Issues for questions, bug reports, and feature requests.
