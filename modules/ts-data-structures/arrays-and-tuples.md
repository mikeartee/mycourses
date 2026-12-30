# Arrays and Tuples

So far each variable has held one value. Real programs handle collections: a list of customers, the days of the week, the scores in a game. The basic tool for an ordered list is the **array**.

## Creating arrays

An array is an ordered list of values written between square brackets. Its type is the item type followed by `[]`:

```ts
const scores: number[] = [90, 72, 85];
const names: string[] = ["Ana", "Ben", "Cleo"];
const empty: string[] = [];

console.log(scores, names, empty);
```

```output
[ 90, 72, 85 ] [ 'Ana', 'Ben', 'Cleo' ] []
```

`number[]` reads "an array of numbers". There is an equivalent spelling, `Array<number>`, which you will see in other people's code. Both mean the same. TypeScript can also infer the type from the values, so `const scores = [90, 72, 85]` is already a `number[]`.

An empty array needs an annotation, because TypeScript has nothing to infer from. Without one, the type of `[]` is awkward.

## Reading items by position

Positions start at **0**. The first item is at position 0, and the last is at `length - 1`:

```ts
const fruits = ["apple", "banana", "cherry"];

console.log(fruits[0]);
console.log(fruits[2]);
console.log(fruits.length);
console.log(fruits.at(-1));
```

```output
apple
cherry
3
cherry
```

Because you turned on `noUncheckedIndexedAccess` in module 1, the type of `fruits[0]` is `string | undefined`. The array might be shorter than you think. This is honest, and it stops a whole family of crashes:

```ts error
const fruits = ["apple", "banana", "cherry"];
const first: string = fruits[0];
console.log(first.toUpperCase());
```

```text
Type 'string | undefined' is not assignable to type 'string'.
```

You have several ways to deal with it. Choose the one that fits:

```ts
const fruits = ["apple", "banana", "cherry"];

const first = fruits[0];
if (first !== undefined) {
  console.log(first.toUpperCase());
}

const second = fruits[1] ?? "no fruit";
console.log(second);

for (const fruit of fruits) {
  console.log(fruit.length);
}
```

```output
APPLE
banana
5
6
6
```

The `for...of` loop is the cleanest because it never asks for a position that might not exist, so every `fruit` is a plain `string`.

## Adding and removing items

```ts
const queue: string[] = ["Ana", "Ben"];

queue.push("Cleo");
console.log(queue);

const last = queue.pop();
console.log(last, queue);

queue.unshift("Zed");
console.log(queue);

const firstOut = queue.shift();
console.log(firstOut, queue);
```

```output
[ 'Ana', 'Ben', 'Cleo' ]
Cleo [ 'Ana', 'Ben' ]
[ 'Zed', 'Ana', 'Ben' ]
Zed [ 'Ana', 'Ben' ]
```

| Method | What it does | Returns |
| --- | --- | --- |
| `push(x)` | adds to the end | the new length |
| `pop()` | removes from the end | the removed item, or `undefined` |
| `unshift(x)` | adds to the start | the new length |
| `shift()` | removes from the start | the removed item, or `undefined` |

These methods **change the array in place**. This is called **mutation**, and it is worth being aware of, because other parts of your program that hold the same array will see the change. Note that `pop()` and `shift()` return `string | undefined`, because the array might be empty.

Notice `const queue` still allows `push`. `const` stops you pointing `queue` at a different array, but it does not stop you changing the contents of the array it points to.

## Searching an array

```ts
const numbers = [4, 8, 15, 16, 23, 42];

console.log(numbers.includes(15));
console.log(numbers.indexOf(16));
console.log(numbers.indexOf(99));
console.log(numbers.find((n) => n > 10));
console.log(numbers.findIndex((n) => n > 10));
console.log(numbers.some((n) => n > 40));
console.log(numbers.every((n) => n > 5));
```

```output
true
3
-1
15
2
true
false
```

- `includes` checks for a value and gives a `boolean`.
- `indexOf` gives a position, or `-1` if it is not there.
- `find` gives the first item that passes a test, or `undefined`. Its type is `number | undefined`.
- `some` asks whether **any** item passes the test, and `every` asks whether **all** items do.

## Slicing, joining and copying

```ts
const letters = ["a", "b", "c", "d", "e"];

console.log(letters.slice(1, 3));
console.log(letters.slice(-2));
console.log(letters.concat(["f"]));
console.log(letters.join("-"));
console.log(letters);
```

```output
[ 'b', 'c' ]
[ 'd', 'e' ]
[ 'a', 'b', 'c', 'd', 'e', 'f' ]
a-b-c-d-e
[ 'a', 'b', 'c', 'd', 'e' ]
```

`slice` and `concat` return **new** arrays and leave the original unchanged. That is the safer style.

