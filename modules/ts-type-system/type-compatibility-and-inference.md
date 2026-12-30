# How Types Relate: Assignability and Inference

Almost every error message you will ever read says some form of "X is not assignable to Y". This lesson explains what that means, how TypeScript decides, and how inference fills in types so you do not have to write them all.

## Assignability: "can this value go there?"

When you write `const y: Y = x`, or pass `x` to a function expecting `Y`, TypeScript asks one question: **is the type of `x` assignable to `Y`?** Informally, it asks whether `x` can safely be used anywhere a `Y` is expected.

```ts
const exact: 5 = 5;
const wide: number = exact;

console.log(wide);
```

```output
5
```

The literal type `5` is assignable to `number`, because every `5` is a number. The reverse is not true:

```ts error
const wide: number = 5;
const exact: 5 = wide;
```

```text
Type 'number' is not assignable to type '5'.
```

A good mental picture is sets. The type `5` is a set with one member. The type `number` is a huge set. A smaller set fits inside a larger one, but not the other way around.

## Unions and assignability

A value of a union member can go into the union. But a union cannot go into one of its members, because it might be a different member:

```ts
function takesNumber(n: number): number {
  return n * 2;
}

function takesEither(value: string | number): void {
  console.log(typeof value);
}

takesEither(5);
takesEither("x");
console.log(takesNumber(4));
```

```output
number
string
8
```

```ts error
function takesNumber(n: number): number {
  return n * 2;
}

const value: string | number = Math.random() > 0.5 ? 1 : "one";
takesNumber(value);
```

```text
Argument of type 'string | number' is not assignable to parameter of type 'number'.
```

## Objects: structure decides

For objects, a type is assignable to another if it has **at least** all the properties the target requires, with compatible types. Extra properties are fine:

```ts
interface Point2D {
  x: number;
  y: number;
}

interface Point3D {
  x: number;
  y: number;
  z: number;
}

const p3: Point3D = { x: 1, y: 2, z: 3 };
const p2: Point2D = p3;

console.log(p2.x, p2.y);
```

```output
1 2
```

A `Point3D` can be used anywhere a `Point2D` is needed, because it has everything a `Point2D` has. A `Point2D` cannot be used as a `Point3D`, because it lacks `z`:

```ts error
interface Point2D {
  x: number;
  y: number;
}

interface Point3D {
  x: number;
  y: number;
  z: number;
}

const p2: Point2D = { x: 1, y: 2 };
const p3: Point3D = p2;
```

```text
Property 'z' is missing in type 'Point2D' but required in type 'Point3D'.
```

When types are nested, the message chains the reasons together. Read such messages from the **last line up**: the last line states the real problem.

```ts error
interface Order {
  id: number;
  customer: { name: string };
}

const order: Order = { id: 1, customer: { name: 42 } };
```

```text
Type 'number' is not assignable to type 'string'.
```

## Functions: parameters and return values

Function types follow the same logic, with one twist. A function that accepts **less specific** arguments can stand in for one that accepts more specific ones, and a function may return something **more specific** than promised:

```ts
type Handler = (value: string) => string | number;

const useAnything: Handler = (value: string | number) => value.toString().length;

console.log(useAnything("hello"));
```

```output
5
```

The handler promised to accept a `string`. The function we gave it accepts `string | number`, which is a bigger set, so it can certainly handle strings. That is safe. The reverse would not be: a function that only accepts `string` cannot stand in for one that must handle `string | number`.

Also, a function with **fewer** parameters can be used where more are provided, since extra arguments are simply ignored:

```ts
const numbers = [10, 20, 30];

const doubled = numbers.map((n) => n * 2);
const indexed = numbers.map((n, i) => n + i);

console.log(doubled, indexed);
```

```output
[ 20, 40, 60 ] [ 10, 21, 32 ]
```

`map` passes `(item, index, array)` to its callback, and your callback may use as many of them as it likes.

## Inference: what TypeScript works out for you

You do not have to write most types. TypeScript infers them in several situations.

**From initial values:**

```ts
const count = 3;
let label = "items";
const flags = [true, false];
const person = { name: "Tui", age: 4 };

console.log(count, label, flags, person);
```

```output
3 items [ true, false ] { name: 'Tui', age: 4 }
```

Here `count` is `3`, `label` is `string`, `flags` is `boolean[]`, and `person` is `{ name: string; age: number }`.

