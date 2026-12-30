# Capstone Project: A Reading List Manager

You now know the whole language. In this lesson you will use all of it to build one complete program: a **command-line reading list**. You add books, mark them as started and finished with a rating, list them, and see statistics. Your list is saved to a file between runs.

It is a small program with a realistic shape. It reads untrusted data from a file, models its data with unions, keeps its logic in pure functions that are easy to test, reports expected failures as results instead of exceptions, uses async file access, and comes with automated tests. Everything in this lesson was compiled and run, and the tests and the sample session below are the real output.

## What you will build

```text
$ node src/main.ts add Dune "Frank Herbert" 412
Added "Dune"
$ node src/main.ts list
#1 Dune by Frank Herbert (412 pages) [to-read]
```

The commands are `add`, `list`, `start`, `finish`, `remove` and `stats`.

## The design

The most important step in any program is deciding how to split it. This one is split into five files, each with one job, and each knowing as little as possible about the others:

| File | Job | Does it touch the outside world? |
| --- | --- | --- |
| `book.ts` | The data types, and checking data read from a file | No |
| `library.ts` | The rules: add, start, finish, remove, list, statistics | No (pure functions) |
| `storage.ts` | Reading and writing the JSON file | Yes (files) |
| `cli.ts` | Turning command-line words into commands, running them, formatting output | No |
| `main.ts` | Wiring it all together | Yes (arguments, environment, files, exit code) |

Keeping the rules in pure functions that never read files or print anything is what makes them easy to test. Only `storage.ts` and `main.ts` do real input and output.

## Step 1: set up the project

Make a new folder and set it up exactly as you did in lesson 2 of module 1:

```bash
mkdir reading-list
cd reading-list
npm init -y
npm install --save-dev typescript @types/node
```

Edit `package.json` so it contains:

```json
{
  "name": "reading-list",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "check": "tsc",
    "test": "node --test \"src/**/*.test.ts\"",
    "start": "node src/main.ts"
  }
}
```

and create `tsconfig.json` with a stricter configuration than before, using the extra checks from the `tsconfig` lesson:

```json
{
  "compilerOptions": {
    "target": "esnext",
    "lib": ["esnext"],
    "module": "nodenext",
    "moduleDetection": "force",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "noImplicitOverride": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noEmit": true,
    "erasableSyntaxOnly": true,
    "verbatimModuleSyntax": true,
    "rewriteRelativeImportExtensions": true,
    "skipLibCheck": true,
    "types": ["node"]
  },
  "include": ["src"]
}
```

Create a `src` folder. All the code below goes inside it.

## Step 2: model the data (`src/book.ts`)

Start with the types, because they describe the whole problem. A book has a status that is one of exactly three values. You derive the type from an `as const` list, so the list of statuses and the type can never disagree. The same file defines a `Result` type for operations that can fail, and the function that checks data read from disk.

```ts skip
export const STATUSES = ["to-read", "reading", "finished"] as const;

export type Status = (typeof STATUSES)[number];

export interface Book {
  id: number;
  title: string;
  author: string;
  pages: number;
  status: Status;
  rating?: number;
}

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

export function ok<T>(value: T): Result<T> {
  return { ok: true, value };
}

export function fail(error: string): Result<never> {
  return { ok: false, error };
}

function isStatus(value: unknown): value is Status {
  return STATUSES.some((status) => status === value);
}

export function isBook(value: unknown): value is Book {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  const ratingOk = record["rating"] === undefined || typeof record["rating"] === "number";
  return (
    typeof record["id"] === "number" &&
    typeof record["title"] === "string" &&
    typeof record["author"] === "string" &&
    typeof record["pages"] === "number" &&
    isStatus(record["status"]) &&
    ratingOk
  );
}

export function parseBooks(raw: unknown): Result<Book[]> {
  if (!Array.isArray(raw)) {
    return fail("the saved data is not a list");
  }
  const books: Book[] = [];
  for (const [index, item] of raw.entries()) {
    if (!isBook(item)) {
      return fail(`item ${index + 1} in the saved data is not a valid book`);
    }
    books.push(item);
  }
  return ok(books);
}
```

Things to notice:

