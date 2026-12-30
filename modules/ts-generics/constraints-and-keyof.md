# Constraints: Telling Generics What They Need

An unconstrained type parameter `T` can be anything, so you cannot do much with it. A **constraint** narrows what `T` is allowed to be, and in exchange lets you use the abilities that every allowed type has. You write one with `extends`.

## `extends`: "T must at least be this"

Here is a function that needs its argument to have a `length`:

```ts
function longest<T extends { length: number }>(a: T, b: T): T {
  return a.length >= b.length ? a : b;
}

console.log(longest("kiwi", "fig"));
console.log(longest([1, 2, 3], [4, 5]));
```

```output
kiwi
[ 1, 2, 3 ]
```

`T extends { length: number }` reads "T can be any type, as long as it has a numeric `length` property". Strings and arrays both qualify. The return type is `T`, so the function returns exactly the type you passed in: a `string` for strings and a `number[]` for number arrays. Anything without a `length` is rejected:

```ts error
function longest<T extends { length: number }>(a: T, b: T): T {
  return a.length >= b.length ? a : b;
}

longest(10, 20);
```

```text
Argument of type 'number' is not assignable to parameter of type '{ length: number; }'.
```

Notice that `extends` here does not mean "inherits from a class". In a type parameter it means "is assignable to".

## Constraining to your own types

Constrain to an interface you define:

```ts
interface HasId {
  id: number;
}

function findById<T extends HasId>(items: T[], id: number): T | undefined {
  return items.find((item) => item.id === id);
}

const users = [
  { id: 1, name: "Aroha" },
  { id: 2, name: "Ben" },
];

const user = findById(users, 2);
console.log(user?.name);
```

```output
Ben
```

The function only needs an `id`, but because it returns `T`, the caller gets back the **full** type, including `name`. If the function had been written to take `HasId[]` and return `HasId`, the `name` would have been lost. That is the power of constraints: they require the minimum and preserve the rest.

## `keyof` with generics: safe property access

Combine `keyof` (from module 5) with a constraint to write a function that reads a property by name, and is checked in both the key and the result:

```ts
function getProperty<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}

const car = { make: "Toyota", year: 2019, electric: false };

const make = getProperty(car, "make");
const year = getProperty(car, "year");

console.log(make.toUpperCase(), year + 1);
```

```output
TOYOTA 2020
```

Read the signature carefully:

- `T` is the type of the object.
- `K extends keyof T` means "K must be one of the property names of T".
- `T[K]` is the type of that property. So `getProperty(car, "make")` returns a `string`, and `getProperty(car, "year")` returns a `number`.

A wrong key is a compile-time error, and the message even suggests the fix:

```ts error
function getProperty<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}

const car = { make: "Toyota", year: 2019 };
getProperty(car, "colour");
```

```text
Argument of type '"colour"' is not assignable to parameter of type '"make" | "year"'.
```

## A practical example: grouping

Here is a generic function that groups items by a property. It combines everything so far:

```ts
function groupBy<T, K extends keyof T>(items: T[], key: K): Map<T[K], T[]> {
  const groups = new Map<T[K], T[]>();
  for (const item of items) {
    const groupKey = item[key];
    const existing = groups.get(groupKey);
    if (existing) {
      existing.push(item);
    } else {
      groups.set(groupKey, [item]);
    }
  }
  return groups;
}

const pets = [
  { name: "Rex", species: "dog" },
  { name: "Tia", species: "cat" },
  { name: "Bolt", species: "dog" },
];

const bySpecies = groupBy(pets, "species");

console.log(bySpecies.get("dog")?.map((p) => p.name));
console.log(bySpecies.get("cat")?.map((p) => p.name));
```

```output
[ 'Rex', 'Bolt' ]
[ 'Tia' ]
```

## Constraining one parameter by another

A type parameter can depend on an earlier one:

```ts
function pluck<T, K extends keyof T>(items: T[], key: K): T[K][] {
  return items.map((item) => item[key]);
}

const people = [
  { name: "Ira", age: 40 },
  { name: "Kai", age: 25 },
];

const ages = pluck(people, "age");
const names = pluck(people, "name");

console.log(ages, names);
console.log(ages[0] === undefined ? 0 : ages[0] + 1);
```

