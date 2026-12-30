# Promises and `async`/`await`

Some jobs take time: reading a big file, asking a server for data, waiting one second. If your program froze while it waited, nothing else could happen. **Asynchronous** code lets the program start a slow job, carry on with other work, and come back when the job is done. This lesson explains how, from first principles.

## The problem: waiting without freezing

JavaScript runs your code on a single thread, one step at a time. Slow tasks are handed off to the system, and your code is told when they finish. You saw the oldest way in module 3, with `setTimeout` and a callback:

```ts
console.log("1: start");

setTimeout(() => {
  console.log("3: after the delay");
}, 100);

console.log("2: still running");
```

```output
1: start
2: still running
3: after the delay
```

The program does not wait at the `setTimeout`. It carries on to line 2, and the callback runs later. The trouble with callbacks is that several steps in a row become deeply nested and hard to read, and errors are hard to handle. **Promises** fix that.

## What a Promise is

A **`Promise<T>`** is an object that stands for a value that **will be available later**. It is in one of three states:

- **pending**: the work is not finished yet.
- **fulfilled**: the work succeeded, and there is a value of type `T`.
- **rejected**: the work failed, and there is an error.

```ts
function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

const promise = wait(50);
console.log(promise);

promise.then(() => {
  console.log("done waiting");
});
```

```output
Promise { <pending> }
done waiting
```

`new Promise((resolve) => ...)` creates one. Calling `resolve(value)` fulfils it. `.then(callback)` says what to do when it is fulfilled. `Promise<void>` means "a promise that finishes with no useful value".

## `async` and `await`

Chaining `.then` calls works, but modern code uses two keywords that make asynchronous code read like ordinary top-to-bottom code:

- An **`async` function** always returns a promise. Whatever it `return`s is wrapped in one.
- **`await`** pauses an async function until a promise settles, then gives you its value.

```ts
import { setTimeout as sleep } from "node:timers/promises";

async function fetchPrice(item: string): Promise<number> {
  await sleep(50);
  return item === "tea" ? 4.5 : 3;
}

async function main(): Promise<void> {
  console.log("asking...");
  const price = await fetchPrice("tea");
  console.log("price is", price);
}

await main();
```

```output
asking...
price is 4.5
```

While `main` is paused at `await`, the rest of the program is free to run. The `await` makes the pause easy to read: the next line runs only once `price` is known. `node:timers/promises` offers a `setTimeout` that already returns a promise, which is why it is imported as `sleep` here.

The `Promise<number>` return type says "this function eventually produces a number". You always write the promise in the return type of an `async` function:

```ts error
async function broken(): number {
  return 5;
}
```

```text
The return type of an async function or method must be the global Promise<T> type. Did you mean to write 'Promise<number>'?
```

## Top-level `await`

In an ES module you can use `await` directly at the top of the file, as the examples above do with `await main()`. Outside a module, you must wrap it in an `async` function.

## Reading the order of events

Asynchronous code runs in an order that surprises people at first. Predict the output of this program before you read the answer:

```ts
console.log("A");

setTimeout(() => console.log("B (timer)"), 0);

Promise.resolve().then(() => console.log("C (promise)"));

console.log("D");
```

```output
A
D
C (promise)
B (timer)
```

First the ordinary lines run: `A`, then `D`. Then, **promise callbacks run before timer callbacks**, so `C` comes before `B`, even though the timer's delay is zero. The rule: all the synchronous code finishes first, then pending promise callbacks, then timers.

## Errors with `try`/`catch`

If a promise is **rejected**, `await` throws the error, and you catch it with an ordinary `try`/`catch`:

```ts
async function loadUser(id: number): Promise<string> {
  if (id < 0) {
    throw new Error("ids cannot be negative");
  }
  return `user-${id}`;
}

async function main(): Promise<void> {
  try {
    console.log(await loadUser(7));
    console.log(await loadUser(-1));
    console.log("never reached");
  } catch (error) {
    console.log("caught:", error instanceof Error ? error.message : error);
  } finally {
    console.log("cleanup");
  }
}

await main();
```