- **`Status`** is a union of literals, derived from `STATUSES`. The array is also useful at runtime, to check a text value.
- **`rating?`** is optional, because an unfinished book has no rating.
- **`Result<T>`** with the helpers `ok` and `fail` is the pattern from the error-handling lesson. A `fail` is a `Result<never>`, so it fits into any `Result<T>`.
- **`isBook`** is a type guard. It receives `unknown` and checks every field. This is the boundary check from the validation lesson: data from the file is never trusted.
- **`parseBooks`** checks a whole list and says which item is wrong.

## Step 3: the rules (`src/library.ts`)

Now the heart of the program. Every function takes the current list and returns either a new list or a failure. None of them changes its input, reads a file or prints a message.

```ts skip
import { fail, ok } from "./book.ts";
import type { Book, Result, Status } from "./book.ts";

export interface NewBook {
  title: string;
  author: string;
  pages: number;
}

export function addBook(books: readonly Book[], input: NewBook): Result<Book[]> {
  const title = input.title.trim();
  const author = input.author.trim();
  if (title === "" || author === "") {
    return fail("a book needs a title and an author");
  }
  if (!Number.isInteger(input.pages) || input.pages <= 0) {
    return fail("pages must be a positive whole number");
  }
  const duplicate = books.some(
    (book) => book.title.toLowerCase() === title.toLowerCase() && book.author.toLowerCase() === author.toLowerCase(),
  );
  if (duplicate) {
    return fail(`"${title}" by ${author} is already in the list`);
  }
  const nextId = books.reduce((highest, book) => Math.max(highest, book.id), 0) + 1;
  const book: Book = { id: nextId, title, author, pages: input.pages, status: "to-read" };
  return ok([...books, book]);
}

function updateBook(books: readonly Book[], id: number, change: (book: Book) => Result<Book>): Result<Book[]> {
  const target = books.find((book) => book.id === id);
  if (target === undefined) {
    return fail(`there is no book with id ${id}`);
  }
  const changed = change(target);
  if (!changed.ok) {
    return changed;
  }
  return ok(books.map((book) => (book.id === id ? changed.value : book)));
}

export function startReading(books: readonly Book[], id: number): Result<Book[]> {
  return updateBook(books, id, (book) => {
    if (book.status !== "to-read") {
      return fail(`"${book.title}" is already ${book.status}`);
    }
    return ok({ ...book, status: "reading" });
  });
}

export function finishBook(books: readonly Book[], id: number, rating: number): Result<Book[]> {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return fail("the rating must be a whole number from 1 to 5");
  }
  return updateBook(books, id, (book) => {
    if (book.status === "finished") {
      return fail(`"${book.title}" is already finished`);
    }
    return ok({ ...book, status: "finished", rating });
  });
}

export function removeBook(books: readonly Book[], id: number): Result<Book[]> {
  if (!books.some((book) => book.id === id)) {
    return fail(`there is no book with id ${id}`);
  }
  return ok(books.filter((book) => book.id !== id));
}

export function listBooks(books: readonly Book[], status?: Status): Book[] {
  const chosen = status === undefined ? [...books] : books.filter((book) => book.status === status);
  return chosen.toSorted((a, b) => a.title.localeCompare(b.title));
}

export interface Stats {
  total: number;
  byStatus: Record<Status, number>;
  pagesRead: number;
  averageRating: number | undefined;
}

export function stats(books: readonly Book[]): Stats {
  const byStatus: Record<Status, number> = { "to-read": 0, reading: 0, finished: 0 };
  let pagesRead = 0;
  const ratings: number[] = [];
  for (const book of books) {
    byStatus[book.status]++;
    if (book.status === "finished") {
      pagesRead += book.pages;
    }
    if (book.rating !== undefined) {
      ratings.push(book.rating);
    }
  }
  const averageRating =
    ratings.length === 0 ? undefined : ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length;
  return { total: books.length, byStatus, pagesRead, averageRating };
}
```

Things to notice:

- **`readonly Book[]`** parameters promise that the functions only read the list.
- **`[...books, book]`**, **`map`** and **`filter`** build new arrays instead of changing the old one.
- **`updateBook`** is a shared helper: it finds a book, runs a change function on it, and swaps the result into a new list. `startReading` and `finishBook` are tiny because it does the shared work.
- **`{ ...book, status: "reading" }`** copies a book with one field changed.
- **`Record<Status, number>`** forces `stats` to count every status. If you add a fourth status to `STATUSES`, the compiler points at this line.
- **`toSorted`** returns a sorted copy, so the original order is untouched.
- Rules are checked in the function itself: empty titles, bad page counts, duplicates, ratings outside 1 to 5.

