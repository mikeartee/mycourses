# Union and Literal Types

So far each variable has had exactly one type. Real data is messier. An id might be a number or a string. A form field might hold text or nothing at all. A traffic light is exactly one of three colours. TypeScript expresses all of this with **union types** and **literal types**.

## Union types

A **union** says "this value is one of these types". You write it with a vertical bar `|`, which you can read as "or":

```ts
let id: string | number;

id = 101;
console.log(id);

id = "A-101";
console.log(id);
```

```output
101
A-101
```

Assigning something outside the union is an error:

```ts error
let id: string | number;
id = true;
```

```text
Type 'boolean' is not assignable to type 'string | number'.
```

## What you can do with a union

Here is the rule that makes unions safe: **you may only do things that are valid for every member of the union.**

```ts error
function describe(id: string | number): string {
  return id.toUpperCase();
}
```

```text
Property 'toUpperCase' does not exist on type 'string | number'.
```

`toUpperCase` exists on strings, but not on numbers. Since `id` could be either, the checker refuses. To use a string-only feature, first prove it is a string. That is **narrowing**, covered in the next lesson. Here is a taste:

```ts
function describe(id: string | number): string {
  if (typeof id === "string") {
    return id.toUpperCase();
  }
  return id.toFixed(0);
}

console.log(describe("ab-7"));
console.log(describe(42));
```

```output
AB-7
42
```

Inside the `if`, TypeScript knows `id` is a `string`. After it, `id` must be a `number`.

Some operations work on every member, so they are always allowed. Both strings and numbers have `toString()`:

```ts
function show(id: string | number): string {
  return "id=" + id.toString();
}

console.log(show(5), show("x"));
```

```output
id=5 id=x
```

## Optional values are unions with `undefined` or `null`

You have already used this idea. A value that may be missing is a union:

```ts
function findUser(id: number): string | undefined {
  const users: Record<number, string> = { 1: "Aroha", 2: "Ben" };
  return users[id];
}

const found = findUser(1);
const missing = findUser(9);

console.log(found?.toUpperCase());
console.log(missing?.toUpperCase());
```

```output
AROHA
undefined
```

`T | undefined` and `T | null` are the most common unions in real code. The checker will not let you forget the missing case, which is exactly the point.

## Literal types

A **literal type** is a type that allows exactly one value. The type `"red"` allows only the string `"red"`. The type `42` allows only the number `42`:

```ts
let answer: 42 = 42;
let colour: "red" = "red";

console.log(answer, colour);
```

```output
42 red
```

```ts error
let colour: "red" = "blue";
```

```text
Type '"blue"' is not assignable to type '"red"'.
```

Alone, a literal type is not very useful. **Combined in a union, it is one of the most useful tools in TypeScript.**

## Unions of literals: a fixed set of choices

```ts
type TrafficLight = "red" | "amber" | "green";

function nextLight(current: TrafficLight): TrafficLight {
  if (current === "red") return "green";
  if (current === "green") return "amber";
  return "red";
}

console.log(nextLight("red"));
console.log(nextLight("green"));
console.log(nextLight("amber"));
```

```output
green
amber
red
```

The type `TrafficLight` allows only those three exact strings. Anything else is rejected, and your editor will offer the three choices as autocomplete:

```ts error
type TrafficLight = "red" | "amber" | "green";

function describe(light: TrafficLight): string {
  return `The light is ${light}`;
}

describe("purple");
```

```text
Argument of type '"purple"' is not assignable to parameter of type 'TrafficLight'.
```

This replaces whole categories of bugs that come from misspelling a string: `"gren"` becomes a compile-time error rather than a puzzling failure at runtime.

You can do the same with numbers and with booleans:

```ts
type DiceRoll = 1 | 2 | 3 | 4 | 5 | 6;
type HttpOk = 200 | 201 | 204;

const roll: DiceRoll = 4;
const status: HttpOk = 200;

console.log(roll, status);
```

```output
4 200
```

## Type aliases for unions

Use `type` to name a union so you can reuse it:

```ts
type Id = string | number;
type Status = "pending" | "active" | "closed";

interface Ticket {
  id: Id;
  status: Status;
}

const t: Ticket = { id: "T-9", status: "pending" };
console.log(t);
```

```output
{ id: 'T-9', status: 'pending' }
```

## Literal widening: why `const` and `let` differ

You met this in module 1. A `const` keeps the exact literal type, while a `let` widens it to the general type:

```ts
const direction = "north";
let heading = "north";

console.log(typeof direction, typeof heading);
```

```output
string string
```

At runtime they are both strings. But in the type system, `direction` is `"north"` and `heading` is `string`. This matters when you pass a variable to a function that expects a literal union:

```ts error
type Direction = "north" | "south";

function go(d: Direction): void {
  console.log("going", d);
}

let heading = "north";
go(heading);
```

```text
Argument of type 'string' is not assignable to parameter of type 'Direction'.
```

Fix it by annotating the variable, or by using `const`:

```ts
type Direction = "north" | "south";

function go(d: Direction): void {
  console.log("going", d);
}

let heading: Direction = "north";
go(heading);

const fixed = "south";
go(fixed);
```

```output
going north
going south
```

## Building the type from a list of values

Writing the same values twice, once as a list and once as a union, is a chance for the two to drift apart. Use `as const` to define the values once and derive the type from them:

```ts
const sizes = ["small", "medium", "large"] as const;

type Size = (typeof sizes)[number];

function isSize(value: string): value is Size {
  return (sizes as readonly string[]).includes(value);
}

console.log(sizes);
console.log(isSize("medium"));
console.log(isSize("huge"));
```

```output
[ 'small', 'medium', 'large' ]
true
false
```

`typeof sizes` is the type of the variable, a read-only tuple of three exact strings. Indexing it with `[number]` means "the type of any item", which is the union `"small" | "medium" | "large"`. Add a size to the array and the type updates automatically. The function `isSize` is a **type guard**. The next lesson explains that `value is Size` syntax.

## Intersection types

A union means "one of". An **intersection**, written with `&`, means "all of these at once". Intersections combine object shapes:

```ts
interface HasName {
  name: string;
}

interface HasEmail {
  email: string;
}

type Contact = HasName & HasEmail;

const c: Contact = { name: "Wiremu", email: "wiremu@example.com" };
console.log(c);
```

```output
{ name: 'Wiremu', email: 'wiremu@example.com' }
```

A `Contact` must have **both** a `name` and an `email`. Do not confuse the two: a union of objects accepts either shape, while an intersection of objects demands every property of each.

## Exercises

1. Declare `type Weekday = "mon" | "tue" | "wed" | "thu" | "fri";` and write `function isMonday(day: Weekday): boolean`. Try calling it with `"sat"` and read the error.
2. Write `function formatId(id: string | number): string` that returns the id padded with zeros to length 5 if it is a number (`7` becomes `"00007"`), and unchanged if it is a string.
3. Define `type Shape = "circle" | "square"` and `function sides(shape: Shape): number` that returns `0` for a circle and `4` for a square.
4. What is the difference between `A | B` and `A & B` when both are object types?

## Solutions

1. 

```ts
type Weekday = "mon" | "tue" | "wed" | "thu" | "fri";

function isMonday(day: Weekday): boolean {
  return day === "mon";
}

console.log(isMonday("mon"), isMonday("fri"));
```

```output
true false
```

Calling `isMonday("sat")` is rejected: `Argument of type '"sat"' is not assignable to parameter of type 'Weekday'.`

2. 

```ts
function formatId(id: string | number): string {
  if (typeof id === "number") {
    return String(id).padStart(5, "0");
  }
  return id;
}

console.log(formatId(7), formatId("X-1"));
```

```output
00007 X-1
```

3. 

```ts
type Shape = "circle" | "square";

function sides(shape: Shape): number {
  return shape === "circle" ? 0 : 4;
}

console.log(sides("circle"), sides("square"));
```

```output
0 4
```

4. `A | B` accepts a value that matches **either** shape. `A & B` requires a value that has **every** property of both shapes.
