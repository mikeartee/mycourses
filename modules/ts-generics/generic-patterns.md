# Generics in Practice: Reusable Patterns

You now have all the pieces. This lesson puts them together into four patterns you will meet, and write, in real programs: a typed cache, a typed event emitter, an `Option`-style lookup, and a reusable pipeline of steps.

## Pattern 1: a typed key-value store

A tiny in-memory cache that remembers what type goes with each key:

```ts
function createCache<V>() {
  const store = new Map<string, V>();

  return {
    set(key: string, value: V): void {
      store.set(key, value);
    },
    get(key: string): V | undefined {
      return store.get(key);
    },
    has(key: string): boolean {
      return store.has(key);
    },
    size(): number {
      return store.size;
    },
  };
}

const ages = createCache<number>();
ages.set("Aroha", 31);
ages.set("Ben", 28);

console.log(ages.get("Aroha"));
console.log(ages.get("Zed"));
console.log(ages.size());
```

```output
31
undefined
2
```

`createCache<number>()` produces a cache that accepts only numbers, and `get` returns `number | undefined`. The type parameter `V` is chosen once, and flows through every method. The `store` variable is private, since it lives inside the function and is reachable only through the returned methods. This is a closure from module 3.

## Pattern 2: a typed event emitter

An **event emitter** lets one part of a program announce that something happened while other parts listen. With generics, the compiler can check that the payload for each event has the right shape. First define a map from event names to payload types:

```ts
interface Events {
  login: { user: string };
  purchase: { user: string; amount: number };
  logout: undefined;
}

function createEmitter<E extends object>() {
  const handlers: { [K in keyof E]?: ((payload: E[K]) => void)[] } = {};

  return {
    on<K extends keyof E>(event: K, handler: (payload: E[K]) => void): void {
      const list = handlers[event] ?? [];
      list.push(handler);
      handlers[event] = list;
    },
    emit<K extends keyof E>(event: K, payload: E[K]): void {
      for (const handler of handlers[event] ?? []) {
        handler(payload);
      }
    },
  };
}

const bus = createEmitter<Events>();

bus.on("login", (p) => console.log(`${p.user} logged in`));
bus.on("purchase", (p) => console.log(`${p.user} spent $${p.amount}`));

bus.emit("login", { user: "Aroha" });
bus.emit("purchase", { user: "Aroha", amount: 25 });
```

```output
Aroha logged in
Aroha spent $25
```

The constraint `E extends object` accepts any object type, including an `interface`. (A tempting alternative, `Record<string, unknown>`, rejects interfaces, because an interface does not promise that it accepts arbitrary string keys.)

The compiler now knows that the handler for `"purchase"` receives `{ user: string; amount: number }`, and it rejects mistakes in either direction:

```ts error
interface Events {
  login: { user: string };
  purchase: { user: string; amount: number };
}

function createEmitter<E extends object>() {
  const handlers: { [K in keyof E]?: ((payload: E[K]) => void)[] } = {};
  return {
    emit<K extends keyof E>(event: K, payload: E[K]): void {
      for (const handler of handlers[event] ?? []) {
        handler(payload);
      }
    },
  };
}

const bus = createEmitter<Events>();
bus.emit("purchase", { user: "Aroha" });
```

```text
Property 'amount' is missing in type '{ user: string; }' but required in type '{ user: string; amount: number; }'.
```

This single pattern, a map from names to types plus `keyof` and indexed access, appears in event systems, routers and message buses.

## Pattern 3: the `Result` type for functions that can fail

Throwing an error is not always the best way to report a problem, because nothing in the function's type warns the caller. Returning a `Result` makes failure part of the type. You saw its first version earlier. Here it is extended with helper functions:

```ts
type Ok<T> = { ok: true; value: T };
type Err<E> = { ok: false; error: E };
type Result<T, E = string> = Ok<T> | Err<E>;

function ok<T>(value: T): Ok<T> {
  return { ok: true, value };
}

function err<E>(error: E): Err<E> {
  return { ok: false, error };
}

function divide(a: number, b: number): Result<number> {
  return b === 0 ? err("division by zero") : ok(a / b);
}

function mapResult<T, U, E>(result: Result<T, E>, fn: (value: T) => U): Result<U, E> {
  return result.ok ? ok(fn(result.value)) : result;
}

const half = mapResult(divide(10, 4), (n) => n * 2);
const failed = mapResult(divide(1, 0), (n) => n * 2);

console.log(half);
console.log(failed);
```

```output
{ ok: true, value: 5 }
{ ok: false, error: 'division by zero' }
```

`mapResult` applies a function to the success value and passes failures through untouched. A caller cannot read `.value` without first checking `.ok`, so the compiler forces them to deal with the failure case.

## Pattern 4: a pipeline of steps

Compose functions, with the types lining up from one step to the next:

```ts
function pipe<A, B>(value: A, f1: (a: A) => B): B;
function pipe<A, B, C>(value: A, f1: (a: A) => B, f2: (b: B) => C): C;
function pipe<A, B, C, D>(
  value: A,
  f1: (a: A) => B,
  f2: (b: B) => C,
  f3: (c: C) => D,
): D;
function pipe(value: unknown, ...fns: ((x: never) => unknown)[]): unknown {
  return fns.reduce<unknown>((acc, fn) => (fn as (x: unknown) => unknown)(acc), value);
}

const result = pipe(
  "  Hello, World  ",
  (s) => s.trim(),
  (s) => s.split(", "),
  (parts) => parts.length,
);

console.log(result);
```

```output
2
```

Each step's output type becomes the next step's input type. In the code above, the second callback receives a `string`, and the third receives a `string[]`. This uses **overloads**, several signatures for one function, so the number of steps is checked. You will mostly *use* such functions from libraries, rather than write them.

## Pattern 5: generic filtering and searching

A very common need is a function that works on any list of objects, keyed by a property:

```ts
function indexBy<T, K extends keyof T>(items: readonly T[], key: K): Map<T[K], T> {
  const result = new Map<T[K], T>();
  for (const item of items) {
    result.set(item[key], item);
  }
  return result;
}

const books = [
  { isbn: "111", title: "Emma" },
  { isbn: "222", title: "Dune" },
];

const byIsbn = indexBy(books, "isbn");

console.log(byIsbn.get("222")?.title);
console.log(byIsbn.get("999")?.title);
```

```output
Dune
undefined
```

## Writing generics: a practical checklist

When you write a generic function, ask these questions in order:

1. **Can it be a plain function?** If the types do not vary, do not use generics.
2. **Which values must have the same type?** Those share a type parameter. For example `first<T>(items: T[]): T`.
3. **What does the function need to do with the type?** Add a constraint, such as `T extends { id: number }`, for exactly that and no more.
4. **Does the return type depend on an argument?** If so, express it with the type parameter, as `T[K]` did.
5. **Is a type parameter used only once?** Then it probably does nothing. Replace it with `unknown` or a concrete type.

## Exercises

1. Write `function createStack<T>()` that returns an object with `push(item: T)`, `pop(): T | undefined`, and `size(): number`.
2. Write `function tryParse<T>(text: string, parse: (raw: string) => T): Result<T>`, returning a failure if `parse` throws. Use the `Result`, `ok` and `err` helpers above.
3. Extend the event emitter idea: write `once` so that a handler runs for only one emission. (Hint: wrap the handler in a function that removes itself, or track a flag.)

## Solutions

1. 

```ts
function createStack<T>() {
  const items: T[] = [];
  return {
    push(item: T): void {
      items.push(item);
    },
    pop(): T | undefined {
      return items.pop();
    },
    size(): number {
      return items.length;
    },
  };
}

const stack = createStack<string>();
stack.push("a");
stack.push("b");

console.log(stack.pop(), stack.pop(), stack.pop(), stack.size());
```

```output
b a undefined 0
```

2. 

```ts
type Ok<T> = { ok: true; value: T };
type Err<E> = { ok: false; error: E };
type Result<T, E = string> = Ok<T> | Err<E>;

function tryParse<T>(text: string, parse: (raw: string) => T): Result<T> {
  try {
    return { ok: true, value: parse(text) };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "unknown error" };
  }
}

function parseWholeNumber(raw: string): number {
  const n = Number(raw);
  if (!Number.isInteger(n)) {
    throw new Error(`"${raw}" is not a whole number`);
  }
  return n;
}

console.log(tryParse("42", parseWholeNumber));
console.log(tryParse("4.5", parseWholeNumber));
```

```output
{ ok: true, value: 42 }
{ ok: false, error: '"4.5" is not a whole number' }
```

3. Register a wrapper that removes itself after it runs once. This version adds `off` and `once` to the emitter:

```ts
function createEmitter<E extends object>() {
  const handlers: { [K in keyof E]?: ((payload: E[K]) => void)[] } = {};

  function on<K extends keyof E>(event: K, handler: (payload: E[K]) => void): void {
    const list = handlers[event] ?? [];
    list.push(handler);
    handlers[event] = list;
  }

  function off<K extends keyof E>(event: K, handler: (payload: E[K]) => void): void {
    handlers[event] = (handlers[event] ?? []).filter((h) => h !== handler);
  }

  function once<K extends keyof E>(event: K, handler: (payload: E[K]) => void): void {
    const wrapper = (payload: E[K]): void => {
      off(event, wrapper);
      handler(payload);
    };
    on(event, wrapper);
  }

  function emit<K extends keyof E>(event: K, payload: E[K]): void {
    for (const handler of [...(handlers[event] ?? [])]) {
      handler(payload);
    }
  }

  return { on, off, once, emit };
}

interface Events {
  ping: { n: number };
}

const bus = createEmitter<Events>();

bus.once("ping", (p) => console.log("once:", p.n));
bus.on("ping", (p) => console.log("always:", p.n));

bus.emit("ping", { n: 1 });
bus.emit("ping", { n: 2 });
```

```output
once: 1
always: 1
always: 2
```

`emit` loops over a copy of the handler list (`[...]`), so removing a handler during an emission cannot disturb the loop.
