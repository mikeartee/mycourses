# `any`, `unknown` and `never`

TypeScript has three special types that do not describe ordinary values. They describe **the absence of knowledge** (`any` and `unknown`) and **the absence of possibility** (`never`). Understanding the difference between them is what separates beginners from confident TypeScript programmers.

## `any`: turning the checker off

The type `any` means "anything at all, and do not check it". A value of type `any` can be used in any way, with no errors:

```ts
let anything: any = "hello";

anything = 42;
anything = { name: "Rex" };

console.log(anything.name.length);
```

```output
3
```

That worked, but look at what the checker allowed:

```ts
let anything: any = 42;

try {
  console.log(anything.toUpperCase());
} catch (error) {
  console.log("crashed:", error instanceof TypeError);
}
```

```output
crashed: true
```

`anything` holds a number, and numbers have no `toUpperCase`. Because the type is `any`, TypeScript said nothing, and the program crashed at runtime. That is exactly the kind of bug TypeScript exists to prevent.

**`any` is contagious.** Anything you read from an `any` is itself `any`, so one `any` can silently switch off checking across a large part of your program. Treat it as a last resort, and write a comment explaining why when you use it.

### Where `any` sneaks in

- **`JSON.parse`** returns `any`.
- A function parameter with no annotation, when `noImplicitAny` is off. With `strict` on, this is an error, which is why you wrote parameter types from the start.
- Untyped libraries, and careless type assertions.

## `unknown`: the safe version

When you genuinely do not know a value's type, use `unknown`. It means "this could be anything, so prove what it is before you use it". You can store any value in an `unknown`, but you can do **nothing** with it until you narrow it:

```ts error
function shout(value: unknown): string {
  return value.toUpperCase();
}
```

```text
'value' is of type 'unknown'.
```

Narrow it with the techniques from the last lesson, and the checker is satisfied:

```ts
function shout(value: unknown): string {
  if (typeof value === "string") {
    return value.toUpperCase();
  }
  return "(not text)";
}

console.log(shout("hello"));
console.log(shout(42));
```

```output
HELLO
(not text)
```

Compare the two:

| | `any` | `unknown` |
| --- | --- | --- |
| Can hold any value | Yes | Yes |
| Can be used without checking | **Yes (unsafe)** | **No, must narrow first** |
| Is contagious | Yes | No |

**Rule: if you do not know a type, use `unknown`, not `any`.**

### Narrowing `unknown` objects

Narrowing an unknown value that may be an object takes a few steps:

```ts
function getName(value: unknown): string {
  if (typeof value === "object" && value !== null && "name" in value) {
    const name = value.name;
    if (typeof name === "string") {
      return name;
    }
  }
  return "unknown";
}

console.log(getName({ name: "Tui", age: 3 }));
console.log(getName({ age: 3 }));
console.log(getName(null));
console.log(getName("text"));
```

```output
Tui
unknown
unknown
unknown
```

Read it step by step. The value must be an `object`, must not be `null` (because `typeof null` is `"object"` in JavaScript, a famous quirk), and must have a `name` property. Then you check that `name` is a string. Each step narrows the type a little further. In module 8 you will turn this into a reusable validation pattern for untrusted data.

### `unknown` in `catch` clauses

With `strict` on, the variable in a `catch` clause has type `unknown`. Anything can be thrown in JavaScript, including text and numbers, so you must check:

```ts
function risky(): void {
  throw new Error("something broke");
}

try {
  risky();
} catch (error) {
  if (error instanceof Error) {
    console.log("Caught:", error.message);
  } else {
    console.log("Caught something odd:", error);
  }
}
```

```output
Caught: something broke
```

## `never`: the type with no values

`never` is the empty type. No value can ever have it. You meet `never` in three situations.

**1. Functions that never return**, because they always throw or loop forever:

```ts
function fail(message: string): never {
  throw new Error(message);
}

try {
  fail("stop");
} catch (error) {
  console.log(error instanceof Error ? error.message : "?");
}
```

```output
stop
```

**2. Impossible narrowing.** When you rule out every possibility, what is left is `never`. This is the engine behind the exhaustiveness check from the last lesson:

```ts
function check(value: string | number): string {
  if (typeof value === "string") {
    return "text";
  } else if (typeof value === "number") {
    return "number";
  }
  const impossible: never = value;
  return impossible;
}

console.log(check("a"), check(1));
```

```output
text number
```

**3. Empty unions.** Operations that exclude every member of a union produce `never`. You will see this later with utility types such as `Exclude`.

## `void` versus `undefined` versus `null`

These three are easy to confuse:

| Type | Meaning |
| --- | --- |
| `undefined` | A value that means "nothing is here". It is an actual value |
| `null` | A value that means "deliberately empty". It is an actual value |
| `void` | The return type of a function whose result you are not supposed to use |

```ts
function logIt(message: string): void {
  console.log(message);
}

const result = logIt("hi");
console.log(result);
```

```output
hi
undefined
```

A function with no `return` statement returns `undefined`, but `void` tells readers and callers not to depend on that.

## `object`, `Object` and `{}`

You may meet these confusing names:

- `object` (lowercase) means "any non-primitive value": objects, arrays and functions, but not strings, numbers or booleans.
- `Object` (capital) and `{}` accept almost every value, including numbers and strings. They are not what beginners expect. Avoid them.
- If you want "an object with unknown properties", write `Record<string, unknown>`.

```ts
function keysOf(value: Record<string, unknown>): string[] {
  return Object.keys(value);
}

console.log(keysOf({ a: 1, b: "two" }));
```

```output
[ 'a', 'b' ]
```

## A map of the type hierarchy

Think of all types as sitting between two ends:

- **`unknown`** at the top. Every type can be assigned **to** it.
- **`never`** at the bottom. It can be assigned **to** every type, because there is no value to be wrong about.
- **`any`** is outside the system. It is both assignable to and from everything, which is exactly why it is dangerous.

## Exercises

1. Write `function describe(value: unknown): string` that returns `"a number"`, `"a string"`, `"an array"`, or `"something else"`.
2. Why is `let x: unknown = 5; x + 1;` an error, and how would you fix it?
3. Write `function assertNever(value: never): never` that throws an error, then use it in the default case of a switch over `type Mode = "dark" | "light"`.
4. What is wrong with this function, and what type would you use instead of `any`?

```ts
function firstWord(text: any): string {
  return text.split(" ")[0];
}
```

## Solutions

1. 

```ts
function describe(value: unknown): string {
  if (typeof value === "number") return "a number";
  if (typeof value === "string") return "a string";
  if (Array.isArray(value)) return "an array";
  return "something else";
}

console.log(describe(3), describe("x"), describe([1]), describe(null));
```

```output
a number a string an array something else
```

2. An `unknown` value cannot be used until you narrow it. Fix it with `if (typeof x === "number") { x + 1; }`.
3. 

```ts
type Mode = "dark" | "light";

function assertNever(value: never): never {
  throw new Error(`Unhandled value: ${String(value)}`);
}

function label(mode: Mode): string {
  switch (mode) {
    case "dark":
      return "Dark mode";
    case "light":
      return "Light mode";
    default:
      return assertNever(mode);
  }
}

console.log(label("dark"), label("light"));
```

```output
Dark mode Light mode
```

4. With `any`, a caller can pass a number and crash at runtime (`text.split` is not a function). Use `string`, because a function that splits text should demand text.
