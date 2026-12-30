# Narrowing: Proving What a Value Is

A union such as `string | number` is useful, but you cannot do much with a value until you know which one it is. **Narrowing** is how you convince the checker. You write an ordinary check, and inside the branch that passed it, TypeScript treats the value as the narrower type.

Narrowing is the single most important idea in everyday TypeScript, so this lesson goes through every technique with care.

## `typeof` checks

The `typeof` operator is the simplest way to narrow primitives:

```ts
function double(value: string | number): string | number {
  if (typeof value === "string") {
    return value.repeat(2);
  }
  return value * 2;
}

console.log(double("ha"));
console.log(double(21));
```

```output
haha
42
```

The possible results of `typeof` are `"string"`, `"number"`, `"bigint"`, `"boolean"`, `"symbol"`, `"undefined"`, `"object"` and `"function"`. TypeScript understands each of them.

Narrowing also flows past the `if`. Once the string case has returned, TypeScript knows the rest of the function only sees numbers. Hover over `value` in your editor at different places to watch the type change.

## Truthiness narrowing

Checking a value as a condition removes `null`, `undefined` and other falsy values from its type:

```ts
function shout(text: string | undefined | null): string {
  if (text) {
    return text.toUpperCase() + "!";
  }
  return "(nothing)";
}

console.log(shout("hello"));
console.log(shout(undefined));
console.log(shout(null));
```

```output
HELLO!
(nothing)
(nothing)
```

Remember the catch from module 2: the empty string `""` and `0` are also falsy. If those are valid values, check explicitly with `=== undefined` or `=== null` rather than relying on truthiness.

## Equality narrowing

Comparing with `===` narrows both sides:

```ts
function same(a: string | number, b: string | boolean): string {
  if (a === b) {
    return `both are the string ${a.toUpperCase()}`;
  }
  return "different";
}

console.log(same("x", "x"));
console.log(same("x", true));
```

```output
both are the string X
different
```

The only type that `string | number` and `string | boolean` share is `string`, so if the values are equal, both must be strings.

## The `in` operator

For unions of object types, the `in` operator checks whether a property exists:

```ts
interface Cat {
  meow(): string;
}

interface Dog {
  bark(): string;
}

function speak(pet: Cat | Dog): string {
  if ("meow" in pet) {
    return pet.meow();
  }
  return pet.bark();
}

console.log(speak({ meow: () => "mew" }));
console.log(speak({ bark: () => "woof" }));
```

```output
mew
woof
```

## `instanceof` checks

For values created from classes, `instanceof` checks which class made the value. Errors are the most common example:

```ts
function describeError(error: Error | string): string {
  if (error instanceof Error) {
    return `Error: ${error.message}`;
  }
  return `Text: ${error}`;
}

console.log(describeError(new Error("disk full")));
console.log(describeError("just text"));
```

```output
Error: disk full
Text: just text
```

## Array checks

`Array.isArray` narrows to an array:

```ts
function toList(input: string | string[]): string[] {
  if (Array.isArray(input)) {
    return input;
  }
  return [input];
}

console.log(toList("solo"));
console.log(toList(["a", "b"]));
```

```output
[ 'solo' ]
[ 'a', 'b' ]
```

## Discriminated unions: the most useful pattern

The techniques above work, but the most powerful design pattern in TypeScript is the **discriminated union**. Give every member of the union a common property, called the **discriminant**, holding a different literal value. Checking that property then narrows the whole object:

```ts
interface Circle {
  kind: "circle";
  radius: number;
}

interface Square {
  kind: "square";
  side: number;
}

interface Rectangle {
  kind: "rectangle";
  width: number;
  height: number;
}

type Shape = Circle | Square | Rectangle;

function area(shape: Shape): number {
  if (shape.kind === "circle") {
    return Math.PI * shape.radius ** 2;
  }
  if (shape.kind === "square") {
    return shape.side ** 2;
  }
  return shape.width * shape.height;
}

console.log(area({ kind: "circle", radius: 2 }).toFixed(2));
console.log(area({ kind: "square", side: 3 }));
console.log(area({ kind: "rectangle", width: 4, height: 5 }));
```

```output
12.57
9
20
```

Within each branch, TypeScript knows exactly which shape it has, so `shape.radius` is allowed only where `kind` is `"circle"`. Without the narrowing, `shape.radius` would be an error, since a square has no radius.

`switch` reads especially well for discriminated unions:

```ts
type Result =
  | { status: "ok"; value: number }
  | { status: "error"; message: string };

function show(result: Result): string {
  switch (result.status) {
    case "ok":
      return `Success: ${result.value}`;
    case "error":
      return `Failed: ${result.message}`;
  }
}

console.log(show({ status: "ok", value: 7 }));
console.log(show({ status: "error", message: "no connection" }));
```

```output
Success: 7
Failed: no connection
```

This `{ status: "ok" } | { status: "error" }` shape is a common way to return either a result or a failure without throwing an error. Module 8 returns to it.

## Exhaustiveness checking with `never`

What if you add a new shape and forget to handle it? You can make the checker find every place that needs updating. In the final branch, assign the value to a variable of type `never`. Since `never` means "no value can be here", this only compiles if every case has already been handled:

```ts
type Shape =
  | { kind: "circle"; radius: number }
  | { kind: "square"; side: number };

function area(shape: Shape): number {
  switch (shape.kind) {
    case "circle":
      return Math.PI * shape.radius ** 2;
    case "square":
      return shape.side ** 2;
    default: {
      const unreachable: never = shape;
      return unreachable;
    }
  }
}

console.log(area({ kind: "square", side: 5 }));
```

```output
25
```

Now add `| { kind: "triangle"; base: number; height: number }` to the union and run the checker. It will report the following error on the `unreachable` line, and the error is your reminder to add a `case` for the new shape:

```ts error
type Shape =
  | { kind: "circle"; radius: number }
  | { kind: "square"; side: number }
  | { kind: "triangle"; base: number; height: number };

function area(shape: Shape): number {
  switch (shape.kind) {
    case "circle":
      return Math.PI * shape.radius ** 2;
    case "square":
      return shape.side ** 2;
    default: {
      const unreachable: never = shape;
      return unreachable;
    }
  }
}
```

```text
Type '{ kind: "triangle"; base: number; height: number; }' is not assignable to type 'never'.
```

This technique is one of the best reasons to use TypeScript. The compiler tells you about every `switch` in the program that needs a new case.

## User-defined type guards

Sometimes the check is too complicated for TypeScript to recognise on its own. You can wrap it in a function and tell TypeScript what a `true` result means, using a **type predicate** in the return type:

```ts
interface Fish {
  swim(): string;
}

interface Bird {
  fly(): string;
}

function isFish(animal: Fish | Bird): animal is Fish {
  return "swim" in animal;
}

function move(animal: Fish | Bird): string {
  if (isFish(animal)) {
    return animal.swim();
  }
  return animal.fly();
}

console.log(move({ swim: () => "splash" }));
console.log(move({ fly: () => "flap" }));
```

```output
splash
flap
```

The return type `animal is Fish` means: "if this function returns `true`, then `animal` is a `Fish`". Be honest when you write one. TypeScript trusts your predicate completely, so a wrong guard creates bugs that the checker cannot catch.

Type guards are especially useful for filtering out `undefined` from an array:

```ts
const maybe: (number | undefined)[] = [1, undefined, 3, undefined, 5];

const present = maybe.filter((n): n is number => n !== undefined);

console.log(present);
```

```output
[ 1, 3, 5 ]
```

Without the `n is number` predicate, the result would still be typed `(number | undefined)[]`.

## Narrowing on assignment

Assigning a value narrows a variable too, as far as the declared union allows:

```ts
let value: string | number;

value = "text";
console.log(value.toUpperCase());

value = 10;
console.log(value.toFixed(1));
```

```output
TEXT
10.0
```

## Narrowing inside callbacks

Narrowing follows the flow of your code. A function passed as a callback runs later, so TypeScript is careful about whether the variable could have changed before then. If the variable is reassigned after the callback is created, the narrowing does not carry into it:

```ts error
function process(input: string | undefined): void {
  let current = input;
  if (current === undefined) {
    return;
  }
  setTimeout(() => {
    console.log(current.toUpperCase());
  }, 0);
  current = undefined;
}
```

```text
'current' is possibly 'undefined'.
```

The callback might run after `current = undefined`, so the checker cannot trust the earlier check. The simple remedy is to copy the narrowed value into a `const`. A `const` can never be reassigned, so its narrowed type holds everywhere, including inside callbacks:

```ts
function process(input: string | undefined): void {
  if (input === undefined) {
    return;
  }
  const upper = input.toUpperCase();
  [1, 2].forEach(() => {
    console.log(upper);
  });
}

process("ok");
```

```output
OK
OK
```

## Exercises

1. Write `function lengthOf(value: string | string[]): number` that returns the length of the string, or the number of items in the array.
2. Write `function parseId(id: string | number): number` that returns the number unchanged, or converts the string with `Number(...)`.
3. Define a discriminated union `Payment` with `{ method: "cash"; amount: number }` and `{ method: "card"; amount: number; last4: string }`. Write `describePayment(p: Payment): string`.
4. Add the `never` exhaustiveness check to your `describePayment`. Then add a third payment method to the union and read the error.

## Solutions

1. 

```ts
function lengthOf(value: string | string[]): number {
  return value.length;
}

console.log(lengthOf("hello"), lengthOf(["a", "b"]));
```

```output
5 2
```

Both `string` and `string[]` have a `length` property, so no narrowing is even needed.

2. 

```ts
function parseId(id: string | number): number {
  return typeof id === "number" ? id : Number(id);
}

console.log(parseId(5), parseId("12"));
```

```output
5 12
```

3. and 4. 

```ts
type Payment =
  | { method: "cash"; amount: number }
  | { method: "card"; amount: number; last4: string };

function describePayment(p: Payment): string {
  switch (p.method) {
    case "cash":
      return `$${p.amount} in cash`;
    case "card":
      return `$${p.amount} on card ending ${p.last4}`;
    default: {
      const unreachable: never = p;
      return unreachable;
    }
  }
}

console.log(describePayment({ method: "cash", amount: 20 }));
console.log(describePayment({ method: "card", amount: 55, last4: "4242" }));
```

```output
$20 in cash
$55 on card ending 4242
```

If you add `| { method: "voucher"; amount: number; code: string }` without a matching `case`, the line `const unreachable: never = p;` reports a type error. That error tells you which function to update.