## Step 4: reading and writing the file (`src/storage.ts`)

This file does the real input and output. It is async, because file access can be slow, and it returns a `Result` for problems the user can fix, such as a corrupted file.

```ts skip
import { readFile, writeFile } from "node:fs/promises";
import { fail, ok, parseBooks } from "./book.ts";
import type { Book, Result } from "./book.ts";

function isMissingFile(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

export async function loadBooks(path: string): Promise<Result<Book[]>> {
  let text: string;
  try {
    text = await readFile(path, "utf8");
  } catch (error) {
    if (isMissingFile(error)) {
      return ok([]);
    }
    throw error;
  }

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return fail(`${path} does not contain valid JSON`);
  }
  return parseBooks(raw);
}

export async function saveBooks(path: string, books: readonly Book[]): Promise<void> {
  await writeFile(path, JSON.stringify(books, null, 2) + "\n", "utf8");
}
```

Things to notice:

- A **missing file is normal**, not an error: the very first run has no list yet, so an empty list is returned. The check looks for the error code `ENOENT` ("no such file or directory"), and any other error is rethrown, because you do not know how to handle it.
- The text is parsed with `JSON.parse` into a variable of type **`unknown`**, never trusted, and then passed through `parseBooks`.
- A file that is not valid JSON becomes a clear failure message.
- `JSON.stringify(books, null, 2)` writes readable, indented JSON.

## Step 5: commands and output (`src/cli.ts`)

This file turns the words a person types into a typed **command**, and runs it. `Command` is a **discriminated union** with a `name` field, so each command carries exactly the data it needs.

```ts skip
import { fail, ok, STATUSES } from "./book.ts";
import type { Book, Result, Status } from "./book.ts";
import { addBook, finishBook, listBooks, removeBook, startReading, stats } from "./library.ts";

export type Command =
  | { name: "add"; title: string; author: string; pages: number }
  | { name: "list"; status: Status | undefined }
  | { name: "start"; id: number }
  | { name: "finish"; id: number; rating: number }
  | { name: "remove"; id: number }
  | { name: "stats" };

export const USAGE = `Usage:
  add <title> <author> <pages>
  list [to-read|reading|finished]
  start <id>
  finish <id> <rating 1-5>
  remove <id>
  stats`;

function toNumber(text: string | undefined, label: string): Result<number> {
  if (text === undefined || text.trim() === "") {
    return fail(`missing ${label}`);
  }
  const value = Number(text);
  return Number.isNaN(value) ? fail(`${label} must be a number, got "${text}"`) : ok(value);
}

export function parseCommand(args: readonly string[]): Result<Command> {
  const [name, first, second, third] = args;

  switch (name) {
    case "add": {
      if (first === undefined || second === undefined) {
        return fail("add needs a title, an author and a page count");
      }
      const pages = toNumber(third, "pages");
      return pages.ok ? ok({ name: "add", title: first, author: second, pages: pages.value }) : pages;
    }
    case "list": {
      if (first === undefined) {
        return ok({ name: "list", status: undefined });
      }
      const status = STATUSES.find((candidate) => candidate === first);
      return status === undefined ? fail(`unknown status "${first}"`) : ok({ name: "list", status });
    }
    case "start":
    case "remove": {
      const id = toNumber(first, "id");
      return id.ok ? ok({ name, id: id.value }) : id;
    }
    case "finish": {
      const id = toNumber(first, "id");
      if (!id.ok) {
        return id;
      }
      const rating = toNumber(second, "rating");
      return rating.ok ? ok({ name: "finish", id: id.value, rating: rating.value }) : rating;
    }
    case "stats":
      return ok({ name: "stats" });
    case undefined:
      return fail("no command given");
    default:
      return fail(`unknown command "${name}"`);
  }
}

export function formatBook(book: Book): string {
  const rating = book.rating === undefined ? "" : ` ${"*".repeat(book.rating)}`;
  return `#${book.id} ${book.title} by ${book.author} (${book.pages} pages) [${book.status}]${rating}`;
}

