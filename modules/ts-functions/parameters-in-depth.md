# Optional, Default and Rest Parameters

Real functions often need flexibility: a value that may be left out, a sensible default, or any number of arguments. TypeScript has a precise way to express each.

## Optional parameters

Add `?` after a parameter name to make it optional. An omitted optional parameter is `undefined` inside the function, so its type becomes `T | undefined`, and the checker makes you handle that:

```ts
function greet(name: string, title?: string): string {
  if (title === undefined) {
    return `Hello, ${name}`;
  }
  return `Hello, ${title} ${name}`;
}

console.log(greet("Rivera"));
console.log(greet("Rivera", "Dr"));
```

```output
Hello, Rivera
Hello, Dr Rivera
```

If you forget to handle the missing case, the checker stops you:

```ts error
function shout(text?: string): string {
  return text.toUpperCase();
}
```

```text
'text' is possibly 'undefined'.
```

Optional parameters must come **after** all required ones.

## Default parameters

A default value is used when the argument is left out. A parameter with a default is automatically optional, and its type is inferred from the default:

```ts
function totalPrice(price: number, taxRate = 0.25): number {
  return price * (1 + taxRate);
}

console.log(totalPrice(100));
console.log(totalPrice(100, 0.5));
```

```output
125
150
```

Inside the function, `taxRate` is a plain `number`, never `undefined`. That makes defaults nicer than optional parameters when a sensible default exists.

A default can also be an expression:

```ts
function logMessage(message: string, time = new Date().getFullYear()): void {
  console.log(`[${time}] ${message}`);
}

logMessage("Started", 2026);
```

```output
[2026] Started
```

## Rest parameters

A **rest parameter** gathers any number of extra arguments into an array. Write it with three dots, and give it an array type:

```ts
function sum(...numbers: number[]): number {
  let total = 0;
  for (const n of numbers) {
    total += n;
  }
  return total;
}

console.log(sum());
console.log(sum(5));
console.log(sum(1, 2, 3, 4));
```

```output
0
5
10
```

A function can have only one rest parameter, and it must be last:

```ts
function labelAll(prefix: string, ...items: string[]): string[] {
  const labelled: string[] = [];
  for (const item of items) {
    labelled.push(`${prefix}-${item}`);
  }
  return labelled;
}

console.log(labelAll("box", "a", "b", "c"));
```

```output
[ 'box-a', 'box-b', 'box-c' ]
```

## The spread operator: the opposite of rest

When **calling** a function, `...` spreads an array out into separate arguments:

```ts
function add3(a: number, b: number, c: number): number {
  return a + b + c;
}

const values: [number, number, number] = [10, 20, 30];
console.log(add3(...values));
```

```output
60
```

The type `[number, number, number]` is a **tuple**, an array with a fixed length. TypeScript needs to know there are exactly three, so it can match them to three parameters. Module 4 covers tuples.

## Passing an object instead of many parameters

Once a function has more than about three parameters, calls become hard to read. What does `createUser("Mia", 29, true, false)` mean? Take one object instead, and call sites explain themselves:

```ts
interface UserOptions {
  name: string;
  age: number;
  isAdmin?: boolean;
  newsletter?: boolean;
}

function createUser(options: UserOptions): string {
  const admin = options.isAdmin ?? false;
  const news = options.newsletter ?? true;
  return `${options.name} (${options.age}) admin=${admin} newsletter=${news}`;
}

console.log(createUser({ name: "Mia", age: 29, isAdmin: true }));
```

```output
Mia (29) admin=true newsletter=true
```

`interface` describes the shape of an object. Fields marked `?` are optional. Argument order no longer matters, and every value is labelled. This is one of the most useful patterns in TypeScript. Module 4 covers `interface` properly.

You can also **destructure** the object right in the parameter list and give defaults at the same time:

```ts
function createBadge({ name, colour = "blue" }: { name: string; colour?: string }): string {
  return `${name} wears a ${colour} badge`;
}

console.log(createBadge({ name: "Ira" }));
console.log(createBadge({ name: "Ira", colour: "red" }));
```

```output
Ira wears a blue badge
Ira wears a red badge
```

## Returning more than one value

A function returns one value. To return several, return an object, or a tuple:

```ts
function minMax(numbers: number[]): { min: number; max: number } {
  return { min: Math.min(...numbers), max: Math.max(...numbers) };
}

const result = minMax([4, 9, 2, 7]);
console.log(result.min, result.max);
```

```output
2 9
```

An object with named fields is usually clearer than a tuple, because you read `result.min` rather than `result[0]`.

## Functions that never return: `never`

A function that always throws an error, or never finishes, has the return type `never`:

```ts
function fail(message: string): never {
  throw new Error(message);
}

function divide(a: number, b: number): number {
  if (b === 0) {
    fail("Cannot divide by zero");
  }
  return a / b;
}

console.log(divide(10, 4));
```

```output
2.5
```

`never` means "this point is unreachable". It appears again in module 5, where it helps you prove that you have handled every case.

## Overloads in one sentence

Some libraries describe functions that accept very different argument shapes using **overloads**, several signatures for one function. You will meet them when reading library types. For your own code, a union type (module 5) or separate, well-named functions are usually simpler.

## Exercises

1. Write `function repeat(text: string, times = 2): string` that returns the text repeated, for example `repeat("ha")` gives `"haha"`.
2. Write `function average(...numbers: number[]): number | undefined` that returns `undefined` when called with no arguments.
3. Write `function describeBook(options: { title: string; author: string; year?: number }): string` that includes the year in brackets only when it is given.
4. Why is this a mistake?

```ts error
function connect(host?: string, port: number): void {
  console.log(host, port);
}
```

## Solutions

1. 

```ts
function repeat(text: string, times = 2): string {
  return text.repeat(times);
}

console.log(repeat("ha"));
console.log(repeat("ha", 3));
```

```output
haha
hahaha
```

2. 

```ts
function average(...numbers: number[]): number | undefined {
  if (numbers.length === 0) {
    return undefined;
  }
  let total = 0;
  for (const n of numbers) {
    total += n;
  }
  return total / numbers.length;
}

console.log(average(2, 4, 6));
console.log(average());
```

```output
4
undefined
```

3. 

```ts
function describeBook(options: { title: string; author: string; year?: number }): string {
  const base = `${options.title} by ${options.author}`;
  return options.year === undefined ? base : `${base} (${options.year})`;
}

console.log(describeBook({ title: "Emma", author: "Jane Austen", year: 1815 }));
console.log(describeBook({ title: "Emma", author: "Jane Austen" }));
```

```output
Emma by Jane Austen (1815)
Emma by Jane Austen
```

4. A required parameter (`port`) cannot follow an optional one (`host?`). Put required parameters first, or give `host` a default value and move it last.
