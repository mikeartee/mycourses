# Mapped and Conditional Types

The utility types from the last lesson are not magic. They are built from two features that you can use yourself: **mapped types**, which transform every property of a type, and **conditional types**, which choose between types with an "if". This lesson shows how they work. It is an advanced topic, so take it slowly, and remember that you can write a lot of excellent TypeScript without ever defining your own.

## Mapped types

A **mapped type** builds a new object type by looping over the keys of another type. The syntax `[K in keyof T]` means "for each key `K` in the keys of `T`":

```ts
type Flags<T> = {
  [K in keyof T]: boolean;
};

interface Features {
  darkMode: string;
  beta: number;
  analytics: string[];
}

const enabled: Flags<Features> = {
  darkMode: true,
  beta: false,
  analytics: true,
};

console.log(enabled);
```

```output
{ darkMode: true, beta: false, analytics: true }
```

`Flags<Features>` has the same property names as `Features`, but every value is `boolean`. You have written "for each property, make the value a boolean".

### Using the original property type

Inside the mapped type, `T[K]` gives the original type of each property, so you can transform it:

```ts
type Nullable<T> = {
  [K in keyof T]: T[K] | null;
};

interface Profile {
  name: string;
  age: number;
}

const draft: Nullable<Profile> = { name: "Mere", age: null };

console.log(draft);
```

```output
{ name: 'Mere', age: null }
```

### Rebuilding `Partial`, `Readonly` and `Required`

Now you can see how the built-in utilities work. Two modifiers, `?` and `readonly`, can be added with `+` or removed with `-`:

```ts
type MyPartial<T> = { [K in keyof T]?: T[K] };
type MyReadonly<T> = { readonly [K in keyof T]: T[K] };
type MyRequired<T> = { [K in keyof T]-?: T[K] };

interface Point {
  x: number;
  y?: number;
}

const a: MyPartial<Point> = {};
const b: MyReadonly<Point> = { x: 1 };
const c: MyRequired<Point> = { x: 1, y: 2 };

console.log(a, b, c);
```

```output
{} { x: 1 } { x: 1, y: 2 }
```

`-?` means "remove the optional marker". That is all `Required` does.

### Rebuilding `Pick`

```ts
type MyPick<T, K extends keyof T> = {
  [P in K]: T[P];
};

interface User {
  id: number;
  name: string;
  email: string;
}

const small: MyPick<User, "id" | "name"> = { id: 1, name: "Ira" };

console.log(small);
```

```output
{ id: 1, name: 'Ira' }
```

Here the loop runs over just the chosen keys `K`, instead of every key of `T`.

### Renaming keys with `as`

A mapped type can also rename keys. The `as` clause, together with template literal types (shown below), produces getters:

```ts
type Getters<T> = {
  [K in keyof T as `get${Capitalize<string & K>}`]: () => T[K];
};

interface Person {
  name: string;
  age: number;
}

const getters: Getters<Person> = {
  getName: () => "Hana",
  getAge: () => 33,
};

console.log(getters.getName(), getters.getAge());
```

```output
Hana 33
```

## Template literal types

Types can also be built from strings, with the same backtick syntax as ordinary template literals:

```ts
type Greeting = `hello ${"world" | "there"}`;

const g: Greeting = "hello world";
console.log(g);
```

```output
hello world
```

`Greeting` is the union `"hello world" | "hello there"`. When you combine two unions, you get every combination:

```ts
type Axis = "x" | "y";
type Direction = "left" | "right";
type Move = `${Axis}-${Direction}`;

const m: Move = "y-left";
console.log(m);
```

```output
y-left
```

`Move` is a union of four strings: `"x-left"`, `"x-right"`, `"y-left"` and `"y-right"`. The checker rejects anything else. TypeScript also has helper types for changing the case of string types: `Uppercase`, `Lowercase`, `Capitalize` and `Uncapitalize`.

## Conditional types

A **conditional type** chooses between two types based on a check. It looks like the ternary operator, but at the level of types:

```ts
type IsString<T> = T extends string ? "yes" : "no";

const a: IsString<string> = "yes";
const b: IsString<number> = "no";

console.log(a, b);
```

```output
yes no
```

Read it as "if `T` is assignable to `string`, the result is `"yes"`, otherwise `"no"`".

### Conditional types distribute over unions

If you give a conditional type a **union**, it is applied to each member separately, and the results are combined. This is how `Exclude` and `Extract` work:

```ts
type MyExclude<T, U> = T extends U ? never : T;
type MyExtract<T, U> = T extends U ? T : never;

type Letters = "a" | "b" | "c";

const x: MyExclude<Letters, "a"> = "b";
const y: MyExtract<Letters, "a" | "c"> = "c";

console.log(x, y);
```