## Arrays of arrays

An array can hold arrays. This is how you represent a grid or a table:

```ts
const grid: number[][] = [
  [1, 2, 3],
  [4, 5, 6],
];

console.log(grid[1]?.[2]);
console.log(grid.length, grid[0]?.length);
```

```output
6
2 3
```

`number[][]` means "an array of arrays of numbers". The `?.` is needed because `grid[1]` might be `undefined` as far as the checker knows.

## Read-only arrays

If a function should only look at an array and never change it, say so with `readonly`. The checker then prevents any accidental mutation:

```ts error
function firstTwo(items: readonly number[]): number[] {
  items.push(99);
  return items.slice(0, 2);
}
```

```text
Property 'push' does not exist on type 'readonly number[]'.
```

```ts
function firstTwo(items: readonly number[]): number[] {
  return items.slice(0, 2);
}

console.log(firstTwo([5, 6, 7]));
```

```output
[ 5, 6 ]
```

Prefer `readonly` for function parameters you only read. A normal `number[]` can always be passed where a `readonly number[]` is expected.

## Tuples: arrays with a fixed shape

A **tuple** is an array with a fixed length where **each position has its own type**:

```ts
const entry: [string, number] = ["Ana", 29];

const name = entry[0];
const age = entry[1];
console.log(name.toUpperCase(), age + 1);
```

```output
ANA 30
```

Here TypeScript knows that position 0 is a `string` and position 1 is a `number`, so no `undefined` check is needed. The checker also enforces the length:

```ts error
const entry: [string, number] = ["Ana", 29, true];
```

```text
Source has 3 element(s) but target allows only 2.
```

You can label the positions to make them self-documenting:

```ts
type Point = [x: number, y: number];

function distanceFromOrigin(p: Point): number {
  return Math.sqrt(p[0] ** 2 + p[1] ** 2);
}

console.log(distanceFromOrigin([3, 4]));
```

```output
5
```

Tuples suit small, fixed groupings, such as a coordinate or a key and value pair. When there are more than two or three fields, or when the meaning of each position is not obvious, use an object with named properties instead. Module 4's next lesson covers them.

## Optional and rest elements in tuples

Tuples can also have optional items and a rest item:

```ts
type Row = [id: number, label: string, note?: string];

const a: Row = [1, "First"];
const b: Row = [2, "Second", "important"];

console.log(a.length, b.length);
```

```output
2 3
```

## `as const`: freezing a literal

Adding `as const` after a value tells TypeScript to treat it as exact and read-only, giving a very precise type:

```ts
const directions = ["north", "east", "south", "west"] as const;

type Direction = (typeof directions)[number];

function turnRight(d: Direction): Direction {
  const index = directions.indexOf(d);
  return directions[(index + 1) % directions.length] ?? "north";
}

console.log(turnRight("north"));
console.log(turnRight("west"));
```

```output
east
north
```

`as const` made `directions` a read-only tuple of four exact strings. `(typeof directions)[number]` extracts a union of those exact strings as the type `Direction`. You will use this pattern again when unions arrive in module 5.

## Exercises

1. Create `const temps: number[] = [18, 21, 19, 25, 22];`. Print the highest, the lowest and the average.
2. Write `function lastItem(items: string[]): string | undefined` using `.at()`.
3. Write `function removeFirst(items: readonly string[]): string[]` that returns a new array without the first item, and does not change the original.
4. Define a tuple type for a date as `[year: number, month: number, day: number]` and write a function that formats it as `2026-03-07`, padding month and day to two digits.

## Solutions

1. 

```ts
const temps: number[] = [18, 21, 19, 25, 22];

console.log(Math.max(...temps));
console.log(Math.min(...temps));

let total = 0;
for (const t of temps) {
  total += t;
}
console.log(total / temps.length);
```

```output
25
18
21
```

2. 

```ts
function lastItem(items: string[]): string | undefined {
  return items.at(-1);
}

console.log(lastItem(["a", "b", "c"]));
console.log(lastItem([]));
```

```output
c
undefined
```

3. 

```ts
function removeFirst(items: readonly string[]): string[] {
  return items.slice(1);
}

const original = ["x", "y", "z"];
console.log(removeFirst(original));
console.log(original);
```

```output
[ 'y', 'z' ]
[ 'x', 'y', 'z' ]
```

4. 

```ts
type DateTuple = [year: number, month: number, day: number];

function formatDate(date: DateTuple): string {
  const [year, month, day] = date;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

console.log(formatDate([2026, 3, 7]));
```

```output
2026-03-07
```

The line `const [year, month, day] = date;` pulls the three parts of the tuple into separate variables. That is called destructuring, and the third lesson in this module explains it.
