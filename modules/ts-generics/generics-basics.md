# Generics: Code That Works for Many Types

Imagine you want a function that returns the first item of an array. For an array of numbers it returns a number. For an array of strings it returns a string. How do you write one function that is correctly typed for both? That is the problem **generics** solve.

## The problem

You could write one function per type:

```ts
function firstNumber(items: number[]): number | undefined {
  return items[0];
}

function firstString(items: string[]): string | undefined {
  return items[0];
}

console.log(firstNumber([1, 2]), firstString(["a", "b"]));
```

```output
1 a
```

That is repetitive, and it never ends. You could use `any`, but then you lose all type information:

```ts
function firstAny(items: any[]): any {
  return items[0];
}

const n = firstAny([1, 2, 3]);
console.log(n.toUpperCase === undefined);
```

```output
true
```

`n` is really a number, but the checker believes it is `any` and would let you call `n.toUpperCase()`, which crashes at runtime.

## A generic function

A **type parameter** is a placeholder for a type, filled in when the function is used. By convention it is written `T` (for "type"). Declare it in angle brackets right after the function name:

```ts
function first<T>(items: T[]): T | undefined {
  return items[0];
}

const n = first([10, 20, 30]);
const s = first(["red", "green"]);
const nothing = first([]);

console.log(n, s, nothing);
```

```output
10 red undefined
```

Read the signature aloud: "`first` is a function over some type `T`. It takes an array of `T` and returns a `T` or `undefined`."

When you call `first([10, 20, 30])`, TypeScript **infers** that `T` is `number`, so the result is `number | undefined`. When you call it with strings, `T` becomes `string`. One function, fully typed for every case. The checker now protects you:

```ts error
function first<T>(items: T[]): T | undefined {
  return items[0];
}

const n = first([10, 20, 30]);
console.log(n.toUpperCase());
```

```text
Property 'toUpperCase' does not exist on type 'number'.
```

## You can give the type explicitly

Normally inference does the work, but you can pass the type yourself in angle brackets:

```ts
function first<T>(items: T[]): T | undefined {
  return items[0];
}

const x = first<string>(["a", "b"]);
const y = first<number>([]);

console.log(x, y);
```

```output
a undefined
```

This is useful when there is nothing to infer from, such as an empty array.

## More than one type parameter

Use several type parameters when several types vary independently:

```ts
function pair<A, B>(first: A, second: B): [A, B] {
  return [first, second];
}

const p = pair("age", 30);
console.log(p);
```

```output
[ 'age', 30 ]
```

Here `p` has the type `[string, number]`. Type parameters often have longer names when it helps readability, such as `TKey` and `TValue`, but single letters are common for simple cases.

## Generic functions you already know

You have used generics all along. `map` is a generic method: for an `Array<T>` it takes a callback from `T` to some new type `U`, and returns `U[]`. You can write a simplified version yourself:

```ts
function mapItems<T, U>(items: T[], transform: (item: T) => U): U[] {
  const result: U[] = [];
  for (const item of items) {
    result.push(transform(item));
  }
  return result;
}

const lengths = mapItems(["apple", "fig"], (word) => word.length);
const labels = mapItems([1, 2, 3], (n) => `#${n}`);

console.log(lengths, labels);
```

```output
[ 5, 3 ] [ '#1', '#2', '#3' ]
```

TypeScript works out `T` from the first argument (`string`) and `U` from what the callback returns (`number`), so `lengths` is a `number[]`. Notice that you never wrote a type at the call.

## Generic interfaces and type aliases

Types can take type parameters too. A `Box<T>` holds a value of any type:

```ts
interface Box<T> {
  value: T;
}

const numberBox: Box<number> = { value: 42 };
const textBox: Box<string> = { value: "hello" };

console.log(numberBox.value + 1);
console.log(textBox.value.toUpperCase());
```

```output
43
HELLO
```

You supply the type when you use it: `Box<number>`. You have already used built-in generic types. `Array<T>` is the same as `T[]`, and `Promise<T>` and `Map<K, V>` also take type parameters.

A generic type alias works the same way:

```ts
type Result<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