**From return statements.** A function's return type is inferred from what it returns:

```ts
function add(a: number, b: number) {
  return a + b;
}

function pick(flag: boolean) {
  return flag ? "yes" : 0;
}

console.log(add(1, 2), pick(true), pick(false));
```

```output
3 yes 0
```

`add` returns `number`, and `pick` returns `"yes" | 0`. You can read these in your editor by hovering. Even so, **writing the return type on exported or important functions is good practice**, because it states your intent, and it makes the checker point at the function if a change makes it return something different.

**From context.** When a function is passed where a function type is expected, its parameters are inferred from that type, as you saw with callbacks:

```ts
const names = ["ana", "ben"];

const loud = names.map((n) => n.toUpperCase());

console.log(loud);
```

```output
[ 'ANA', 'BEN' ]
```

Here `n` is a `string` without any annotation, because `names` is a `string[]`.

## Where inference needs help

**Empty collections.** An empty array literal gives TypeScript nothing to go on, so annotate it:

```ts
const tags: string[] = [];
tags.push("new");

const lookup = new Map<string, number>();
lookup.set("one", 1);

console.log(tags, lookup);
```

```output
[ 'new' ] Map(1) { 'one' => 1 }
```

**Variables that start empty and are set later.** Declare the type up front:

```ts
let result: string | undefined;

if (Math.random() > 2) {
  result = "never happens";
}

console.log(result ?? "unset");
```

```output
unset
```

**Values that are too wide.** A `const` object's properties are widened, because properties can change:

```ts
const options = { mode: "fast", retries: 3 };

options.mode = "slow";
console.log(options);
```

```output
{ mode: 'slow', retries: 3 }
```

The property `mode` has the type `string`, not `"fast"`. If you want exact values, add `as const` (which also makes the properties read-only), or annotate the type.

## Reading "is not assignable" errors

When you see an error, translate it into plain words:

| Message | Plain meaning |
| --- | --- |
| `Type 'string' is not assignable to type 'number'` | You gave text where a number is required |
| `Argument of type 'X' is not assignable to parameter of type 'Y'` | A function call passed the wrong kind of value |
| `Property 'p' is missing in type 'X' but required in type 'Y'` | The object lacks a required property |
| `Type 'X \| undefined' is not assignable to type 'X'` | A value that might be missing was used as if it were always there |
| `Object literal may only specify known properties` | You added a property the target type does not have, probably a typo |

## A small trap: `Object.keys`

`Object.keys(obj)` returns `string[]`, not an array of the object's exact property names. This surprises people:

```ts error
const scores = { ana: 90, ben: 72 };

for (const key of Object.keys(scores)) {
  console.log(scores[key]);
}
```

```text
Element implicitly has an 'any' type because expression of type 'string' can't be used to index type '{ ana: number; ben: number; }'.
```

The reason is that structural typing allows objects to have **extra** properties at runtime, so TypeScript cannot promise the keys are only `ana` and `ben`. Use `Object.entries` instead, which gives the values directly:

```ts
const scores = { ana: 90, ben: 72 };

for (const [name, score] of Object.entries(scores)) {
  console.log(name, score);
}
```

```output
ana 90
ben 72
```

## Exercises

1. Without running it, say whether each assignment compiles, and why: `const a: number | string = 5;`, `const b: number = "5" as number | string;`, `const c: { x: number } = { x: 1, y: 2 };`.
2. Given `interface Pet { name: string }` and `const dog = { name: "Rex", age: 3 };`, explain why `const p: Pet = dog;` compiles but `const q: Pet = { name: "Rex", age: 3 };` does not.
3. What types does TypeScript infer for `const x = [1, "a"]` and `const y = [1, 2] as const`?
4. Why does `const empty = [];` followed by `empty.push(1)` still compile, and what would be clearer?

## Solutions

1. `a` compiles (`5` is a member of the union). `b` does not compile, because `number | string` is not assignable to `number`. `c` does not compile, because an object literal written directly cannot have the extra property `y`.
2. `dog` is a variable, so only structure matters, and it has `name: string`. The second is an object literal written in place, so the excess property check rejects `age`.
3. `x` is `(string | number)[]`. `y` is `readonly [1, 2]`, a read-only tuple of exact values.
4. TypeScript tracks the array's type as you add items (an "evolving array"), so it works. It is clearer to annotate: `const empty: number[] = [];`.
