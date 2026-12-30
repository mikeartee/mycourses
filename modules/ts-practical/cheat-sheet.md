# TypeScript Cheat Sheet

A one-page reference for everything in this course. Every code block here is checked by the compiler. Come back to this page when you cannot remember a piece of syntax.

## Commands

| Task | Command |
| --- | --- |
| Check types | `npx tsc` (or `npm run check`) |
| Check on every save | `npx tsc --watch` |
| Run a file | `node src/file.ts` |
| Run all tests | `node --test "src/**/*.test.ts"` |
| Show the effective config | `npx tsc --showConfig` |
| Create a project | `mkdir app`, `cd app`, `npm init -y`, `npm install --save-dev typescript @types/node` |

## Variables and basic types

```ts norun
const fixed = 10;
let changing = "text";

let age: number = 30;
let name: string = "Aroha";
let active: boolean = true;
let nothing: null = null;
let missing: undefined = undefined;
let big: bigint = 10n;

let maybe: string | undefined;
let list: number[] = [1, 2, 3];
let pair: [string, number] = ["a", 1];
let anything: unknown = JSON.parse("1");
```

## Literal types, unions and aliases

```ts norun
type Direction = "north" | "south" | "east" | "west";
type Id = string | number;
type Point = { x: number; y: number };
type Handler = (event: string) => void;

const sizes = ["s", "m", "l"] as const;
type Size = (typeof sizes)[number];
```

## Objects and interfaces

```ts norun
interface User {
  readonly id: number;
  name: string;
  email?: string;
  greet(): string;
}

interface Admin extends User {
  permissions: string[];
}

type Named = { name: string } & { id: number };

const lookup: Record<string, number> = {};
```

## Functions

```ts norun
function add(a: number, b: number): number {
  return a + b;
}

const double = (n: number): number => n * 2;

function greet(name: string, greeting = "Hello", suffix?: string): string {
  return `${greeting}, ${name}${suffix ?? ""}`;
}

function sum(...numbers: number[]): number {
  return numbers.reduce((a, b) => a + b, 0);
}

type Callback = (value: number) => void;
```

## Control flow

```ts norun
let age: number = 20;
const name: string = "a";
const list: number[] = [1, 2];

if (age > 18) {
} else if (age > 12) {
} else {
}

const label = age >= 18 ? "adult" : "minor";

switch (name) {
  case "a":
    break;
  default:
}

for (let i = 0; i < 5; i++) {}
for (const item of list) {}
while (age < 100) {
  age++;
}
```

## Narrowing

| Technique | Example |
| --- | --- |
| `typeof` | `typeof x === "string"` |
| Truthiness | `if (x) { ... }` |
| Equality | `x === undefined`, `x !== null` |
| `in` | `"swim" in animal` |
| `instanceof` | `error instanceof Error` |
| `Array.isArray` | `Array.isArray(x)` |
| Discriminant | `shape.kind === "circle"` |
| Type guard | `function isFish(a: Animal): a is Fish { ... }` |
| Assertion function | `function assert(c: unknown): asserts c { ... }` |

Exhaustive check at the end of a `switch`:

```ts norun
function exhaustive(value: never): never {
  throw new Error(`Unhandled: ${String(value)}`);
}
```

## Optional chaining and nullish operators

```ts
const user: { address?: { city?: string } } = {};

console.log(user.address?.city);
console.log(user.address?.city ?? "unknown");
```

```output
undefined
unknown
```

## Arrays

```ts
const nums = [3, 1, 2];

console.log(nums.map((n) => n * 2));
console.log(nums.filter((n) => n > 1));
console.log(nums.find((n) => n > 1));
console.log(nums.some((n) => n > 2), nums.every((n) => n > 0));
console.log(nums.reduce((total, n) => total + n, 0));
console.log(nums.toSorted((a, b) => a - b));
console.log([...nums, 4]);
console.log(nums.includes(2), nums.indexOf(2));
console.log(nums.at(-1), nums.slice(1));
```

```output
[ 6, 2, 4 ]
[ 3, 2 ]
3
true true
6
[ 1, 2, 3 ]
[ 3, 1, 2, 4 ]
true 2
2 [ 1, 2 ]
```

## Strings and numbers

```ts
const s = "  Hello, World  ";

console.log(s.trim().toLowerCase());
console.log(s.includes("World"), s.trim().startsWith("Hello"));
console.log(s.trim().split(", "));
console.log("7".padStart(3, "0"), "ab".repeat(2));
console.log(Number("42") + 1, parseInt("08", 10), (3.14159).toFixed(2));
console.log(Math.round(2.5), Math.floor(2.9), Math.max(1, 5, 3));
```

```output
hello, world
true true
[ 'Hello', 'World' ]
007 abab
43 8 3.14
3 2 5
```

## Destructuring and spread

```ts
const point = { x: 1, y: 2, z: 3 };
const { x, ...rest } = point;
const [first, second = 0] = [10];
const merged = { ...point, z: 99 };

console.log(x, rest, first, second, merged);
```

```output
1 { y: 2, z: 3 } 10 0 { x: 1, y: 2, z: 99 }
```

## Maps, sets and records

