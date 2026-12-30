# Reading Compiler Errors and Debugging

Learning to read error messages is the quickest way to become productive in TypeScript. An error is the compiler explaining, in a precise way, what it found wrong. This lesson is a field guide: a method for reading any error, then the errors you will meet most often, with what each one means and how to fix it.

## How to read an error

Every error has the same parts:

```text
src/app.ts:12:7 - error TS2322: Type 'string' is not assignable to type 'number'.
```

- **`src/app.ts:12:7`**: the file, line and column. Go there first.
- **`TS2322`**: a number that identifies this kind of error. Searching for it finds explanations.
- **The message**: the human-readable description.

Some errors have **several lines**, indented further and further. They explain the problem step by step, from the general to the specific. **Read the last line first.** It usually states the real cause:

```ts error
interface Order {
  id: number;
  customer: { name: string; address: { city: string } };
}

const order: Order = {
  id: 1,
  customer: { name: "Ruth", address: { city: 42 } },
};
```

```text
Type 'number' is not assignable to type 'string'.
```

The full message begins by saying the whole object is not assignable, then narrows the problem down through `customer` and `address`, to the last line: `city` should be a string. The top lines tell you where, and the bottom line tells you what.

## A method for any error

1. **Go to the line and column.** Read the highlighted code, not the whole function.
2. **Read the message slowly.** Say it out loud in your own words.
3. **Hover over the names** in your editor to see their types. Most errors come from a type that is not what you assumed.
4. **Read the last line** of a long message.
5. **Fix the first error first.** Later errors are often a knock-on effect. Fix one, re-run, and the list usually shrinks.
6. If you are stuck, **shrink the problem**. Copy the failing code into a new file and delete everything that is not needed until the error is as small as possible. Often the cause becomes obvious, and if not, you now have a small example to search for.

## The errors you will meet most

### `TS2322`: type is not assignable

```ts error
let count: number = "five";
```

```text
Type 'string' is not assignable to type 'number'.
```

You put the wrong kind of value somewhere. Check the value's type against the target's type. Hover over both. Either convert the value (`Number(...)`), or correct the declared type if it was wrong.

### `TS2339`: property does not exist

```ts error
const user = { name: "Aroha", age: 30 };
console.log(user.email);
```

```text
Property 'email' does not exist on type '{ name: string; age: number; }'.
```

Usually a misspelling, a forgotten field, or a value that is a union and you need to narrow it first. The message often adds `Did you mean ...?`.

### `TS2345`: argument is not assignable to parameter

```ts error
function greet(name: string): string {
  return `Hello, ${name}`;
}

greet(42);
```

```text
Argument of type 'number' is not assignable to parameter of type 'string'.
```

You called a function with the wrong kind of value. Look at the function's signature and the value you passed.

### `TS2554`: wrong number of arguments

```ts error
function add(a: number, b: number): number {
  return a + b;
}

add(1);
```

```text
Expected 2 arguments, but got 1.
```

### `TS18048` / `TS2532`: value is possibly undefined

```ts error
function firstLetter(text: string | undefined): string {
  return text.charAt(0);
}
```

```text
'text' is possibly 'undefined'.
```

The most common error in strict TypeScript. The value might be missing, so check first. Use an `if`, `?.`, `??`, or fix the type so it cannot be undefined. Reaching for `!` to silence it hides the risk instead of removing it.

### `TS2304`: cannot find name

```ts error
console.log(totl);
```

```text
Cannot find name 'totl'.
```

A misspelling, a missing `import`, or a variable used outside its scope. If it is a Node feature, check that `@types/node` is installed and `"types": ["node"]` is set.

### `TS2307`: cannot find module

```text
Cannot find module './helpers.ts' or its corresponding type declarations.
```

The import path is wrong. Check the folder, the spelling, and that the file extension is included. For a package, check that it is installed (`npm install`). This error cannot be shown as a one-file example, so run `ls` in the folder to confirm the file really is where the path says.

### `TS2741`: property is missing

```ts error
interface Point {
  x: number;
  y: number;
}

const p: Point = { x: 1 };
```

```text
Property 'y' is missing in type '{ x: number; }' but required in type 'Point'.
```

### `TS7006`: parameter implicitly has an `any` type

```ts error
const double = (n) => n * 2;
```

```text
Parameter 'n' implicitly has an 'any' type.
```

Add a type to the parameter.

### `TS2367`: comparison appears unintentional

```ts error
function check(value: number): boolean {
  return value === "5";
}
```

```text
This comparison appears to be unintentional because the types 'number' and 'string' have no overlap.
```

You are comparing two things that can never be equal. Convert one side, or fix the type of the other.

### `TS2349`: this expression is not callable

```ts error
const total = 5;
total();
```

```text
This expression is not callable.
```