```output
user-7
caught: ids cannot be negative
cleanup
```

`finally` runs whether or not an error occurred, which makes it the place for cleanup, such as closing a file. A thrown error inside an `async` function becomes a rejected promise, and the caller meets it when it awaits.

**A common mistake is forgetting `await`.** Without it, you get the promise itself instead of its result, and errors escape unnoticed:

```ts error
async function getCount(): Promise<number> {
  return 3;
}

async function main(): Promise<void> {
  const count = getCount();
  console.log(count + 1);
}

await main();
```

```text
Operator '+' cannot be applied to types 'Promise<number>' and '1'.
```

The checker catches this one because a `Promise<number>` is not a `number`. (A lint rule called "no floating promises" catches the harder version, where you call an async function and ignore the result entirely.)

## Doing things in sequence and in parallel

Awaiting one call after another runs them **in sequence**: the second does not start until the first finishes.

```ts
import { setTimeout as sleep } from "node:timers/promises";

async function task(name: string, ms: number): Promise<string> {
  await sleep(ms);
  return name;
}

const start = Date.now();

const a = await task("first", 100);
const b = await task("second", 100);

const elapsed = Date.now() - start;
console.log(a, b);
console.log(elapsed >= 190 ? "took about 200ms" : "too fast?");
```

```output
first second
took about 200ms
```

If the jobs do not depend on each other, start them all and wait for them together with **`Promise.all`**:

```ts
import { setTimeout as sleep } from "node:timers/promises";

async function task(name: string, ms: number): Promise<string> {
  await sleep(ms);
  return name;
}

const start = Date.now();

const [a, b, c] = await Promise.all([task("first", 100), task("second", 100), task("third", 100)]);

const elapsed = Date.now() - start;
console.log(a, b, c);
console.log(elapsed < 250 ? "took about 100ms" : "too slow?");
```

```output
first second third
took about 100ms
```

`Promise.all` takes an array of promises and returns a promise of an array of results, **in the same order**. TypeScript even keeps the individual types, so with a mix of `Promise<string>` and `Promise<number>` you would get a `[string, number]` tuple. If **any** promise rejects, `Promise.all` rejects straight away.

## `Promise.allSettled` and `Promise.race`

When you want **every** outcome, success or failure, use `allSettled`:

```ts
async function maybeFail(n: number): Promise<number> {
  if (n % 2 === 0) {
    throw new Error(`${n} is even`);
  }
  return n * 10;
}

const results = await Promise.allSettled([maybeFail(1), maybeFail(2), maybeFail(3)]);

for (const result of results) {
  if (result.status === "fulfilled") {
    console.log("ok:", result.value);
  } else {
    console.log("failed:", (result.reason as Error).message);
  }
}
```

```output
ok: 10
failed: 2 is even
ok: 30
```

Each result is a discriminated union with a `status` field, the pattern from module 5. `Promise.race` settles as soon as the **first** promise settles, which is useful for timeouts:

```ts
import { setTimeout as sleep } from "node:timers/promises";

async function slowTask(): Promise<string> {
  await sleep(200);
  return "finished";
}

async function timeout(ms: number): Promise<string> {
  await sleep(ms);
  return "timed out";
}

console.log(await Promise.race([slowTask(), timeout(50)]));
```

```output
timed out
```

## Waiting for each item in a loop

Use `for...of` with `await` to process items one at a time, in order:

```ts
import { setTimeout as sleep } from "node:timers/promises";

async function shout(item: string): Promise<string> {
  await sleep(10);
  return item.toUpperCase();
}

const items = ["a", "b", "c"];
const done: string[] = [];

for (const item of items) {
  done.push(await shout(item));
}

console.log(done);
```