export interface Outcome {
  books: readonly Book[];
  message: string;
  changed: boolean;
}

export function execute(command: Command, books: readonly Book[]): Result<Outcome> {
  switch (command.name) {
    case "add": {
      const result = addBook(books, command);
      return result.ok ? ok({ books: result.value, message: `Added "${command.title}"`, changed: true }) : result;
    }
    case "start": {
      const result = startReading(books, command.id);
      return result.ok ? ok({ books: result.value, message: `Started book ${command.id}`, changed: true }) : result;
    }
    case "finish": {
      const result = finishBook(books, command.id, command.rating);
      return result.ok ? ok({ books: result.value, message: `Finished book ${command.id}`, changed: true }) : result;
    }
    case "remove": {
      const result = removeBook(books, command.id);
      return result.ok ? ok({ books: result.value, message: `Removed book ${command.id}`, changed: true }) : result;
    }
    case "list": {
      const shown = listBooks(books, command.status);
      const message = shown.length === 0 ? "No books to show" : shown.map(formatBook).join("\n");
      return ok({ books, message, changed: false });
    }
    case "stats": {
      const summary = stats(books);
      const average = summary.averageRating === undefined ? "n/a" : summary.averageRating.toFixed(1);
      const message = [
        `Books: ${summary.total}`,
        `To read: ${summary.byStatus["to-read"]}, reading: ${summary.byStatus.reading}, finished: ${summary.byStatus.finished}`,
        `Pages read: ${summary.pagesRead}`,
        `Average rating: ${average}`,
      ].join("\n");
      return ok({ books, message, changed: false });
    }
    default: {
      const unreachable: never = command;
      return unreachable;
    }
  }
}
```

Things to notice:

- **`const [name, first, second, third] = args`** destructures the arguments. Each is `string | undefined`, because `noUncheckedIndexedAccess` makes the checker honest about missing arguments.
- **`parseCommand`** is one big `switch` on `name`. The `"start"` and `"remove"` cases share code. Inside them, `name` has the type `"start" | "remove"`, so `{ name, id: id.value }` is a valid command.
- **`execute`** has a final `default` branch that assigns the command to a variable of type `never`. If you add a new command to the union and forget to handle it here, this line stops compiling. It is the exhaustiveness check from the narrowing lesson.
- **`Outcome`** tells the caller the new list, the message to show, and whether anything changed, so `main` only saves when needed.
- Failures from `library.ts` pass straight through. `result.ok ? ... : result` returns the failure unchanged.

## Step 6: wire it together (`src/main.ts`)

`main.ts` is the only file that touches the process: arguments, environment and exit code.

```ts skip
import { join } from "node:path";
import { execute, parseCommand, USAGE } from "./cli.ts";
import { loadBooks, saveBooks } from "./storage.ts";

async function main(args: readonly string[]): Promise<number> {
  const command = parseCommand(args);
  if (!command.ok) {
    console.error(`Error: ${command.error}\n\n${USAGE}`);
    return 1;
  }

  const path = process.env["READING_LIST_FILE"] ?? join(process.cwd(), "books.json");

  const loaded = await loadBooks(path);
  if (!loaded.ok) {
    console.error(`Error: ${loaded.error}`);
    return 1;
  }

  const outcome = execute(command.value, loaded.value);
  if (!outcome.ok) {
    console.error(`Error: ${outcome.error}`);
    return 1;
  }

  if (outcome.value.changed) {
    await saveBooks(path, outcome.value.books);
  }
  console.log(outcome.value.message);
  return 0;
}