```ts
const map = new Map<string, number>([["a", 1]]);
map.set("b", 2);

const set = new Set([1, 2, 2, 3]);

console.log(map.get("b"), map.has("c"), map.size);
console.log([...set], set.has(2));
console.log(Object.entries({ k: 1 }), Object.keys({ k: 1 }));
```

```output
2 false 2
[ 1, 2, 3 ] true
[ [ 'k', 1 ] ] [ 'k' ]
```

## Generics

```ts norun
function first<T>(items: T[]): T | undefined {
  return items[0];
}

function getProp<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}

interface Box<T> {
  value: T;
}

type Result<T, E = string> = { ok: true; value: T } | { ok: false; error: E };
```

## Utility types

| Utility | Result |
| --- | --- |
| `Partial<T>` | all properties optional |
| `Required<T>` | all properties required |
| `Readonly<T>` | all properties read-only |
| `Pick<T, "a" \| "b">` | only those properties |
| `Omit<T, "a">` | everything except `a` |
| `Record<K, V>` | object with keys `K`, values `V` |
| `Exclude<U, X>` | remove `X` from union `U` |
| `Extract<U, X>` | keep only `X` from union `U` |
| `NonNullable<T>` | remove `null` and `undefined` |
| `ReturnType<typeof f>` | what `f` returns |
| `Parameters<typeof f>` | tuple of `f`'s parameter types |
| `Awaited<T>` | the value inside a promise |
| `keyof T` | union of `T`'s keys |
| `T[K]` | the type of property `K` |
| `typeof value` | the type of a value |

## Classes

```ts
class Account {
  readonly owner: string;
  private balance = 0;
  static count = 0;

  constructor(owner: string) {
    this.owner = owner;
    Account.count++;
  }

  deposit(amount: number): this {
    this.balance += amount;
    return this;
  }

  get total(): number {
    return this.balance;
  }
}

class Savings extends Account {
  override deposit(amount: number): this {
    return super.deposit(amount * 2);
  }
}

console.log(new Savings("Hana").deposit(5).total, Account.count);
```

```output
10 1
```

Not allowed in this course's setup, because they generate runtime code: `enum`, `namespace`, constructor parameter properties (`constructor(public x: number)`), and `import x = require(...)`.

## Modules

```ts skip
export function helper(): void {}
export default function main(): void {}
export type { User } from "./user.ts";

import main, { helper } from "./file.ts";
import type { User } from "./user.ts";
import * as everything from "./file.ts";
import { readFileSync } from "node:fs";
```

## Async

```ts
import { setTimeout as sleep } from "node:timers/promises";

async function load(n: number): Promise<number> {
  await sleep(5);
  return n * 2;
}

const one = await load(1);
const many = await Promise.all([load(1), load(2), load(3)]);
const settled = await Promise.allSettled([load(1)]);

console.log(one, many, settled[0]?.status);
```

```output
2 [ 2, 4, 6 ] fulfilled
```

## Errors

```ts
class AppError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "AppError";
  }
}

try {
  throw new AppError("failed", { cause: "disk" });
} catch (error) {
  if (error instanceof AppError) {
    console.log(error.name, error.message, error.cause);
  } else {
    throw error;
  }
} finally {
  console.log("cleanup");
}
```

```output
AppError failed disk
cleanup
```

## Files, environment and time

```ts norun
import { readFileSync, writeFileSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const text = readFileSync("a.txt", "utf8");
writeFileSync("b.txt", text);

const dir = import.meta.dirname;
const port = Number(process.env["PORT"] ?? "3000");
const args = process.argv.slice(2);
const now = new Date().toISOString();
```

## Tests

```ts norun
import { test, describe } from "node:test";
import assert from "node:assert/strict";

describe("math", () => {
  test("adds", () => {
    assert.equal(1 + 1, 2);
    assert.deepEqual([1], [1]);
    assert.throws(() => {
      throw new Error("x");
    });
  });
});
```

## Escape hatches (use rarely)

| Syntax | Meaning | Risk |
| --- | --- | --- |
| `value as Type` | claim a type | wrong claim crashes later |
| `value!` | claim not null | crashes if it is null |
| `// @ts-expect-error` | next line must be an error | stale when the error goes away, but it tells you |
| `any` | switch the checker off | spreads, hides bugs |

## Which one should I use?

| Question | Answer |
| --- | --- |
| Do not know the type of outside data? | `unknown`, then validate |
| A fixed set of choices? | union of string literals |
| Several shapes distinguished by a field? | discriminated union |
| An object shape other code may extend? | `interface` |
| Union, tuple or function type? | `type` |
| A lookup with unknown keys? | `Map`, or `Record<string, V>` |
| Unique values? | `Set` |
| Visit every item? | `for...of` |
| Transform a list? | `map` |
| A function that can fail in expected ways? | return a `Result` |
| A truly exceptional problem? | `throw new Error(...)` |
| Several independent async jobs? | `Promise.all` |
| An enum? | a union of literals, or an `as const` object |

## The strict mindset

1. Turn `strict` on and leave it on.
2. Let inference work. Annotate function parameters, return types, and empty collections.
3. Receive outside data as `unknown`, and validate at the boundary.
4. Model "one of several things" with unions, and let the compiler check you handle every case.
5. Fix the first error first. Read the last line of long messages.
6. Prefer `const`, immutable operations, and small pure functions.