```output
[ 'A', 'B', 'C' ]
```

Careful: `items.forEach(async (item) => { await ... })` does **not** wait. `forEach` ignores the promises its callback returns. To run them in parallel and wait for all, use `Promise.all(items.map(...))`:

```ts
import { setTimeout as sleep } from "node:timers/promises";

async function shout(item: string): Promise<string> {
  await sleep(10);
  return item.toUpperCase();
}

const done = await Promise.all(["a", "b", "c"].map((item) => shout(item)));

console.log(done);
```

```output
[ 'A', 'B', 'C' ]
```

## Typing promises

You will write `Promise<T>` often:

```ts
interface User {
  id: number;
  name: string;
}

async function getUser(id: number): Promise<User | undefined> {
  const users: User[] = [{ id: 1, name: "Aroha" }];
  return users.find((u) => u.id === id);
}

const found = await getUser(1);
const missing = await getUser(2);

console.log(found?.name, missing?.name);
```

```output
Aroha undefined
```

`Awaited<Promise<User | undefined>>` is `User | undefined`, which is exactly what `await` gives you. A function that merely **returns** a promise (without being `async`) has the same `Promise<T>` return type.

## Reading files without blocking

Last module used `readFileSync`, which waits. The non-blocking versions live in `node:fs/promises` and return promises:

```ts
import { mkdtemp, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const folder = await mkdtemp(join(tmpdir(), "async-"));
const file = join(folder, "hello.txt");

await writeFile(file, "hello from a promise");
const text = await readFile(file, "utf8");

console.log(text);

await rm(folder, { recursive: true });
```

```output
hello from a promise
```

## Fetching data from the internet

Node has a built-in `fetch` function for HTTP requests. It returns a promise, and so does reading its body. This example is type-checked but not run, because it needs the network. Anything that comes from outside your program is untrusted, so the result is stored as `unknown`:

```ts norun
async function loadJson(url: string): Promise<unknown> {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return response.json();
}

const data = await loadJson("https://example.com/data.json");
console.log(data);
```

Two details matter here. `fetch` does **not** throw for a failed status such as 404, so you must check `response.ok` yourself. And `response.json()` is a promise too. The next lessons show how to check what you receive before you use it.

## Exercises

1. Write `async function double(n: number): Promise<number>` that waits 10 ms and returns `n * 2`. Call it with `await` and print the result.
2. Using `Promise.all`, double the numbers `1`, `2` and `3` in parallel, and print the array.
3. Write `async function retry<T>(fn: () => Promise<T>, attempts: number): Promise<T>` that tries `fn` up to `attempts` times, returning the first success, or throwing the last error.
4. Predict the output order: a `console.log("x")`, then a `setTimeout` logging `"y"` after 0 ms, then a `Promise.resolve().then` logging `"z"`, then `console.log("w")`.

## Solutions

1. 

```ts
import { setTimeout as sleep } from "node:timers/promises";

async function double(n: number): Promise<number> {
  await sleep(10);
  return n * 2;
}

console.log(await double(21));
```

```output
42
```

2. 

```ts
import { setTimeout as sleep } from "node:timers/promises";

async function double(n: number): Promise<number> {
  await sleep(10);
  return n * 2;
}

console.log(await Promise.all([1, 2, 3].map(double)));
```

```output
[ 2, 4, 6 ]
```

3. 

```ts
async function retry<T>(fn: () => Promise<T>, attempts: number): Promise<T> {
  let lastError: unknown;
  for (let i = 1; i <= attempts; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

let calls = 0;

const result = await retry(async () => {
  calls++;
  if (calls < 3) {
    throw new Error("not yet");
  }
  return `succeeded on call ${calls}`;
}, 5);

console.log(result);
```

```output
succeeded on call 3
```

4. The output is `x`, `w`, `z`, `y`. The synchronous lines run first (`x`, `w`), then the promise callback (`z`), then the timer (`y`).
