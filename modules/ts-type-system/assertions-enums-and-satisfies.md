# Assertions, Enums, `keyof` and `satisfies`

This lesson collects four practical features that you will meet constantly: telling the checker something it cannot work out itself, replacing enums, building types from values, and checking a value without losing its precise type.

## Type assertions with `as`

Sometimes you know more about a value than TypeScript does. A **type assertion** says "trust me, this is that type". You write it with `as`:

```ts
const input: unknown = "42";

const text = input as string;
console.log(text.length);
```

```output
2
```

An assertion changes only what the checker believes. **It does not check or convert anything at runtime.** If you are wrong, the program will still crash later, and nothing will warn you:

```ts
const input: unknown = 42;

const text = input as string;

try {
  console.log(text.toUpperCase());
} catch (error) {
  console.log("crashed:", error instanceof TypeError);
}
```

```output
crashed: true
```

That is why assertions should be rare. A type guard from the narrowing lesson **proves** the type, while an assertion merely **claims** it. Prefer proof.

TypeScript does stop you from asserting between unrelated types:

```ts error
const n = 42;
const s = n as string;
```

```text
Conversion of type 'number' to type 'string' may be a mistake because neither type sufficiently overlaps with the other.
```

A good use of `as` is narrowing a wide type to a more specific one you know is right, for example when an element was just checked by other logic. Use it sparingly, and never to silence an error you do not understand.

## The non-null assertion `!`

A postfix `!` tells the checker "this is not `null` or `undefined`":

```ts
const names = ["Aroha", "Ben"];

const first = names[0]!;
console.log(first.toUpperCase());
```

```output
AROHA
```

It is a type assertion in disguise, and it carries the same risk. If `names` were empty, `first` would be `undefined` and the next line would crash. Prefer an explicit check:

```ts
const names: string[] = [];

const first = names[0];
if (first === undefined) {
  console.log("no names yet");
} else {
  console.log(first.toUpperCase());
}
```

```output
no names yet
```

## Enums, and why this course does not use them

Many languages have an **enum**: a named set of constants. TypeScript has them too:

```ts error
enum Direction {
  Up,
  Down,
}
```

```text
This syntax is not allowed when 'erasableSyntaxOnly' is enabled.
```

Your `tsconfig.json` turns this on. The reason is that an `enum` is one of the few TypeScript features that is not just a type. It generates real JavaScript code, so Node's type stripping, which only deletes types, cannot run it. The same is true of `namespace` blocks and class parameter properties, which you will see in module 7.

This is a good thing, because enums have well-known problems, and there are two simple, safer replacements.

### Replacement 1: a union of literals

For a small set of choices, a union of literal strings is the simplest option:

```ts
type Direction = "up" | "down" | "left" | "right";

function move(direction: Direction): string {
  switch (direction) {
    case "up":
      return "moving up";
    case "down":
      return "moving down";
    case "left":
      return "moving left";
    case "right":
      return "moving right";
  }
}

console.log(move("left"));
```

```output
moving left
```

The values are readable in logs and in saved data, with no lookup needed.

### Replacement 2: a constant object with `as const`

When you want named constants and a type derived from them, use a plain object:

```ts
const Status = {
  Active: "active",
  Suspended: "suspended",
  Closed: "closed",
} as const;

type Status = (typeof Status)[keyof typeof Status];

function describe(status: Status): string {
  return `Account is ${status}`;
}

console.log(describe(Status.Active));
console.log(describe("closed"));
console.log(Object.values(Status));
```

```output
Account is active
Account is closed
[ 'active', 'suspended', 'closed' ]
```

This declares a value named `Status` and a type named `Status`. The two live in separate worlds, so they can share a name. The expression `(typeof Status)[keyof typeof Status]` builds the union of all the values. The next section explains `keyof` and `typeof`.

## `typeof` and `keyof` in types

The word `typeof` has two roles. In an ordinary expression it is the runtime check you know (`typeof x === "string"`). In a **type position**, it asks for the type of a value:

```ts
const config = {
  host: "localhost",
  port: 8080,
  secure: false,
};

type Config = typeof config;

function show(c: Config): string {
  return `${c.host}:${c.port}`;
}

console.log(show(config));
```

