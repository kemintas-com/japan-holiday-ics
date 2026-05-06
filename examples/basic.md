# Basic Usage

Install dependencies:

```bash
npm install
```

Generate an iCalendar file and metadata:

```bash
npm run generate
```

The default output directory is `dist/`.

```text
dist/japan-holidays.ics
dist/meta.json
```

Use a local CSV file instead of downloading the Cabinet Office CSV:

```bash
node ./bin/japan-holiday-ics --csv-file ./syukujitsu.csv --out-dir dist
```

Customize the number of estimated future years:

```bash
node ./bin/japan-holiday-ics --out-dir dist --estimate-years 10
```
