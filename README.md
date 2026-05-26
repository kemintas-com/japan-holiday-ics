# japan-holiday-ics

Japanese holiday ICS generator based on CSV data published by the Cabinet Office.

日本の内閣府「国民の祝日」CSVをもとに、購読用のICSカレンダーを生成するツールです。

## Features / 機能

### English

- Generates iCalendar `.ics` files for Japanese public holidays.
- Uses CSV data published by the Cabinet Office as the primary source.
- Adds estimated future holidays when CSV data is not yet available.
- Supports substitute holidays and citizen's holidays.
- Generates metadata such as update time and supported date range.

### 日本語

- 日本の祝日を iCalendar `.ics` ファイルとして生成します。
- 内閣府が公開するCSVを主なデータソースとして使用します。
- CSV未掲載の将来年について、祝日法の規則にもとづくみなし祝日を追加できます。
- 振替休日と国民の休日に対応しています。
- 更新日時や対象期間などのメタデータを生成します。

## Installation / インストール

```bash
npm install
```

## Usage / 使い方

### English

Generate the calendar files:

```bash
npm run generate
```

Generated files are written to `dist/` by default:

```text
dist/japan-holidays.ics
dist/meta.json
```

You can also run the CLI directly:

```bash
node ./bin/japan-holiday-ics --out-dir dist --estimate-years 10
```

Available options:

```text
--out-dir <dir>          Output directory. Default: dist
--estimate-years <n>     Number of future years to estimate after the latest CSV year. Default: 10
--csv-url <url>          CSV URL published by the Cabinet Office. Uses the built-in official URL by default
--csv-file <path>        Read a local CSV file instead of downloading one
--calendar-name <name>   ICS calendar name. Default: Japan Holidays
```

### 日本語

カレンダーファイルを生成します:

```bash
npm run generate
```

生成ファイルはデフォルトで `dist/` に出力されます:

```text
dist/japan-holidays.ics
dist/meta.json
```

CLIを直接実行することもできます:

```bash
node ./bin/japan-holiday-ics --out-dir dist --estimate-years 10
```

利用可能なオプション:

```text
--out-dir <dir>          出力ディレクトリ。デフォルト: dist
--estimate-years <n>     CSV最終年の翌年から何年分をみなし生成するか。デフォルト: 10
--csv-url <url>          内閣府が公開するCSVのURL。デフォルトでは内蔵の公式URLを使用
--csv-file <path>        ダウンロードせず、ローカルCSVファイルを読み込む
--calendar-name <name>   ICSカレンダー名。デフォルト: Japan Holidays
```

## Public Calendar / 公開カレンダー

```text
https://kemintas.com/japan-holidays/japan-holidays.ics
webcal://kemintas.com/japan-holidays/japan-holidays.ics
```

### English

A generated public calendar is available at the URLs above.
This hosted calendar is provided as a generated output of this project.
The generator itself does not depend on these URLs.

### 日本語

生成済みの公開カレンダーを上記URLで配信しています。
このホスト済みカレンダーは、このプロジェクトの生成結果として提供されています。
生成ツール自体はこれらのURLに依存しません。

## Output Files / 出力ファイル

### English

`japan-holidays.ics` contains all-day holiday events suitable for calendar subscription.

`meta.json` contains generation metadata:

### 日本語

`japan-holidays.ics` には、カレンダー購読に適した終日予定の祝日イベントが含まれます。

`meta.json` には生成メタデータが含まれます:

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

## Data Source / データソース

### English

This tool uses the official Japanese public holiday CSV published by the Cabinet Office as the primary data source.
CSV data always takes precedence over estimated holiday rules.

### 日本語

このツールは、日本の祝日の公式データとして内閣府が公開するCSVを主なデータソースにします。
CSVデータは、みなし祝日の計算ルールより常に優先されます。

## Why / なぜ作るのか

### English

Many Japanese holiday calendars are outdated, incomplete, or unavailable via stable ICS/webcal URLs.
This project aims to provide a lightweight and reproducible generator based on CSV data published by the Cabinet Office, with estimated future holidays clearly separated from official CSV entries.

### 日本語

日本の祝日カレンダーには、古い、不完全、安定したICS/webcal URLで購読できない、といったものがあります。
このプロジェクトは、内閣府が公開するCSVにもとづく軽量で再現可能な生成ツールを提供し、公式CSVの祝日と将来のみなし祝日を明確に区別することを目的としています。

## Future Holiday Estimation / 将来祝日のみなし生成

### English

For years not yet included in the official CSV, this tool can generate estimated holidays based on Japanese holiday rules.
Estimated future holidays may change due to legal revisions or special one-off holidays.
Once official CSV data becomes available, the official CSV entries take precedence.

Substitute holidays and citizen's holidays are calculated from the combined list of official and estimated holidays.
CSV entries named `休日` are displayed as `国民の休日` unless they are detected as substitute holidays.

### 日本語

公式CSVにまだ含まれていない年について、このツールは祝日法の規則にもとづいて祝日をみなし生成できます。
みなし祝日は、法改正や一度限りの特別な祝日により変更される可能性があります。
公式CSVデータが利用可能になった場合は、公式CSVの内容が優先されます。

振替休日と国民の休日は、公式祝日とみなし祝日を合わせた一覧から計算されます。
CSV上の名称が `休日` の項目は、振替休日として検出されない限り `国民の休日` として表示されます。

## Development / 開発

```bash
npm run check
```

## License / ライセンス

MIT

### English

Please use GitHub Issues for questions, bug reports, and feature requests.

### 日本語

質問、バグ報告、機能要望は GitHub Issues を利用してください。