```output
b c
```

For each member of `Letters`, the check runs. `MyExclude` turns matching members into `never`, and `never` disappears from a union, leaving only the rest.

### `infer`: capturing a type from within

Inside the `extends` part of a conditional type, you can use `infer` to give a name to a piece of the type being matched. This is how `ReturnType` works:

```ts
type MyReturnType<F> = F extends (...args: never[]) => infer R ? R : never;

function makeUser() {
  return { name: "Tui", age: 4 };
}

type UserResult = MyReturnType<typeof makeUser>;

const u: UserResult = { name: "Kea", age: 2 };
console.log(u);
```

```output
{ name: 'Kea', age: 2 }
```

Read it as: "if `F` is a function type, capture whatever it returns as `R`, and the result is `R`". Another example: pull the element type out of an array type:

```ts
type ElementOf<T> = T extends (infer E)[] ? E : never;

type A = ElementOf<string[]>;
type B = ElementOf<(number | boolean)[]>;

const a: A = "text";
const b: B = true;

console.log(a, b);
```

```output
text true
```

### Unwrapping a promise (a recursive conditional type)

```ts
type Unwrap<T> = T extends Promise<infer Inner> ? Unwrap<Inner> : T;

type One = Unwrap<Promise<string>>;
type Two = Unwrap<Promise<Promise<number>>>;
type Three = Unwrap<boolean>;

const one: One = "hi";
const two: Two = 5;
const three: Three = true;

console.log(one, two, three);
```

```output
hi 5 true
```

This is the idea behind `Awaited<T>`. The type keeps unwrapping promises until it reaches a plain value.

## A realistic use: deep read-only

Mapped types can call themselves, to apply a rule at every level of nesting:

```ts
type DeepReadonly<T> = T extends (infer E)[]
  ? readonly DeepReadonly<E>[]
  : T extends object
    ? { readonly [K in keyof T]: DeepReadonly<T[K]> }
    : T;

interface Config {
  server: { host: string; ports: number[] };
  debug: boolean;
}

const config: DeepReadonly<Config> = {
  server: { host: "localhost", ports: [80, 443] },
  debug: false,
};

console.log(config.server.ports.length);
```

```output
2
```

```ts error
type DeepReadonly<T> = T extends (infer E)[]
  ? readonly DeepReadonly<E>[]
  : T extends object
    ? { readonly [K in keyof T]: DeepReadonly<T[K]> }
    : T;

interface Config {
  server: { host: string; ports: number[] };
}

const config: DeepReadonly<Config> = { server: { host: "localhost", ports: [80] } };
config.server.host = "example.com";
```

```text
Cannot assign to 'host' because it is a read-only property.
```

The built-in `Readonly<T>` protects only the top level. This version protects every level.

## Advice for using advanced types

- **Reach for the built-in utilities first.** `Partial`, `Pick`, `Omit` and `Record` cover most needs.
- **Keep advanced types in a small number of helper types**, with a short comment, so the rest of the code can stay simple.
- **If a type is hard to read, it is probably too clever.** Types should help people reading the code, not puzzle them.
- **Test your types** by writing a few values that should and should not be accepted, as the examples above do.

## Exercises

1. Write `type Stringify<T>` that maps every property of `T` to `string`.
2. Write `type OptionalExcept<T, K extends keyof T>` that makes everything optional except the keys in `K`. (Hint: use `Partial<Omit<T, K>> & Pick<T, K>`.)
3. Write `type EventName<T extends string> = ...` that turns `"click"` into `"onClick"`, using a template literal and `Capitalize`.
4. Write `type FirstArg<F>` that extracts the type of a function's first parameter, using `infer`.

## Solutions

```ts
type Stringify<T> = { [K in keyof T]: string };

type OptionalExcept<T, K extends keyof T> = Partial<Omit<T, K>> & Pick<T, K>;

type EventName<T extends string> = `on${Capitalize<T>}`;

type FirstArg<F> = F extends (first: infer A, ...rest: never[]) => unknown ? A : never;

interface Person {
  name: string;
  age: number;
  email: string;
}

const s: Stringify<Person> = { name: "a", age: "30", email: "b" };
const o: OptionalExcept<Person, "name"> = { name: "Ana" };
const e: EventName<"click"> = "onClick";

function greet(name: string, times: number): string {
  return name.repeat(times);
}

const arg: FirstArg<typeof greet> = "hi";

console.log(s, o, e, arg);
```

```output
{ name: 'a', age: '30', email: 'b' } { name: 'Ana' } onClick hi
```
