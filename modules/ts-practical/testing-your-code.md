# Testing Your Code

The compiler proves that your types fit together. It cannot prove that your program does the right thing. A function can have perfect types and still calculate the wrong total. **Tests** are small programs that run your code with known inputs and check the results. They catch the mistakes types cannot, and they let you change code later without fear.

Node has a test runner built in, so you need to install nothing.

## A first test

Put the code you want to test in one file, and the tests in another. First, `src/cart.ts`:

```ts skip
export interface Item {
  name: string;
  price: number;
  quantity: number;
}

export function total(items: readonly Item[]): number {
  let sum = 0;
  for (const item of items) {
    sum += item.price * item.quantity;
  }
  return sum;
}

export function applyDiscount(amount: number, percent: number): number {
  if (percent < 0 || percent > 100) {
    throw new RangeError("percent must be between 0 and 100");
  }
  return amount - (amount * percent) / 100;
}

export async function loadPrice(name: string): Promise<number> {
  if (name === "tea") {
    return 450;
  }
  throw new Error(`unknown item: ${name}`);
}
```

Prices are whole cents (450 means $4.50), so the arithmetic stays exact, as module 1 advised. Now the tests, in `src/cart.test.ts`:

```ts skip
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { total, applyDiscount, loadPrice } from "./cart.ts";
import type { Item } from "./cart.ts";

describe("total", () => {
  test("adds up price times quantity", () => {
    const items: Item[] = [
      { name: "tea", price: 450, quantity: 2 },
      { name: "cake", price: 600, quantity: 1 },
    ];
    assert.equal(total(items), 1500);
  });

  test("is zero for an empty cart", () => {
    assert.equal(total([]), 0);
  });
});

describe("applyDiscount", () => {
  test("takes a percentage off", () => {
    assert.equal(applyDiscount(200, 25), 150);
  });

  test("rejects a percentage over 100", () => {
    assert.throws(() => applyDiscount(100, 150), RangeError);
  });
});

test("loadPrice finds a known item", async () => {
  assert.equal(await loadPrice("tea"), 450);
});

test("loadPrice rejects an unknown item", async () => {
  await assert.rejects(loadPrice("unicorn"), { message: "unknown item: unicorn" });
});

test("objects are compared by value", () => {
  assert.deepEqual({ a: 1, list: [1, 2] }, { a: 1, list: [1, 2] });
});
```

Run it:

```bash
node --test src/cart.test.ts
```

You will see a report like this (the times will differ):

```text cli
▶ total
  ✔ adds up price times quantity (0.48ms)
  ✔ is zero for an empty cart (0.09ms)
✔ total (1.18ms)
▶ applyDiscount
  ✔ takes a percentage off (0.12ms)
  ✔ rejects a percentage over 100 (0.27ms)
✔ applyDiscount (0.50ms)
✔ loadPrice finds a known item (0.10ms)
✔ loadPrice rejects an unknown item (0.45ms)
✔ objects are compared by value (0.52ms)
ℹ tests 7
ℹ suites 2
ℹ pass 7
ℹ fail 0
```

Each tick is a passing test. A cross would show a failing one, with the details underneath.

## The parts of a test

- **`test(name, function)`** defines one test. Give it a name that reads as a sentence about the behaviour: "rejects a percentage over 100".
- **`describe(name, function)`** groups related tests under a heading.
- **`assert`** from `node:assert/strict` makes checks. A test **passes** if it finishes without throwing, and **fails** if an assertion throws.

Always import `node:assert/strict`. The plain `node:assert` module has an older, looser `equal` that converts types before comparing.

## The assertions you will use most

| Assertion | Checks that |
| --- | --- |
| `assert.equal(a, b)` | `a` and `b` are the same value (primitives) |
| `assert.deepEqual(a, b)` | objects or arrays have the same contents |
| `assert.notEqual(a, b)` | the values differ |
| `assert.ok(value)` | `value` is truthy |
| `assert.throws(fn, ErrorType)` | calling `fn` throws that kind of error |
| `await assert.rejects(promise, matcher)` | the promise rejects with a matching error |
| `assert.match(text, /regex/)` | text matches a pattern |

When an assertion fails, Node shows the **expected** and **actual** values side by side, which is usually enough to see the problem.

## What to test

Aim for tests that are **small, independent and about behaviour**:

1. **The normal case** that most callers hit.
2. **The edges**: empty input, zero, one item, the largest allowed value.
3. **Failures**: invalid input should throw or return an error, and you should check that it does.
4. **Each bug you fix.** Write a test that fails because of the bug, fix the code, and watch it pass. The bug can never quietly return.

A test should not depend on another test, nor on the order they run in. Set up what each test needs inside the test itself.

## Test-driven development in miniature

A very effective habit is to write the test **first**:

1. Write a test for the behaviour you want. Run it. It **fails**, because the code does not exist yet. That proves the test can fail.
2. Write the smallest code that makes it pass.
3. Tidy up the code, running the tests after each change.

The failing first step is important. A test that has never failed might be testing nothing at all.

## Running tests while you work

```bash
node --test --watch src/cart.test.ts
```

`--watch` re-runs the tests every time you save a file. To run only tests whose name matches some words:

```bash
node --test --test-name-pattern="discount" src/cart.test.ts
```

Add a script to `package.json` so you can type `npm test`:

```json
{
  "scripts": {
    "check": "tsc",
    "test": "node --test \"src/**/*.test.ts\""
  }
}
```

The quoted pattern `"src/**/*.test.ts"` means "every file ending in `.test.ts` anywhere under `src`". Quote it so that Node, rather than your shell, expands it. Passing just a folder name such as `node --test src/` does **not** work.

A good workflow runs the checker and the tests together. Types and tests catch different problems, so use both.

## Mocks and fakes

Real programs call things that you do not want to run during a test: the network, the clock, the disk. Node's test module can replace a function with a **mock** that records how it was called:

```ts
import { mock } from "node:test";
import assert from "node:assert/strict";

function notifyAll(names: string[], send: (name: string) => void): void {
  for (const name of names) {
    send(name);
  }
}

const fakeSend = mock.fn((_name: string) => {});

notifyAll(["Aroha", "Ben"], fakeSend);

assert.equal(fakeSend.mock.callCount(), 2);
assert.deepEqual(fakeSend.mock.calls[0]?.arguments, ["Aroha"]);

console.log("calls:", fakeSend.mock.callCount());
```

```output
calls: 2
```

The function `notifyAll` takes `send` as a **parameter**, so the test can hand it a fake, with no real messages sent. Designing code so that dependencies are passed in, instead of reached for from inside, is what makes it easy to test. It is the same "program to an interface" advice from module 7.

## Testing types

Types need testing too, especially complicated generic ones. The `@ts-expect-error` comment is a simple tool: it asserts that the next line **must** be a type error.

```ts
type Positive = number & { readonly brand: "positive" };

function asPositive(n: number): Positive {
  if (n <= 0) {
    throw new RangeError("must be positive");
  }
  return n as Positive;
}

function squareRoot(n: Positive): number {
  return Math.sqrt(n);
}

console.log(squareRoot(asPositive(16)));

// @ts-expect-error: a plain number is not a Positive
squareRoot(16);
```

```output
4
```

If someone later weakens `Positive` so that `squareRoot(16)` compiles, the `@ts-expect-error` line stops being an error, and the checker reports that the comment is unused. Your test of the type fails, exactly as it should. This "branded type" trick makes a normal `number` unusable where a checked one is needed.

## Exercises

1. Write a function `isPalindrome(text: string): boolean` in `src/text.ts`, ignoring case and spaces. Write at least four tests, including the empty string.
2. Write a test that checks `applyDiscount(100, -5)` throws a `RangeError`.
3. Use test-driven development: write a failing test for `clamp(value, min, max)` first, run it, then write the function.
4. Write a mock-based test for a function `logAll(messages: string[], log: (m: string) => void)` that checks `log` is called once per message.

## Solutions

1. In `src/text.ts`:

```ts
function isPalindrome(text: string): boolean {
  const cleaned = text.toLowerCase().replaceAll(" ", "");
  return cleaned === [...cleaned].toReversed().join("");
}

console.log(isPalindrome("Never odd or even"));
console.log(isPalindrome("hello"));
console.log(isPalindrome(""));
```

```output
true
false
true
```

Four tests could check: a palindrome, a non-palindrome, mixed case with spaces, and the empty string (which counts as a palindrome).

2. 

```ts
import assert from "node:assert/strict";

function applyDiscount(amount: number, percent: number): number {
  if (percent < 0 || percent > 100) {
    throw new RangeError("percent must be between 0 and 100");
  }
  return amount - (amount * percent) / 100;
}

assert.throws(() => applyDiscount(100, -5), RangeError);
console.log("threw as expected");
```

```output
threw as expected
```

3. Write the test first: `assert.equal(clamp(15, 0, 10), 10)`, run it and watch it fail with "clamp is not defined" (or a similar error). Then write `function clamp(value: number, min: number, max: number): number { return Math.min(Math.max(value, min), max); }` and run the test again.
4. 

```ts
import { mock } from "node:test";
import assert from "node:assert/strict";

function logAll(messages: string[], log: (m: string) => void): void {
  for (const message of messages) {
    log(message);
  }
}

const fake = mock.fn((_m: string) => {});

logAll(["a", "b", "c"], fake);

assert.equal(fake.mock.callCount(), 3);
console.log("logged", fake.mock.callCount(), "times");
```

```output
logged 3 times
```