You called something that is not a function. Check for a name that shadows a function, or a missing property access, such as `list.length()` instead of `list.length`.

### `TS2531`/`TS18047`: value is possibly null

```ts error
function width(box: { size: number } | null): number {
  return box.size;
}
```

```text
'box' is possibly 'null'.
```

### `TS1484`: needs `import type`

```text
'User' is a type and must be imported using a type-only import when 'verbatimModuleSyntax' is enabled.
```

Change `import { User }` to `import type { User }`.

### `TS2393`/`TS2451`: duplicate or redeclared names

```ts error
const total = 1;
const total = 2;
```

```text
Cannot redeclare block-scoped variable 'total'.
```

## Errors at runtime are different

TypeScript errors happen **before** the program runs. When you run the program and it crashes, you see a JavaScript error with a stack trace. Common ones:

| Runtime message | Likely cause |
| --- | --- |
| `TypeError: Cannot read properties of undefined (reading 'x')` | A value was `undefined`. Data from outside the program was not what the types claimed, or an assertion lied |
| `TypeError: x is not a function` | Called something that is not a function |
| `ReferenceError: x is not defined` | A name does not exist at runtime |
| `RangeError: Maximum call stack size exceeded` | Recursion with no base case |
| `SyntaxError: Unexpected token ... in JSON` | `JSON.parse` was given invalid text |
| `ERR_UNKNOWN_FILE_EXTENSION` | An old Node version could not run `.ts` files |

A **stack trace** lists the chain of function calls that led to the error, most recent first. Read the first few lines that mention **your** files, and ignore the lines inside Node's own internals.

## Debugging techniques

**Print what you have.** The simplest tool is the best. `console.log` the value just before the line that fails, and look at what is really there. Print with a label, so the output is easy to find:

```ts
const order = { id: 7, items: ["tea", "cake"] };

console.log("order:", order);
console.log("item count:", order.items.length);
console.log(JSON.stringify(order, null, 2));
```

```output
order: { id: 7, items: [ 'tea', 'cake' ] }
item count: 2
{
  "id": 7,
  "items": [
    "tea",
    "cake"
  ]
}
```

`console.table` is handy for arrays of objects, and `console.error` writes to the error stream, so it can be separated from normal output.

**Check your assumptions at the boundary.** If a value is wrong deep in the program, work backwards to where it came in. The bug is usually at the edge, where outside data was trusted, not where it crashed.

**Use the debugger.** Node has one built in. Run `node --inspect-brk src/main.ts`, then open `chrome://inspect` in a Chromium-based browser, or use the debugger in Visual Studio Code. A debugger lets you pause the program, step through line by line, and look at every variable.

**Bisect.** If something used to work, find the change that broke it. Comment out half the code and see whether the problem remains, then repeat on the half that matters.

## Silencing an error: the escape hatches

Sometimes you must tell the checker to stand down. There are two comments for it. Use them rarely, and always with a reason.

**`// @ts-expect-error`** says "the next line has an error, and I know". It is the better choice, because if the error ever **goes away**, the checker complains that the comment is now unnecessary, so it cannot linger and hide future mistakes:

```ts
function double(n: number): number {
  return n * 2;
}

// @ts-expect-error: deliberately passing the wrong type to test the failure
const result = double("5");

console.log(result);
```

```output
10
```

**`// @ts-ignore`** silences the next line unconditionally, with no warning if it becomes unnecessary. Avoid it.

`@ts-expect-error` is also a handy way to **test your types**: write a line that must be rejected, and the compiler tells you if it is ever accepted.

## Exercises

1. For each message, say what is probably wrong: (a) `Property 'lenght' does not exist on type 'string'. Did you mean 'length'?` (b) `Argument of type 'string | undefined' is not assignable to parameter of type 'string'.` (c) `Expected 3 arguments, but got 2.`
2. The compiler reports five errors in one file. Which should you fix first, and why?
3. You see `TypeError: Cannot read properties of undefined (reading 'name')` at runtime, in a program that compiles cleanly. Give two reasons this can happen.
4. Why is `@ts-expect-error` safer than `@ts-ignore`?

## Solutions

1. (a) A misspelling of `length`. (b) A value that may be `undefined` was passed to a function that needs a string, so check or default it first. (c) A function was called with a missing argument.
2. The first one. Later errors are often caused by it, such as a wrong type that then spoils every use of it. Fix it, re-run, and see what is left.
3. (a) Data from outside the program (JSON, a request, a file) did not match the type it was declared to have, because it was never validated. (b) A type assertion (`as`) or a non-null assertion (`!`) claimed something untrue. (Also, with `noUncheckedIndexedAccess` off, an array index can return `undefined` without the type saying so.)
4. It warns you when the error it was suppressing disappears, so you cannot leave a stale comment that would mask a future problem. `@ts-ignore` stays silent forever.