```output
[ 40, 25 ] [ 'Ira', 'Kai' ]
41
```

`ages` is a `number[]` and `names` a `string[]`, worked out automatically from the key.

## Constraints to a union

You can constrain `T` to a set of types. This is handy for numeric-like or text-like inputs:

```ts
function clamp<T extends number | bigint>(value: T, min: T, max: T): T {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

console.log(clamp(15, 0, 10));
console.log(clamp(-5n, 0n, 10n));
```

```output
10
0n
```

## Generic classes and interfaces with constraints

The same `extends` works in types:

```ts
interface Repository<T extends { id: number }> {
  add(item: T): void;
  get(id: number): T | undefined;
}

function createRepository<T extends { id: number }>(): Repository<T> {
  const items = new Map<number, T>();
  return {
    add(item) {
      items.set(item.id, item);
    },
    get(id) {
      return items.get(id);
    },
  };
}

const repo = createRepository<{ id: number; title: string }>();
repo.add({ id: 1, title: "First" });

console.log(repo.get(1)?.title);
console.log(repo.get(2));
```

```output
First
undefined
```

This is a small in-memory store. Notice how the same types connect `add` and `get` together, so what you put in is what you get out.

## Default and constrained together

```ts
interface Paginated<TItem extends object = Record<string, unknown>> {
  items: TItem[];
  page: number;
}

const generic: Paginated = { items: [{ any: "thing" }], page: 1 };
const typed: Paginated<{ id: number }> = { items: [{ id: 1 }], page: 1 };

console.log(generic.page, typed.items.length);
```

```output
1 1
```

## When a constraint is too strict or too loose

- **Too loose**: no constraint where you need one, giving "property does not exist on type T" errors.
- **Too strict**: constraining to a specific class or shape that excludes valid inputs. Constrain only to what the function actually uses.

A good habit is to constrain to the **smallest shape** your function needs, as `{ length: number }` and `{ id: number }` did above.

## Exercises

1. Write `function maxBy<T>(items: T[], score: (item: T) => number): T | undefined` that returns the item with the highest score.
2. Write `function sortBy<T, K extends keyof T>(items: T[], key: K): T[]` that returns a sorted copy. Use `<` and `>` to compare (this works for numbers and strings).
3. Write `function hasLength<T extends { length: number }>(value: T): boolean` that returns true when `value.length > 0`. Try it on a string, an array, and a number.
4. Explain why `function f<T>(x: T) { return x.length; }` is an error and how to fix it.

## Solutions

1. 

```ts
function maxBy<T>(items: T[], score: (item: T) => number): T | undefined {
  let best: T | undefined;
  let bestScore = -Infinity;
  for (const item of items) {
    const s = score(item);
    if (s > bestScore) {
      best = item;
      bestScore = s;
    }
  }
  return best;
}

console.log(maxBy(["fig", "banana", "kiwi"], (w) => w.length));
```

```output
banana
```

2. 

```ts
function sortBy<T, K extends keyof T>(items: T[], key: K): T[] {
  return items.toSorted((a, b) => {
    if (a[key] < b[key]) return -1;
    if (a[key] > b[key]) return 1;
    return 0;
  });
}

const rows = [
  { name: "Zed", age: 30 },
  { name: "Amy", age: 41 },
  { name: "Max", age: 22 },
];

console.log(sortBy(rows, "name").map((r) => r.name));
console.log(sortBy(rows, "age").map((r) => r.age));
```

```output
[ 'Amy', 'Max', 'Zed' ]
[ 22, 30, 41 ]
```

3. 

```ts
function hasLength<T extends { length: number }>(value: T): boolean {
  return value.length > 0;
}

console.log(hasLength("abc"), hasLength([]), hasLength([1]));
```

```output
true false true
```

Calling `hasLength(5)` is a compile error, because a number has no `length`.

4. `T` could be any type, including types with no `length`. Add a constraint: `function f<T extends { length: number }>(x: T) { return x.length; }`.
