# Validating Untrusted Data

Here is the most important limitation of TypeScript, stated plainly: **types exist only while you write and check the code. They are gone when the program runs.** So TypeScript cannot protect you from data that arrives while the program is running: a web request, a file someone edited, a form field, the output of `JSON.parse`. For all of that, **you** must check the data. This lesson shows how, and ends by building a small validation library from scratch.

## The lie of `as`

Consider this common code:

```ts
interface User {
  id: number;
  name: string;
}

const text = '{"id": "seven", "name": 42}';
const user = JSON.parse(text) as User;

console.log(user.id + 1);
console.log(typeof user.name);
```

```output
seven1
number
```

The checker is perfectly happy, and the program prints nonsense. `JSON.parse` returned `any`, and the assertion `as User` told TypeScript to trust a claim that the data does not back up. `user.id` is actually the text `"seven"`, so `user.id + 1` joined text instead of adding numbers. The type said `number`, and reality said otherwise. This kind of bug appears far from its cause.

**Rule: never use `as` to turn outside data into a type. Check it.**

## Step 1: receive it as `unknown`

The first honest step is to say that you do not know what you have:

```ts
const raw: unknown = JSON.parse('{"id": 7, "name": "Aroha"}');

console.log(typeof raw);
```

```output
object
```

Now the checker will refuse any use of `raw` until you prove what it is.

## Step 2: check with a type guard

You can write the checks by hand, using narrowing and a type predicate:

```ts
interface User {
  id: number;
  name: string;
}

function isUser(value: unknown): value is User {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "number" &&
    "name" in value &&
    typeof value.name === "string"
  );
}

const good: unknown = JSON.parse('{"id": 7, "name": "Aroha"}');
const bad: unknown = JSON.parse('{"id": "seven", "name": 42}');

for (const candidate of [good, bad]) {
  if (isUser(candidate)) {
    console.log("valid user:", candidate.name.toUpperCase());
  } else {
    console.log("not a user");
  }
}
```

```output
valid user: AROHA
not a user
```

This is correct, and perfectly fine for one small type. It has two weaknesses. It is long for bigger shapes, and **the interface and the check can drift apart**: add a field to `User` and forget to update `isUser`, and the checker will never notice.

## Step 3: derive the type from the check

The better approach is to **write the check once, and derive the type from it**. Real projects usually use a library for this, such as Zod, Valibot or ArkType, but the idea is simple enough that you can build a working version yourself. Doing so is excellent practice with generics and conditional types, and it removes any dependence on outside tools.

First, the building blocks: a `Result`, and a `Parser<T>`, which is a function from an unknown input to a `Result<T>`:

```ts
type Result<T> = { ok: true; value: T } | { ok: false; error: string };
type Parser<T> = (input: unknown, path?: string) => Result<T>;

function fail(path: string, message: string): Result<never> {
  return { ok: false, error: `${path === "" ? "value" : path}: ${message}` };
}

const string: Parser<string> = (input, path = "") =>
  typeof input === "string" ? { ok: true, value: input } : fail(path, "expected a string");

const number: Parser<number> = (input, path = "") =>
  typeof input === "number" && !Number.isNaN(input)
    ? { ok: true, value: input }
    : fail(path, "expected a number");

const boolean: Parser<boolean> = (input, path = "") =>
  typeof input === "boolean" ? { ok: true, value: input } : fail(path, "expected a boolean");

console.log(string("hi"));
console.log(number("hi", "age"));
console.log(boolean(true));
```

```output
{ ok: true, value: 'hi' }
{ ok: false, error: 'age: expected a number' }
{ ok: true, value: true }
```

The optional `path` records **where** in the data a problem was found, so the error message can be precise.

Now the combinators, which build bigger parsers out of smaller ones. This is the heart of the library:

```ts
type Result<T> = { ok: true; value: T } | { ok: false; error: string };
type Parser<T> = (input: unknown, path?: string) => Result<T>;
type Infer<P> = P extends Parser<infer T> ? T : never;

function fail(path: string, message: string): Result<never> {
  return { ok: false, error: `${path === "" ? "value" : path}: ${message}` };
}

const string: Parser<string> = (input, path = "") =>
  typeof input === "string" ? { ok: true, value: input } : fail(path, "expected a string");

const number: Parser<number> = (input, path = "") =>
  typeof input === "number" && !Number.isNaN(input)
    ? { ok: true, value: input }
    : fail(path, "expected a number");

function optional<T>(inner: Parser<T>): Parser<T | undefined> {
  return (input, path = "") => (input === undefined ? { ok: true, value: undefined } : inner(input, path));
}

function array<T>(item: Parser<T>): Parser<T[]> {
  return (input, path = "") => {
    if (!Array.isArray(input)) {
      return fail(path, "expected an array");
    }
    const output: T[] = [];
    for (const [index, element] of input.entries()) {
      const result = item(element, `${path}[${index}]`);
      if (!result.ok) {
        return result;
      }
      output.push(result.value);
    }
    return { ok: true, value: output };
  };
}

function object<S extends Record<string, Parser<unknown>>>(
  shape: S,
): Parser<{ [K in keyof S]: Infer<S[K]> }> {
  return (input, path = "") => {
    if (typeof input !== "object" || input === null || Array.isArray(input)) {
      return fail(path, "expected an object");
    }
    const record = input as Record<string, unknown>;
    const output: Record<string, unknown> = {};
    for (const key of Object.keys(shape)) {
      const parser = shape[key];
      if (parser === undefined) {
        continue;
      }
      const result = parser(record[key], path === "" ? key : `${path}.${key}`);
      if (!result.ok) {
        return result;
      }
      output[key] = result.value;
    }
    return { ok: true, value: output as { [K in keyof S]: Infer<S[K]> } };
  };
}

const User = object({
  id: number,
  name: string,
  tags: array(string),
  nickname: optional(string),
});

type User = Infer<typeof User>;

const sample: User = { id: 1, name: "Aroha", tags: ["admin"], nickname: undefined };
console.log(sample.name.toUpperCase());

console.log(User({ id: 1, name: "Aroha", tags: ["a", "b"] }));
console.log(User({ id: "one", name: "Aroha", tags: [] }));
console.log(User({ id: 1, name: "Aroha", tags: ["a", 2] }));
console.log(User("not an object"));
```

```output
AROHA
{
  ok: true,
  value: { id: 1, name: 'Aroha', tags: [ 'a', 'b' ], nickname: undefined }
}
{ ok: false, error: 'id: expected a number' }
{ ok: false, error: 'tags[1]: expected a string' }
{ ok: false, error: 'value: expected an object' }
```

Take your time with this. The important lines are these:

- **`Infer<P>`** is a conditional type from module 6. It pulls out the `T` from a `Parser<T>`.
- **`object(...)`** takes a *shape*: an object whose values are parsers. Its result type is a mapped type that, for every key, replaces the parser with the type it produces. So `{ id: Parser<number> }` becomes `{ id: number }`.
- **`type User = Infer<typeof User>`** declares a type derived from the parser. You wrote the shape **once**, and the runtime check and the compile-time type can never disagree.

Now you can validate untrusted data and get a properly typed value out the other side:

```ts
type Result<T> = { ok: true; value: T } | { ok: false; error: string };
type Parser<T> = (input: unknown, path?: string) => Result<T>;
type Infer<P> = P extends Parser<infer T> ? T : never;

const string: Parser<string> = (input, path = "") =>
  typeof input === "string"
    ? { ok: true, value: input }
    : { ok: false, error: `${path === "" ? "value" : path}: expected a string` };

const number: Parser<number> = (input, path = "") =>
  typeof input === "number" && !Number.isNaN(input)
    ? { ok: true, value: input }
    : { ok: false, error: `${path === "" ? "value" : path}: expected a number` };

function object<S extends Record<string, Parser<unknown>>>(
  shape: S,
): Parser<{ [K in keyof S]: Infer<S[K]> }> {
  return (input, path = "") => {
    if (typeof input !== "object" || input === null || Array.isArray(input)) {
      return { ok: false, error: `${path === "" ? "value" : path}: expected an object` };
    }
    const record = input as Record<string, unknown>;
    const output: Record<string, unknown> = {};
    for (const key of Object.keys(shape)) {
      const parser = shape[key];
      if (parser === undefined) {
        continue;
      }
      const result = parser(record[key], path === "" ? key : `${path}.${key}`);
      if (!result.ok) {
        return result;
      }
      output[key] = result.value;
    }
    return { ok: true, value: output as { [K in keyof S]: Infer<S[K]> } };
  };
}

const Order = object({ id: number, customer: string });
type Order = Infer<typeof Order>;

function handleRequest(body: string): string {
  const result = Order(JSON.parse(body));
  if (!result.ok) {
    return `rejected: ${result.error}`;
  }
  const order: Order = result.value;
  return `order ${order.id} for ${order.customer.toUpperCase()}`;
}

console.log(handleRequest('{"id": 5, "customer": "ruth"}'));
console.log(handleRequest('{"id": 5}'));
```

```output
order 5 for RUTH
rejected: customer: expected a string
```

Inside `handleRequest`, the only way to reach `result.value` is to check `result.ok` first. Once you do, `order` is a real, verified `Order`. The checker will not let unchecked data reach the rest of your program.

## Beyond this: use a real library

The little library above handles objects, arrays, strings, numbers, booleans and optional fields. A mature validation library, such as **Zod**, **Valibot** or **ArkType**, adds unions, enums, string formats, transformations and much better error messages, and has been tested far more thoroughly. For real projects, use one. The point of building your own here is that you now understand exactly what such a library does, and why it can give you both a runtime check and a type from a single definition.

## Where to validate

Validate data **at the boundary**, where it enters your program:

- Parsed JSON from a file, a request or an API response.
- Environment variables and command-line arguments.
- Form input and anything typed by a person.
- Data read from a database or a cache that someone else could have written.

Inside the program, once data has passed validation, you can trust its type and skip further checks. This keeps your code simple and your checks in one place.

## Exercises

1. Write a type guard `isStringArray(value: unknown): value is string[]`.
2. Write a `boolean` and an `oneOf` parser. `oneOf(["red", "green"] as const)` should produce `"red" | "green"`.
3. Using the `object`, `string`, `number` and `array` parsers above, define a parser for `{ title: string; pages: number; authors: string[] }`, then try valid and invalid values.
4. Why is `JSON.parse(text) as Config` risky, and what is the safer alternative?

## Solutions

1. 

```ts
function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

console.log(isStringArray(["a", "b"]), isStringArray(["a", 1]), isStringArray("a"));
```

```output
true false false
```

2. 

```ts
type Result<T> = { ok: true; value: T } | { ok: false; error: string };
type Parser<T> = (input: unknown, path?: string) => Result<T>;

const boolean: Parser<boolean> = (input, path = "") =>
  typeof input === "boolean"
    ? { ok: true, value: input }
    : { ok: false, error: `${path === "" ? "value" : path}: expected a boolean` };

function oneOf<const V extends readonly string[]>(values: V): Parser<V[number]> {
  return (input, path = "") => {
    const match = values.find((candidate) => candidate === input);
    return match !== undefined
      ? { ok: true, value: match }
      : { ok: false, error: `${path === "" ? "value" : path}: expected one of ${values.join(", ")}` };
  };
}

const colour = oneOf(["red", "green"] as const);

console.log(boolean(false));
console.log(colour("green"));
console.log(colour("blue"));
```

```output
{ ok: true, value: false }
{ ok: true, value: 'green' }
{ ok: false, error: 'value: expected one of red, green' }
```

3. Follow the pattern of `User` above: `const Book = object({ title: string, pages: number, authors: array(string) });` and `type Book = Infer<typeof Book>;`. A valid value returns `ok: true`, and a value with a missing `pages` returns `pages: expected a number`.
4. The assertion `as Config` only claims the data has that shape. It checks nothing, so wrong data flows into your program with the wrong type. The safer alternative is to receive the data as `unknown`, validate it with a type guard or a schema parser, and use only the checked result.
