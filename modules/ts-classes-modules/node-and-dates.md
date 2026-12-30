# Files, Environment and Dates in Node

So far your programs have only printed to the screen. Real programs read and write files, take settings from the outside world, and work with dates. Node has built-in tools for all of it, and they need no installation.

## Reading and writing files

The `node:fs` module works with files. The `Sync` versions wait for the job to finish, which keeps simple programs simple. (Module 8 shows the non-blocking versions.) This example uses the operating system's temporary folder, so it leaves nothing behind:

```ts
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const folder = mkdtempSync(join(tmpdir(), "notes-"));
const file = join(folder, "todo.txt");

console.log(existsSync(file));

writeFileSync(file, "buy milk\nwalk dog\n");
console.log(existsSync(file));

const text = readFileSync(file, "utf8");
console.log(text.trim().split("\n"));

rmSync(folder, { recursive: true });
console.log(existsSync(folder));
```

```output
false
true
[ 'buy milk', 'walk dog' ]
false
```

- `writeFileSync(path, text)` creates the file, or **replaces** it if it exists.
- `readFileSync(path, "utf8")` returns the contents as text. The `"utf8"` says how to interpret the bytes. Without it you get raw binary data.
- `appendFileSync` adds to the end of a file instead of replacing it.
- `rmSync(path, { recursive: true })` deletes a folder and everything inside. Be careful with it.

## Handling a missing file

Reading a file that does not exist throws an error. Handle it with `try` and `catch`:

```ts
import { readFileSync } from "node:fs";

function readOrDefault(path: string, fallback: string): string {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return fallback;
  }
}

console.log(readOrDefault("this-file-does-not-exist.txt", "(empty)"));
```

```output
(empty)
```

The `catch` with no variable is allowed when you do not need the error. Module 8 covers errors in depth.

## Saving and loading JSON

JSON files are the usual way to keep structured data. Because `JSON.parse` returns an untyped value, you should check what you read. Here is the safe shape of the idea (Module 8 builds proper validation):

```ts
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

interface Settings {
  theme: string;
  fontSize: number;
}

function isSettings(value: unknown): value is Settings {
  return (
    typeof value === "object" &&
    value !== null &&
    "theme" in value &&
    typeof value.theme === "string" &&
    "fontSize" in value &&
    typeof value.fontSize === "number"
  );
}

const folder = mkdtempSync(join(tmpdir(), "settings-"));
const file = join(folder, "settings.json");

const original: Settings = { theme: "dark", fontSize: 16 };
writeFileSync(file, JSON.stringify(original, null, 2));

const loaded: unknown = JSON.parse(readFileSync(file, "utf8"));

if (isSettings(loaded)) {
  console.log(loaded.theme, loaded.fontSize + 1);
} else {
  console.log("settings file is invalid");
}

rmSync(folder, { recursive: true });
```

```output
dark 17
```

`JSON.stringify(value, null, 2)` writes readable, indented JSON. Notice that the parsed value is stored as `unknown`, then checked by a type guard before use. That is the safe habit.

## Listing a folder

```ts
import { mkdtempSync, mkdirSync, writeFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const folder = mkdtempSync(join(tmpdir(), "list-"));
writeFileSync(join(folder, "b.txt"), "b");
writeFileSync(join(folder, "a.txt"), "a");
mkdirSync(join(folder, "sub"));

console.log(readdirSync(folder).toSorted());

rmSync(folder, { recursive: true });
```

```output
[ 'a.txt', 'b.txt', 'sub' ]
```

## Paths: where is this file?

In an ES module there is no `__dirname`. Node provides `import.meta.dirname` (the folder of the current file) and `import.meta.filename`:

```ts
import { basename } from "node:path";

console.log(typeof import.meta.dirname);
console.log(basename(import.meta.filename).endsWith(".ts"));
```

```output
string
true
```

Use `join(import.meta.dirname, "data.json")` to find a file that sits next to your code, no matter which folder you started the program from.

## Command-line arguments

Anything you type after the file name is available in `process.argv`. The first two entries are Node and your script, so your own arguments begin at index 2:

```ts
const args = process.argv.slice(2);

console.log(args.length);
console.log(args[0] ?? "no first argument");
```

```output
0
no first argument
```

Run it as `node src/greet.ts Aroha` and `args` would be `["Aroha"]`. Treat arguments as text, and convert and check them yourself.

## Environment variables

Settings that change between machines, such as a password or a mode, belong in **environment variables**, not in your code. Read them from `process.env`. Each value is `string | undefined`, because a variable may not be set:

```ts
const mode = process.env["TS_COURSE_MODE"] ?? "development";
const port = Number(process.env["TS_COURSE_PORT"] ?? "3000");

console.log(mode);
console.log(port);
```

```output
development
3000
```

The names are made up for this lesson. Notice the type of `process.env["X"]` is `string | undefined`, and the `??` supplies a default. Never put secrets such as passwords directly in your source code, and do not commit them to version control.