process.exitCode = await main(process.argv.slice(2));
```

Things to notice:

- **Top-level `await`** runs `main`, and the number it returns becomes `process.exitCode`: 0 for success and 1 for a problem, as the Node lesson recommended.
- Errors go to **`console.error`**, normal output to `console.log`.
- The file location comes from the `READING_LIST_FILE` environment variable, with a default. The value is `string | undefined`, handled with `??`.
- The flow reads like a story: parse the command, load the list, run the command, save if it changed, show the message. Every step that can fail is checked before moving on.

## Step 7: check it and run it

Run the checker. Silence means success:

```bash
npm run check
```

Now try it. This is a real session, captured from this exact code (the file location was set with `READING_LIST_FILE`, so it left your own files alone):

```text
��$   n o d e   s r c / m a i n . t s   l i s t  
 N o   b o o k s   t o   s h o w  
  
 $   n o d e   s r c / m a i n . t s   a d d   D u n e   " F r a n k   H e r b e r t "   4 1 2  
 A d d e d   " D u n e "  
  
 $   n o d e   s r c / m a i n . t s   a d d   E m m a   " J a n e   A u s t e n "   4 7 4  
 A d d e d   " E m m a "  
  
 $   n o d e   s r c / m a i n . t s   a d d   D u n e   " F r a n k   H e r b e r t "   4 1 2  
 E r r o r :   " D u n e "   b y   F r a n k   H e r b e r t   i s   a l r e a d y   i n   t h e   l i s t  
 ( e x i t   c o d e   1 )  
  
 $   n o d e   s r c / m a i n . t s   s t a r t   1  
 S t a r t e d   b o o k   1  
  
 $   n o d e   s r c / m a i n . t s   f i n i s h   2   4  
 F i n i s h e d   b o o k   2  
  
 $   n o d e   s r c / m a i n . t s   f i n i s h   1   9  
 E r r o r :   t h e   r a t i n g   m u s t   b e   a   w h o l e   n u m b e r   f r o m   1   t o   5  
 ( e x i t   c o d e   1 )  
  
 $   n o d e   s r c / m a i n . t s   l i s t  
 # 1   D u n e   b y   F r a n k   H e r b e r t   ( 4 1 2   p a g e s )   [ r e a d i n g ]  
 # 2   E m m a   b y   J a n e   A u s t e n   ( 4 7 4   p a g e s )   [ f i n i s h e d ]   * * * *  
  
 $   n o d e   s r c / m a i n . t s   l i s t   f i n i s h e d  
 # 2   E m m a   b y   J a n e   A u s t e n   ( 4 7 4   p a g e s )   [ f i n i s h e d ]   * * * *  
  
 $   n o d e   s r c / m a i n . t s   s t a t s  
 B o o k s :   2  
 T o   r e a d :   0 ,   r e a d i n g :   1 ,   f i n i s h e d :   1  
 P a g e s   r e a d :   4 7 4  
 A v e r a g e   r a t i n g :   4 . 0  
  
 $   n o d e   s r c / m a i n . t s   r e m o v e   7  
 E r r o r :   t h e r e   i s   n o   b o o k   w i t h   i d   7  
 ( e x i t   c o d e   1 )  
  
 $   n o d e   s r c / m a i n . t s   d a n c e  
 E r r o r :   u n k n o w n   c o m m a n d   " d a n c e "  
  
 U s a g e :  
     a d d   < t i t l e >   < a u t h o r >   < p a g e s >  
     l i s t   [ t o - r e a d | r e a d i n g | f i n i s h e d ]  
     s t a r t   < i d >  
     f i n i s h   < i d >   < r a t i n g   1 - 5 >  
     r e m o v e   < i d >  
     s t a t s  
 ( e x i t   c o d e   1 )  
 
```

Look at the failures. A duplicate book, a rating of 9, an unknown id and an unknown command each give a clear message and a non-zero exit code, and none of them crashes the program.

## Step 8: tests

A program is not finished until you have a way to know it still works. These tests use the `node:test` runner from the testing lesson. First the rules:

```ts skip
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { addBook, finishBook, listBooks, removeBook, startReading, stats } from "./library.ts";
import type { Book } from "./book.ts";

const dune: Book = { id: 1, title: "Dune", author: "Herbert", pages: 412, status: "to-read" };
const emma: Book = { id: 2, title: "Emma", author: "Austen", pages: 474, status: "finished", rating: 4 };