function parsePositive(text: string): Result<number> {
  const n = Number(text);
  if (Number.isNaN(n) || n <= 0) {
    return { ok: false, error: `"${text}" is not a positive number` };
  }
  return { ok: true, value: n };
}

const good = parsePositive("12");
const bad = parsePositive("-3");

if (good.ok) {
  console.log("parsed", good.value);
}
if (!bad.ok) {
  console.log("failed:", bad.error);
}
```

```output
parsed 12
failed: "-3" is not a positive number
```

`Result<T>` is a discriminated union from module 5, made reusable for any success type. Checking `good.ok` narrows the object, so `good.value` is available only on the success side. This pattern appears in many real programs.

## Default type parameters

A type parameter can have a default, used when you do not supply one:

```ts
interface ApiResponse<TData = string> {
  status: number;
  data: TData;
}

const a: ApiResponse = { status: 200, data: "ok" };
const b: ApiResponse<number[]> = { status: 200, data: [1, 2, 3] };

console.log(a.data, b.data);
```

```output
ok [ 1, 2, 3 ]
```

## A subtle point: generics and what the function can do

Inside a generic function, the checker knows **nothing** about `T` except that it is some type. So you cannot call methods on it:

```ts error
function shout<T>(value: T): string {
  return value.toUpperCase();
}
```

```text
Property 'toUpperCase' does not exist on type 'T'.
```

That is correct, because `T` could be a number, and numbers have no `toUpperCase`. The next lesson shows how to say "T must have at least these abilities", using **constraints**.

What you can do with an unconstrained `T` is move it around: store it, return it, put it in arrays and objects, and pass it to other functions:

```ts
function repeat<T>(value: T, times: number): T[] {
  const result: T[] = [];
  for (let i = 0; i < times; i++) {
    result.push(value);
  }
  return result;
}

console.log(repeat("ha", 3));
console.log(repeat(true, 2));
```

```output
[ 'ha', 'ha', 'ha' ]
[ true, true ]
```

## When not to use generics

Generics are for when a type **varies and the output depends on it**. A function that accepts only strings should say `string`. Do not add a type parameter that is used only once:

```ts
function logAll<T>(items: T[]): void {
  console.log(items.length);
}

function logAllSimpler(items: unknown[]): void {
  console.log(items.length);
}

logAll([1, 2, 3]);
logAllSimpler([1, 2, 3]);
```

```output
3
3
```

In `logAll`, `T` appears only in the parameter, and nothing depends on it, so the second version is simpler and does the same job. A useful test: **a type parameter should appear at least twice** (for example, in an input and in the output), otherwise it is probably not needed.

## Exercises

1. Write `function last<T>(items: T[]): T | undefined` that returns the last item.
2. Write `function swap<A, B>(pair: [A, B]): [B, A]`. What does `swap(["x", 1])` produce, and what is its type?
3. Define `interface Pair<K, V> { key: K; value: V }` and write a function `makePair` that builds one.
4. Write `function wrapInArray<T>(value: T): T[]` and explain why `wrapInArray(5)` is a `number[]`.

## Solutions

1. 

```ts
function last<T>(items: T[]): T | undefined {
  return items[items.length - 1];
}

console.log(last([1, 2, 3]), last([]));
```

```output
3 undefined
```

2. 

```ts
function swap<A, B>(pair: [A, B]): [B, A] {
  return [pair[1], pair[0]];
}

console.log(swap(["x", 1]));
```

```output
[ 1, 'x' ]
```

The type is `[number, string]`. TypeScript infers `A` as `string` and `B` as `number`.

3. 

```ts
interface Pair<K, V> {
  key: K;
  value: V;
}

function makePair<K, V>(key: K, value: V): Pair<K, V> {
  return { key, value };
}

console.log(makePair("id", 7));
```

```output
{ key: 'id', value: 7 }
```

4. 

```ts
function wrapInArray<T>(value: T): T[] {
  return [value];
}

console.log(wrapInArray(5));
```

```output
[ 5 ]
```

TypeScript infers `T` from the argument. The argument `5` is a number, so `T` is `number`, and the result is `number[]`.