```output
localhost:8080
```

`keyof` takes an object type and gives you a union of its property names:

```ts
interface Person {
  name: string;
  age: number;
  email: string;
}

type PersonKey = keyof Person;

function readField(person: Person, key: PersonKey): string | number {
  return person[key];
}

const p: Person = { name: "Hana", age: 33, email: "hana@example.com" };

console.log(readField(p, "name"));
console.log(readField(p, "age"));
```

```output
Hana
33
```

`PersonKey` is `"name" | "age" | "email"`. Passing any other string is an error, so you cannot misspell a field name.

## Indexed access types

Using square brackets on a type looks up the type of a property:

```ts
interface Order {
  id: number;
  customer: { name: string; vip: boolean };
  items: string[];
}

type CustomerType = Order["customer"];
type ItemType = Order["items"][number];
type OrderId = Order["id"];

const c: CustomerType = { name: "Zara", vip: true };
const item: ItemType = "teapot";
const id: OrderId = 7;

console.log(c.name, item, id);
```

```output
Zara teapot 7
```

`Order["items"][number]` first looks up the type of `items` (`string[]`), then asks for the type of one element (`string`). This is the same trick you saw with `as const` arrays.

## `satisfies`: check a value without widening it

Suppose you want to check that an object matches a type, but you also want to keep its precise, specific shape. Annotating the variable loses the detail:

```ts
type Colours = Record<string, string | number[]>;

const palette: Colours = {
  red: [255, 0, 0],
  green: "#00ff00",
};

console.log(palette.green);
```

```output
#00ff00
```

This is valid, but TypeScript now only knows that each property is `string | number[]`. It no longer remembers that `red` is an array and `green` is a string, so this fails:

```ts error
type Colours = Record<string, string | number[]>;

const palette: Colours = {
  red: [255, 0, 0],
  green: "#00ff00",
};

console.log(palette.green.toUpperCase());
```

```text
Property 'toUpperCase' does not exist on type 'string | number[]'.
```

The `satisfies` operator checks that the value fits the type, but keeps the exact inferred type:

```ts
type Colours = Record<string, string | number[]>;

const palette = {
  red: [255, 0, 0],
  green: "#00ff00",
} satisfies Colours;

console.log(palette.green.toUpperCase());
console.log(palette.red.length);
```

```output
#00FF00
3
```

Now `green` is known to be a `string` and `red` a `number[]`. `satisfies` still reports an error if a value does not fit:

```ts error
type Colours = Record<string, string | number[]>;

const palette = {
  red: [255, 0, 0],
  blue: true,
} satisfies Colours;
```

```text
Type 'boolean' is not assignable to type 'string | number[]'.
```

Use `satisfies` when you want both a safety check and precise types.

## Exercises

1. Replace this enum with a union and a function that returns a label for each case: `enum Size { Small, Medium, Large }`.
2. Given `const roles = ["admin", "editor", "viewer"] as const;`, define `type Role` from it and write `function canEdit(role: Role): boolean` that is true for `"admin"` and `"editor"`.
3. Write `function getProp<T, K extends keyof T>(obj: T, key: K): T[K]`. (This uses generics, which module 6 covers. Try it, and call it with an object and a key.)
4. Why is `value as number` weaker than `typeof value === "number"`?

## Solutions

1. 

```ts
type Size = "small" | "medium" | "large";

function label(size: Size): string {
  switch (size) {
    case "small":
      return "S";
    case "medium":
      return "M";
    case "large":
      return "L";
  }
}

console.log(label("medium"));
```

```output
M
```

2. 

```ts
const roles = ["admin", "editor", "viewer"] as const;

type Role = (typeof roles)[number];

function canEdit(role: Role): boolean {
  return role === "admin" || role === "editor";
}

console.log(canEdit("admin"), canEdit("viewer"));
```

```output
true false
```

3. 

```ts
function getProp<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}

const book = { title: "Emma", pages: 474 };

console.log(getProp(book, "title"));
console.log(getProp(book, "pages"));
```

```output
Emma
474
```

4. `typeof value === "number"` checks the value while the program runs, so the type is **proven** inside the `if`. `value as number` only changes what the checker believes and does nothing at runtime, so a wrong assertion becomes a crash later.