describe("addBook", () => {
  test("adds a book with the next id and the to-read status", () => {
    const result = addBook([dune], { title: "Cosmos", author: "Sagan", pages: 365 });
    assert.ok(result.ok);
    assert.equal(result.value.length, 2);
    assert.deepEqual(result.value[1], { id: 2, title: "Cosmos", author: "Sagan", pages: 365, status: "to-read" });
  });

  test("does not change the original list", () => {
    const original = [dune];
    addBook(original, { title: "Cosmos", author: "Sagan", pages: 365 });
    assert.equal(original.length, 1);
  });

  test("rejects an empty title", () => {
    const result = addBook([], { title: "  ", author: "Someone", pages: 10 });
    assert.equal(result.ok, false);
  });

  test("rejects a duplicate, ignoring case", () => {
    const result = addBook([dune], { title: "dune", author: "HERBERT", pages: 412 });
    assert.equal(result.ok, false);
  });

  test("rejects pages that are not a positive whole number", () => {
    assert.equal(addBook([], { title: "A", author: "B", pages: 0 }).ok, false);
    assert.equal(addBook([], { title: "A", author: "B", pages: 2.5 }).ok, false);
  });
});

describe("startReading and finishBook", () => {
  test("moves a book from to-read to reading", () => {
    const result = startReading([dune], 1);
    assert.ok(result.ok);
    assert.equal(result.value[0]?.status, "reading");
  });

  test("cannot start a book that is already finished", () => {
    assert.equal(startReading([emma], 2).ok, false);
  });

  test("finishing records the rating", () => {
    const result = finishBook([dune], 1, 5);
    assert.ok(result.ok);
    assert.equal(result.value[0]?.status, "finished");
    assert.equal(result.value[0]?.rating, 5);
  });

  test("rejects a rating outside 1 to 5", () => {
    assert.equal(finishBook([dune], 1, 6).ok, false);
    assert.equal(finishBook([dune], 1, 0).ok, false);
  });

  test("reports an unknown id", () => {
    const result = finishBook([dune], 99, 3);
    assert.ok(!result.ok);
    assert.match(result.error, /no book with id 99/);
  });
});

describe("removeBook, listBooks and stats", () => {
  test("removes by id", () => {
    const result = removeBook([dune, emma], 1);
    assert.ok(result.ok);
    assert.deepEqual(result.value, [emma]);
  });

  test("lists sorted by title and filters by status", () => {
    assert.deepEqual(listBooks([emma, dune]).map((b) => b.title), ["Dune", "Emma"]);
    assert.deepEqual(listBooks([emma, dune], "finished").map((b) => b.title), ["Emma"]);
  });

  test("calculates statistics", () => {
    const summary = stats([dune, emma]);
    assert.equal(summary.total, 2);
    assert.deepEqual(summary.byStatus, { "to-read": 1, reading: 0, finished: 1 });
    assert.equal(summary.pagesRead, 474);
    assert.equal(summary.averageRating, 4);
  });

  test("has no average rating when nothing is rated", () => {
    assert.equal(stats([dune]).averageRating, undefined);
  });
});
```

Then the command parser, the executor and the data check:

```ts skip
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { execute, formatBook, parseCommand } from "./cli.ts";
import { parseBooks } from "./book.ts";
import type { Book } from "./book.ts";

const dune: Book = { id: 1, title: "Dune", author: "Herbert", pages: 412, status: "to-read" };

describe("parseCommand", () => {
  test("parses add", () => {
    const result = parseCommand(["add", "Dune", "Herbert", "412"]);
    assert.ok(result.ok);
    assert.deepEqual(result.value, { name: "add", title: "Dune", author: "Herbert", pages: 412 });
  });

  test("parses list with and without a status", () => {
    const all = parseCommand(["list"]);
    const some = parseCommand(["list", "reading"]);
    assert.ok(all.ok && some.ok);
    assert.deepEqual(all.value, { name: "list", status: undefined });
    assert.deepEqual(some.value, { name: "list", status: "reading" });
  });

  test("rejects an unknown command, a missing id and a bad number", () => {
    assert.equal(parseCommand(["dance"]).ok, false);
    assert.equal(parseCommand(["start"]).ok, false);
    assert.equal(parseCommand(["finish", "1", "five"]).ok, false);
    assert.equal(parseCommand([]).ok, false);
  });
});

describe("execute", () => {
  test("add changes the list and says so", () => {
    const result = execute({ name: "add", title: "Emma", author: "Austen", pages: 474 }, [dune]);
    assert.ok(result.ok);
    assert.equal(result.value.changed, true);
    assert.equal(result.value.books.length, 2);
  });

  test("list does not change anything", () => {
    const result = execute({ name: "list", status: undefined }, [dune]);
    assert.ok(result.ok);
    assert.equal(result.value.changed, false);
    assert.equal(result.value.message, "#1 Dune by Herbert (412 pages) [to-read]");
  });

  test("an invalid change comes back as an error", () => {
    const result = execute({ name: "remove", id: 42 }, [dune]);
    assert.equal(result.ok, false);
  });
});

