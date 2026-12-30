# Scope and Recursion

Two ideas finish the topic of functions: where a name can be seen (scope), and functions that call themselves (recursion).

## Scope: where a name is visible

**Scope** is the part of your program where a variable can be used. There are three levels you will meet:

- **Module scope**: names declared at the top of a file, outside any function or block.
- **Function scope**: names declared inside a function are visible only inside it.
- **Block scope**: names declared with `let` or `const` inside `{ }` are visible only inside that block.

```ts
const siteName = "Garden Notes";

function describe(): string {
  const greeting = "Welcome to";
  return `${greeting} ${siteName}`;
}

console.log(describe());
```

```output
Welcome to Garden Notes
```

`describe` can see `siteName`, because it is declared in an outer scope. The reverse does not work. Outside the function, `greeting` does not exist:

```ts error
function describe(): string {
  const greeting = "Welcome";
  return greeting;
}

console.log(greeting);
```

```text
Cannot find name 'greeting'.
```

## Shadowing

If an inner scope declares a name that already exists outside, the inner one **shadows** it, hiding the outer one while inside:

```ts
const level = "outer";

function show(): void {
  const level = "inner";
  console.log(level);
}

show();
console.log(level);
```

```output
inner
outer
```

Shadowing is legal, but it is a source of confusion. Prefer different names.

## Avoid changing variables from outside

A function that changes a variable outside itself is hard to reason about, because any other code might change it too:

```ts
let total = 0;

function addToTotal(n: number): void {
  total += n;
}

addToTotal(5);
addToTotal(7);
console.log(total);
```

```output
12
```

This works, but as a program grows, you can no longer tell who changed `total` and when. A function that takes inputs and returns the result is easier to follow and test. That is why the earlier lesson recommended pure functions.

## Recursion

A **recursive** function is one that calls itself. It is a natural fit for problems that contain smaller copies of themselves. Every recursive function needs two things:

1. A **base case**: a situation simple enough to answer directly, which stops the recursion.
2. A **recursive case**: a call to itself with a smaller or simpler input, which moves towards the base case.

The classic example is factorial. `5!` means `5 × 4 × 3 × 2 × 1`, and notice that `5! = 5 × 4!`:

```ts
function factorial(n: number): number {
  if (n <= 1) {
    return 1;
  }
  return n * factorial(n - 1);
}

console.log(factorial(5));
console.log(factorial(10));
```

```output
120
3628800
```

Trace `factorial(3)` by hand:

1. `factorial(3)` is `3 * factorial(2)`
2. `factorial(2)` is `2 * factorial(1)`
3. `factorial(1)` reaches the base case and returns `1`
4. Working back up: `2 * 1 = 2`, then `3 * 2 = 6`

Each call waits for the one below it to finish. That waiting is stored on the **call stack**.

## What goes wrong: no base case

Without a base case (or if the input never gets closer to it), the function calls itself forever until the call stack runs out of space:

```ts
function countDown(n: number): number {
  if (n === 0) {
    return 0;
  }
  return countDown(n - 1);
}

try {
  countDown(-1);
} catch (error) {
  console.log(error instanceof RangeError);
}
```

```output
true
```

Starting from `-1`, the counter moves away from `0`, so the base case is never reached. Node stops with a `RangeError` ("Maximum call stack size exceeded"). When you see that error, check the base case first.

## A practical recursion: walking nested data

Recursion shines on data that nests. Here a folder can contain files and other folders:

```ts
interface Folder {
  name: string;
  files: number;
  children: Folder[];
}

function totalFiles(folder: Folder): number {
  let total = folder.files;
  for (const child of folder.children) {
    total += totalFiles(child);
  }
  return total;
}

const root: Folder = {
  name: "photos",
  files: 2,
  children: [
    { name: "holiday", files: 10, children: [] },
    { name: "family", files: 5, children: [{ name: "2025", files: 7, children: [] }] },
  ],
};

console.log(totalFiles(root));
```

```output
24
```

The base case is a folder with no children, and the loop simply does nothing. You could not easily write this with a plain `for` loop, because you do not know in advance how deeply folders nest.

## Recursion or a loop?

Anything recursive can be written with a loop, and loops are usually faster and cannot overflow the call stack. Prefer a loop when it is just as clear. Use recursion when the data is nested or the problem naturally splits into smaller copies of itself.

## Exercises

1. Write a recursive function `sumTo(n: number): number` that returns `1 + 2 + ... + n`. What is the base case?
2. Write a recursive `power(base: number, exponent: number): number` for whole-number exponents of 0 or more, using `base * power(base, exponent - 1)`.
3. Write a recursive `fibonacci(n: number): number`, where `fibonacci(0)` is 0, `fibonacci(1)` is 1, and every other value is the sum of the previous two. Print the first ten values.
4. Write a function `countdown` that prints `3`, `2`, `1`, `Liftoff!` using recursion rather than a loop.

## Solutions

1. The base case is `n <= 0` (or `n === 0`), which returns `0`.

```ts
function sumTo(n: number): number {
  if (n <= 0) {
    return 0;
  }
  return n + sumTo(n - 1);
}

console.log(sumTo(10));
```

```output
55
```

2. 

```ts
function power(base: number, exponent: number): number {
  if (exponent === 0) {
    return 1;
  }
  return base * power(base, exponent - 1);
}

console.log(power(2, 10));
```

```output
1024
```

3. 

```ts
function fibonacci(n: number): number {
  if (n < 2) {
    return n;
  }
  return fibonacci(n - 1) + fibonacci(n - 2);
}

const first: number[] = [];
for (let i = 0; i < 10; i++) {
  first.push(fibonacci(i));
}

console.log(first.join(", "));
```

```output
0, 1, 1, 2, 3, 5, 8, 13, 21, 34
```

This version recalculates the same values many times and becomes very slow for large `n`. It is fine for learning.

4. 

```ts
function countdown(n: number): void {
  if (n === 0) {
    console.log("Liftoff!");
    return;
  }
  console.log(n);
  countdown(n - 1);
}

countdown(3);
```

```output
3
2
1
Liftoff!
```
