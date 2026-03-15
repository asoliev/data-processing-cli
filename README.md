# Data Processing CLI

Interactive Node.js REPL tool for file navigation and data processing.

## Requirements

- Node.js 24.10.0+
- No external libraries

## Run

```bash
npm run start
```

On start:
- Prints welcome message
- Sets working directory to your home directory
- Shows current directory and waits for commands

Exit with:
- `.exit`
- `Ctrl+C`

## Command List

### Navigation

- `up`
- `cd <path>`
- `ls`

### Data Processing

- `csv-to-json --input <csv> --output <json>`
- `json-to-csv --input <json> --output <csv>`
- `count --input <file>`
- `hash --input <file> [--algorithm sha256|md5|sha512] [--save]`
- `hash-compare --input <file> --hash <hashFile> [--algorithm sha256|md5|sha512]`
- `encrypt --input <file> --output <encrypted> --password <password>`
- `decrypt --input <encrypted> --output <file> --password <password>`
- `log-stats --input <logs.txt> --output <stats.json>`

## Output Rules

- Invalid command shape: `Invalid input`
- Runtime/operation failure: `Operation failed`
- After each successful command, current directory is printed again

## Quick Example Session

```text
> cd /path/to/project
> csv-to-json --input workspace/data.csv --output workspace/data.json
> count --input workspace/file.txt
Lines: 2
Words: 5
Characters: 25
> hash --input workspace/file.txt --save
sha256: <digest>
> hash-compare --input workspace/file.txt --hash workspace/file.txt.sha256
OK
```

## Log Test Data Generator

```bash
node scripts/generate-logs.js --output workspace/logs.txt --lines 500000
```

Then run:

```text
> log-stats --input workspace/logs.txt --output workspace/stats.json
```

## Project Structure

```text
src/
  main.js
  repl.js
  navigation.js
  commands/
    csvToJson.js
    jsonToCsv.js
    count.js
    hash.js
    hashCompare.js
    encrypt.js
    decrypt.js
    logStats.js
  workers/
    logWorker.js
  utils/
    pathResolver.js
    argParser.js
scripts/
  generate-logs.js
```