describe("formatBook and parseBooks", () => {
  test("shows stars for a rated book", () => {
    assert.match(formatBook({ ...dune, status: "finished", rating: 3 }), /\*\*\*$/);
  });

  test("accepts good saved data and rejects bad saved data", () => {
    assert.equal(parseBooks([dune]).ok, true);
    assert.equal(parseBooks("nope").ok, false);
    assert.equal(parseBooks([{ id: "1", title: "x" }]).ok, false);
  });
});
```

Run them:

```bash
npm test
```

Every test passes, and the summary at the end reads:

```text cli
ℹ tests 22
ℹ suites 6
ℹ pass 22
ℹ fail 0
```

Notice what the tests do not need: no files, no fake clock, no mocks. Because `library.ts` and `cli.ts` are pure, the tests just call functions and compare results. That is the payoff of the design from the start of the lesson.

Two details in the tests are worth studying. The line `assert.ok(result.ok)` does more than check a value: after it, TypeScript knows that `result` is the success case, so `result.value` can be read. And the test `does not change the original list` protects the promise made by the `readonly` parameters.

## What you used

Every module of the course appears somewhere in this program:

| Module | Where it appears |
| --- | --- |
| 1. Getting started | `const`, `let`, types, the `tsconfig` file, the `check` and `start` scripts |
| 2. Control flow | `switch`, `if`, loops, string methods, number parsing |
| 3. Functions | Parameters with types, callbacks passed to `find`, `some` and `map`, closures in `updateBook` |
| 4. Data structures | Arrays, objects, `Record`, spread, destructuring, array methods |
| 5. The type system | Unions, literals, discriminated unions, narrowing, `unknown`, type guards, `never` |
| 6. Generics | `Result<T>`, `Promise<Result<Book[]>>`, the `ok` helper |
| 7. Classes and modules | Modules and imports, `import type`, Node's `path`, `fs`, `process` |
| 8. Async and errors | `async`/`await`, `try`/`catch`, `ENOENT`, results instead of exceptions, validating file data |
| 9. Practical TypeScript | Strict `tsconfig`, reading errors, and tests |

## Extend it

The best way to learn is to change a working program. Try these in order, from easiest to hardest. For each one, write the test first.

1. **Search.** Add a `search <text>` command that lists books whose title or author contains the text, ignoring case. Add it to the `Command` union, and let the compiler show you every place that needs updating.
2. **Edit pages.** Add `pages <id> <number>` to correct a page count, reusing `updateBook`.
3. **Tags.** Add an optional `tags: string[]` to `Book`, a `tag <id> <word>` command, and a `list --tag <word>` filter. Update `isBook` so saved data is still checked.
4. **Dates.** Record when a book was finished (store an ISO string) and show the number of books finished this year in `stats`.
5. **Export.** Add `export` that prints the list as CSV. Think about titles that contain commas.
6. **A new status.** Add `"abandoned"` to `STATUSES`. Count how many places the compiler makes you fix. That list is exactly what the type system is for.
7. **Undo.** Keep the previous list in a second file so that `undo` can restore it. Decide where that belongs in the design.
8. **A real validator.** Replace `isBook` with the schema library you built in the validation lesson.

## Where to go from here

You now have a solid foundation. Some good next steps:

- **Read other people's TypeScript.** Open the source of a small library you use, and see how much you understand now.
- **Read the official TypeScript Handbook and the Node.js documentation.** They are free and thorough, and after this course they will read easily.
- **Pick a project that matters to you** and build it end to end. A script that tidies your files, a small web server, a tool for a hobby. Reaching the end of one real project teaches more than any number of exercises.
- **Learn a framework or a runtime** when you have a reason to. Frameworks such as React, Express or Astro all use TypeScript, and the language skills in this course carry over to all of them.
- **Keep `strict` on, validate what comes in, and let the compiler help you.** Those three habits carry most of what makes TypeScript worth using.

Congratulations on finishing the course.
