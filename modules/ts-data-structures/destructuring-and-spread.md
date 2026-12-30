# Destructuring and Spread

Two features make working with arrays and objects much more pleasant: **destructuring**, which pulls values out, and **spread**, which copies and combines them. You have already seen both briefly. This lesson explains them properly.

## Object destructuring

Instead of reading properties one at a time, you can pull several out in one line:

```ts
const user = { name: "Ngaio", age: 31, city: "Hamilton" };

const { name, city } = user;

console.log(name, city);
```

```output
Ngaio Hamilton
```

`const { name, city } = user;` declares two new variables, `name` and `city`, and fills them from the properties of the same names. The types come along for free: both are `string`.

### Renaming

If the property name clashes with another variable, or you want a clearer name, rename it with a colon:

```ts
const user = { name: "Ngaio", age: 31 };

const { name: fullName, age: years } = user;

console.log(fullName, years);
```

```output
Ngaio 31
```

The colon here means "take this property and call it that". It is not a type annotation. This is a common confusion, so remember that in a destructuring pattern, `a: b` renames `a` to `b`.

### Defaults

Give a default for properties that might be missing:

```ts
interface Settings {
  theme?: string;
  fontSize?: number;
}

function describe(settings: Settings): string {
  const { theme = "light", fontSize = 14 } = settings;
  return `${theme} theme, size ${fontSize}`;
}

console.log(describe({}));
console.log(describe({ theme: "dark" }));
```

```output
light theme, size 14
dark theme, size 14
```

### Nested destructuring

```ts
const order = {
  id: 77,
  customer: { name: "Ellie", address: { city: "Taupō" } },
};

const {
  customer: {
    address: { city },
  },
} = order;

console.log(city);
```

```output
Taupō
```

Deep patterns like this get hard to read quickly. One or two levels is fine. Beyond that, use ordinary dot access.

### In function parameters

You saw this in module 3. It makes functions that take an object much tidier:

```ts
interface Pet {
  name: string;
  species: string;
}

function introduce({ name, species }: Pet): string {
  return `${name} the ${species}`;
}

console.log(introduce({ name: "Mochi", species: "cat" }));
```

```output
Mochi the cat
```

## Array destructuring

Array destructuring works by **position**, not by name:

```ts
const colours = ["red", "green", "blue"];

const [first, second] = colours;

console.log(first, second);
```

```output
red green
```

With `noUncheckedIndexedAccess`, both `first` and `second` have the type `string | undefined`, because the array might be short. Use a default to make them plain strings:

```ts
const colours = ["red"];

const [first = "none", second = "none"] = colours;

console.log(first, second);
```

```output
red none
```

Tuples do not have this problem, because their length is fixed and known:

```ts
const point: [number, number] = [3, 4];
const [x, y] = point;

console.log(x + y);
```

```output
7
```

### Skipping items and collecting the rest

```ts
const scores = [95, 80, 72, 60, 41];

const [best, , third, ...others] = scores;

console.log(best, third, others);
```

```output
95 72 [ 60, 41 ]
```

An empty slot between commas skips an item. `...others` gathers everything left into a new array, much like a rest parameter.

### Swapping two variables

A classic use is swapping without a temporary variable:

```ts
let a = "left";
let b = "right";

[a, b] = [b, a];

console.log(a, b);
```

```output
right left
```

### Returning several values

Destructuring pairs well with functions that return a tuple:

```ts
function divmod(a: number, b: number): [number, number] {
  return [Math.floor(a / b), a % b];
}

const [quotient, remainder] = divmod(17, 5);
console.log(quotient, remainder);
```

```output
3 2
```

## Spread: copying and combining

The three dots (`...`) in an array or object **spread** its contents out into a new one.

### Spreading arrays

```ts
const front = [1, 2, 3];
const back = [4, 5];

const all = [...front, ...back];
const withExtra = [0, ...front, 99];
const copy = [...front];

console.log(all);
console.log(withExtra);
console.log(copy);
```

```output
[ 1, 2, 3, 4, 5 ]
[ 0, 1, 2, 3, 99 ]
[ 1, 2, 3 ]
```

Spreading creates a **new** array, so you can add items without changing the original, which is the safe, non-mutating style from the last lesson.

### Spreading objects

```ts
const defaults = { theme: "light", fontSize: 14, showHints: true };
const userChoices = { theme: "dark" };

const merged = { ...defaults, ...userChoices };

console.log(merged);
```

```output
{ theme: 'dark', fontSize: 14, showHints: true }
```

When two objects share a key, **the later one wins**, so `theme` is `"dark"`. This is how you apply overrides on top of defaults.

You can also make a modified copy of an object without changing the original:

```ts
const before = { id: 1, title: "Draft", published: false };
const after = { ...before, published: true };

console.log(before);
console.log(after);
```

```output
{ id: 1, title: 'Draft', published: false }
{ id: 1, title: 'Draft', published: true }
```

This "copy and change one field" pattern is used constantly in programs that avoid mutation.

### A warning: spread is shallow

Spread copies only the top level. Nested objects and arrays are still **shared** between the copy and the original:

```ts
const original = { name: "Kit", tags: ["a", "b"] };
const copy = { ...original };

copy.tags.push("c");

console.log(original.tags);
```

```output
[ 'a', 'b', 'c' ]
```

The copy's `tags` array is the very same array as the original's. To copy deeply, use `structuredClone`:

```ts
const original = { name: "Kit", tags: ["a", "b"] };
const deep = structuredClone(original);

deep.tags.push("c");

console.log(original.tags);
console.log(deep.tags);
```

```output
[ 'a', 'b' ]
[ 'a', 'b', 'c' ]
```

## Exercises

1. Given `const point = { x: 10, y: 20, z: 30 };`, use destructuring to create `x` and `z`, and print their sum.
2. Write a function `swap(pair: [string, string]): [string, string]` that returns the pair reversed, using array destructuring.
3. Given `const base = { a: 1, b: 2 };`, create a new object with `b` changed to `5` and a new property `c` set to `3`, without changing `base`.
4. Write `function firstAndRest(items: string[]): [string | undefined, string[]]` using destructuring with a rest element. Try it with `["a", "b", "c"]` and `[]`.

## Solutions

1. 

```ts
const point = { x: 10, y: 20, z: 30 };
const { x, z } = point;

console.log(x + z);
```

```output
40
```

2. 

```ts
function swap(pair: [string, string]): [string, string] {
  const [first, second] = pair;
  return [second, first];
}

console.log(swap(["left", "right"]));
```

```output
[ 'right', 'left' ]
```

3. 

```ts
const base = { a: 1, b: 2 };
const changed = { ...base, b: 5, c: 3 };

console.log(base);
console.log(changed);
```

```output
{ a: 1, b: 2 }
{ a: 1, b: 5, c: 3 }
```

4. 

```ts
function firstAndRest(items: string[]): [string | undefined, string[]] {
  const [first, ...rest] = items;
  return [first, rest];
}

console.log(firstAndRest(["a", "b", "c"]));
console.log(firstAndRest([]));
```

```output
[ 'a', [ 'b', 'c' ] ]
[ undefined, [] ]
```