## Exiting and exit codes

A program tells the operating system whether it succeeded with an **exit code**: `0` for success, anything else for failure. You can set it with `process.exitCode`:

```ts
function main(): void {
  console.log("working...");
  process.exitCode = 0;
}

main();
```

```output
working...
```

Calling `process.exit(1)` stops immediately and can cut off pending work, so prefer setting `process.exitCode` and letting the program end naturally.

## Dates and time

JavaScript's `Date` represents one instant in time. The key trap is **time zones**: the same instant looks different in different places. The safest habit is to store and exchange times in **UTC** (the universal reference), and convert to local time only for display:

```ts
const moment = new Date("2026-03-07T10:30:00Z");

console.log(moment.toISOString());
console.log(moment.getTime());
console.log(moment.getUTCFullYear(), moment.getUTCMonth() + 1, moment.getUTCDate());
```

```output
2026-03-07T10:30:00.000Z
1772879400000
2026 3 7
```

- The `Z` on the end of the text means UTC.
- `getTime()` is the number of milliseconds since 1 January 1970 UTC. It is the same everywhere.
- `getUTCMonth()` counts months from **0** (January is 0), which catches everyone out, so add 1 for the human month.

### Doing arithmetic with dates

Add or subtract milliseconds, or use the setter methods:

```ts
const start = new Date("2026-01-30T00:00:00Z");

const nextWeek = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
console.log(nextWeek.toISOString());

const later = new Date(start);
later.setUTCMonth(later.getUTCMonth() + 1);
console.log(later.toISOString());

const msPerDay = 24 * 60 * 60 * 1000;
const a = new Date("2026-03-01T00:00:00Z");
const b = new Date("2026-03-15T00:00:00Z");
console.log((b.getTime() - a.getTime()) / msPerDay);
```

```output
2026-02-06T00:00:00.000Z
2026-03-02T00:00:00.000Z
14
```

Look at the second line: adding one month to 30 January lands on 30 February, which does not exist, so JavaScript rolls it over into 2 March. Date arithmetic has many such edge cases. Test the awkward ones.

### Formatting dates for people

`Intl.DateTimeFormat` formats dates for a language and a time zone:

```ts
const moment = new Date("2026-03-07T10:30:00Z");

const nz = new Intl.DateTimeFormat("en-NZ", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Pacific/Auckland",
});

const utc = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeZone: "UTC",
});

console.log(nz.format(moment));
console.log(utc.format(moment));
```

```output
7 March 2026 at 11:30 pm
7 Mar 2026
```

Passing `timeZone` explicitly makes the result predictable, wherever the program runs. Auckland is 13 hours ahead of UTC in March, which is why 10:30 UTC shows as 11:30 pm.

### Checking for invalid dates

An unparseable date does not throw an error. It gives an **Invalid Date**, whose time is `NaN`:

```ts
const bad = new Date("not a date");

console.log(Number.isNaN(bad.getTime()));
console.log(String(bad));
```

```output
true
Invalid Date
```

Always check `Number.isNaN(date.getTime())` after parsing text you did not write yourself.

## Exercises

1. Write a program that writes three lines to a temporary file, reads them back, and prints how many lines there were. Delete the file afterwards.
2. Write `function daysBetween(from: string, to: string): number` taking two ISO date strings and returning the whole number of days between them.
3. Write `function getPort(): number` that reads `PORT` from the environment, defaults to `8080`, and throws an error if the value is not a valid whole number.
4. Why should you not use `new Date("2026-03-07")` and `getMonth()` for dates that cross time zones, and what should you use instead?

## Solutions

1. 

```ts
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const folder = mkdtempSync(join(tmpdir(), "lines-"));
const file = join(folder, "lines.txt");

writeFileSync(file, ["one", "two", "three"].join("\n") + "\n");
const lines = readFileSync(file, "utf8").trim().split("\n");

console.log(lines.length);

rmSync(folder, { recursive: true });
```

```output
3
```

2. 

```ts
function daysBetween(from: string, to: string): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  const diff = new Date(to).getTime() - new Date(from).getTime();
  return Math.round(diff / msPerDay);
}

console.log(daysBetween("2026-03-01", "2026-03-15"));
```

```output
14
```

3. 

```ts
function getPort(): number {
  const raw = process.env["PORT"] ?? "8080";
  const port = Number(raw);
  if (!Number.isInteger(port)) {
    throw new Error(`PORT must be a whole number, got "${raw}"`);
  }
  return port;
}

console.log(getPort());
```

```output
8080
```

4. A date written without a time, such as `"2026-03-07"`, is read as midnight UTC, but `getMonth()` and `getDate()` report in the machine's **local** time zone, so the day or month can come out different on different computers. Use the `getUTC...` methods, or store full ISO timestamps with `Z`, and convert to local time only for display with `Intl.DateTimeFormat`.
