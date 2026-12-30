# Handling Errors Well

Things go wrong: a file is missing, a number is not a number, the network drops. A program that handles problems gracefully is a good program. This lesson covers how errors work in JavaScript and TypeScript, how to create your own, and how to choose between throwing an error and returning a result.

## Throwing and catching

To signal a problem, **`throw`** an `Error`. Execution stops at that point and jumps to the nearest `catch` further up the chain of function calls:

```ts
function parseAge(text: string): number {
  const age = Number(text);
  if (!Number.isInteger(age) || age < 0) {
    throw new Error(`"${text}" is not a valid age`);
  }
  return age;
}

try {
  console.log(parseAge("30"));
  console.log(parseAge("abc"));
  console.log("not printed");
} catch (error) {
  if (error instanceof Error) {
    console.log("Problem:", error.message);
  }
}

console.log("program continues");
```

```output
30
Problem: "abc" is not a valid age
program continues
```

When `parseAge("abc")` throws, the rest of the `try` block is skipped. The `catch` block handles the problem, and the program carries on after the `try`/`catch`.

An `Error` has three useful properties: `message` (a description), `name` (the kind of error), and `stack` (where it happened, for debugging).

## Always throw `Error` objects

JavaScript lets you throw anything, including text:

```ts
try {
  throw "something broke";
} catch (error) {
  console.log(typeof error);
}
```

```output
string
```

Do not do this. Plain text has no stack trace, so debugging is far harder. Always throw `Error` objects, or objects of a class that extends `Error`.

## The `unknown` in `catch`

Because anything can be thrown, the variable in a `catch` clause has the type `unknown` under `strict`. You must narrow it before use:

```ts
function errorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === "string") {
    return error;
  }
  return "an unknown error occurred";
}

try {
  JSON.parse("{not valid json");
} catch (error) {
  console.log(errorMessage(error).length > 0);
}

console.log(errorMessage("plain text"));
console.log(errorMessage(42));
```

```output
true
plain text
an unknown error occurred
```

A small helper like `errorMessage` is worth keeping in every project, so every `catch` block can handle `unknown` the same way.

## `finally`: always run cleanup

```ts
function describeJob(shouldFail: boolean): string {
  const log: string[] = [];
  try {
    log.push("start");
    if (shouldFail) {
      throw new Error("boom");
    }
    log.push("success");
  } catch {
    log.push("failure");
  } finally {
    log.push("cleanup");
  }
  return log.join(" > ");
}

console.log(describeJob(false));
console.log(describeJob(true));
```

```output
start > success > cleanup
start > failure > cleanup
```

Code in `finally` runs whether the `try` succeeded, failed, or even returned early. Use it to release resources, such as closing a file or a connection.

## Custom error classes

Create your own error types by extending `Error`. This lets callers tell **kinds** of failure apart with `instanceof`:

```ts
class ValidationError extends Error {
  field: string;

  constructor(field: string, message: string) {
    super(message);
    this.name = "ValidationError";
    this.field = field;
  }
}

class NotFoundError extends Error {
  constructor(what: string) {
    super(`${what} was not found`);
    this.name = "NotFoundError";
  }
}

function findUser(id: number): string {
  if (id <= 0) {
    throw new ValidationError("id", "id must be positive");
  }
  if (id > 100) {
    throw new NotFoundError(`user ${id}`);
  }
  return `user-${id}`;
}

for (const id of [5, -1, 500]) {
  try {
    console.log(findUser(id));
  } catch (error) {
    if (error instanceof ValidationError) {
      console.log(`Bad input in "${error.field}": ${error.message}`);
    } else if (error instanceof NotFoundError) {
      console.log(`Missing: ${error.message}`);
    } else {
      throw error;
    }
  }
}
```

```output
user-5
Bad input in "id": id must be positive
Missing: user 500 was not found
```

Notice the final `else { throw error; }`. **If you do not know how to handle an error, rethrow it.** Swallowing unknown errors hides real bugs.

## Wrapping errors with `cause`

When you catch a low-level error and throw a higher-level one, keep the original in the `cause` option so nothing is lost:

```ts
function loadConfig(text: string): { port: number } {
  try {
    return JSON.parse(text) as { port: number };
  } catch (error) {
    throw new Error("Could not read the configuration", { cause: error });
  }
}

try {
  loadConfig("{ broken");
} catch (error) {
  if (error instanceof Error) {
    console.log(error.message);
    console.log(error.cause instanceof SyntaxError);
  }
}
```

```output
Could not read the configuration
true
```

The readable message tells the user what went wrong at their level, and `cause` keeps the technical details for whoever needs to debug it.

## Errors in asynchronous code

As you saw in the last lesson, a thrown error inside an `async` function becomes a rejected promise, and `await` re-throws it, so the same `try`/`catch` works:

```ts
async function risky(): Promise<string> {
  throw new Error("network down");
}

try {
  await risky();
} catch (error) {
  console.log("handled:", error instanceof Error ? error.message : error);
}
```

```output
handled: network down
```

If a promise rejects and **nobody handles it**, Node prints the error and terminates the process. That is much better than a program that silently carries on in a broken state.

## Throwing versus returning a `Result`

There are two styles for reporting a failure.

**Throwing** is natural for unexpected problems that most callers cannot do anything about, such as a corrupted file or a lost connection. The drawback: nothing in the function's *type* warns the caller that it can fail.

**Returning a `Result`** is better for **expected** failures that callers should handle, such as invalid user input. The failure is part of the return type, so the checker makes the caller deal with it:

```ts
type Result<T> = { ok: true; value: T } | { ok: false; error: string };

function parseAge(text: string): Result<number> {
  const age = Number(text);
  if (!Number.isInteger(age) || age < 0) {
    return { ok: false, error: `"${text}" is not a valid age` };
  }
  return { ok: true, value: age };
}

for (const input of ["42", "-3", "abc"]) {
  const result = parseAge(input);
  if (result.ok) {
    console.log("age:", result.value);
  } else {
    console.log("error:", result.error);
  }
}
```

```output
age: 42
error: "-3" is not a valid age
error: "abc" is not a valid age
```

A rough rule: **return a `Result` when failure is a normal outcome. Throw when something is truly exceptional.**

## Assertions that check invariants

Sometimes a condition must be true, or the program cannot continue safely. An **assertion function** throws if it is not, and tells TypeScript that the condition holds afterwards:

```ts
function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

function lengthOfName(name: string | undefined): number {
  assert(name !== undefined, "name is required");
  return name.length;
}

console.log(lengthOfName("Aroha"));

try {
  lengthOfName(undefined);
} catch (error) {
  console.log(error instanceof Error ? error.message : error);
}
```

```output
5
Assertion failed: name is required
```

The return type `asserts condition` means: "if this function returns normally, `condition` was true". After the `assert` line, TypeScript treats `name` as a `string`. Node also ships `node:assert`, with the same idea and richer comparisons.

## Good habits

- **Fail early and clearly.** Check inputs at the edges of your program, and give messages that say what was wrong and what to do.
- **Never swallow errors silently.** An empty `catch {}` hides bugs. At least log what happened.
- **Catch where you can do something useful.** Do not wrap every line in `try`. Let errors travel up to a place that knows how to respond.
- **Write messages for the person reading them**, including the bad value where it is safe to show.
- **Do not put secrets in error messages**, since errors are often logged.

## Exercises

1. Write a class `InsufficientFundsError extends Error` with `needed` and `available` numbers, and a function `withdraw(balance: number, amount: number): number` that throws it when `amount > balance`.
2. Write `function safeParseJson(text: string): Result<unknown>` that returns a failure instead of throwing for invalid JSON.
3. Write a function that opens a pretend resource (push `"opened"` to a log), does work that may throw, and always pushes `"closed"` in `finally`. Show both paths.
4. When should a function throw, and when should it return a `Result`?

## Solutions

1. 

```ts
class InsufficientFundsError extends Error {
  needed: number;
  available: number;

  constructor(needed: number, available: number) {
    super(`Need ${needed} but only ${available} available`);
    this.name = "InsufficientFundsError";
    this.needed = needed;
    this.available = available;
  }
}

function withdraw(balance: number, amount: number): number {
  if (amount > balance) {
    throw new InsufficientFundsError(amount, balance);
  }
  return balance - amount;
}

try {
  console.log(withdraw(100, 30));
  console.log(withdraw(100, 500));
} catch (error) {
  if (error instanceof InsufficientFundsError) {
    console.log(error.message, error.needed - error.available);
  }
}
```

```output
70
Need 500 but only 100 available 400
```

2. 

```ts
type Result<T> = { ok: true; value: T } | { ok: false; error: string };

function safeParseJson(text: string): Result<unknown> {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false, error: "invalid JSON" };
  }
}

console.log(safeParseJson('{"a":1}'));
console.log(safeParseJson("{oops"));
```

```output
{ ok: true, value: { a: 1 } }
{ ok: false, error: 'invalid JSON' }
```

3. 

```ts
function withResource(shouldFail: boolean): string[] {
  const log: string[] = [];
  log.push("opened");
  try {
    if (shouldFail) {
      throw new Error("work failed");
    }
    log.push("worked");
  } catch {
    log.push("recovered");
  } finally {
    log.push("closed");
  }
  return log;
}

console.log(withResource(false));
console.log(withResource(true));
```

```output
[ 'opened', 'worked', 'closed' ]
[ 'opened', 'recovered', 'closed' ]
```

4. Throw for unexpected, exceptional problems that callers usually cannot fix. Return a `Result` for expected failures, such as invalid input, that callers must handle, because the return type forces them to.
