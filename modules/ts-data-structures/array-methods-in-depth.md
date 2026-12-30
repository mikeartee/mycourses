# Array Methods in Depth

Modern TypeScript code uses array methods far more than hand-written loops. Once you can read a chain such as `orders.filter(...).map(...).reduce(...)`, you can read most code written today. This lesson works through the methods that matter, using one realistic data set.

## The data

The examples in this lesson use a small list of books:

```ts
interface Book {
  title: string;
  author: string;
  year: number;
  pages: number;
  genre: "fantasy" | "science" | "history";
}

const books: Book[] = [
  { title: "Dune", author: "Herbert", year: 1965, pages: 412, genre: "fantasy" },
  { title: "Cosmos", author: "Sagan", year: 1980, pages: 365, genre: "science" },
  { title: "SPQR", author: "Beard", year: 2015, pages: 608, genre: "history" },
  { title: "Earthsea", author: "Le Guin", year: 1968, pages: 183, genre: "fantasy" },
  { title: "Contact", author: "Sagan", year: 1985, pages: 432, genre: "science" },
];

console.log(books.length);
```

```output
5
```

The type `"fantasy" | "science" | "history"` is a union of exact strings. Module 5 explains it. For now, read it as "one of these three values".

## `map`: transform every item

`map` returns a new array of the same length, where each item is the result of your callback:

```ts
const titles = ["Dune", "Cosmos"].map((t) => t.toUpperCase());
console.log(titles);

const pageCounts = [412, 365, 608].map((p) => `${p} pages`);
console.log(pageCounts);
```

```output
[ 'DUNE', 'COSMOS' ]
[ '412 pages', '365 pages', '608 pages' ]
```

Use `map` when you want "the same list, but each item turned into something else".

## `filter`: keep some items

`filter` returns a new array with only the items for which the callback returns `true`:

```ts
const years = [1965, 1980, 2015, 1968, 1985];

const modern = years.filter((y) => y >= 1980);
console.log(modern);
```

```output
[ 1980, 2015, 1985 ]
```

## `find` and `findLast`: get one item

`find` returns the first match, or `undefined`:

```ts
const years = [1965, 1980, 2015, 1968, 1985];

console.log(years.find((y) => y > 1970));
console.log(years.findLast((y) => y < 1970));
console.log(years.find((y) => y > 3000));
```

```output
1980
1968
undefined
```

Because the result might be `undefined`, the checker makes you handle that before using it. That is exactly right, since nothing might match.

## `reduce`: combine into one value

`reduce` walks through the array carrying a running result, called the **accumulator**. It takes a callback and a starting value:

```ts
const pages = [412, 365, 608, 183, 432];

const total = pages.reduce((sum, p) => sum + p, 0);
const longest = pages.reduce((max, p) => (p > max ? p : max), 0);

console.log(total, longest);
```

```output
2000 608
```

`reduce` can build any kind of result, including objects, for example counting how many items fall in each group:

```ts
const genres = ["fantasy", "science", "fantasy", "history", "science", "fantasy"];

const counts = genres.reduce<Record<string, number>>((acc, g) => {
  acc[g] = (acc[g] ?? 0) + 1;
  return acc;
}, {});

console.log(counts);
```

```output
{ fantasy: 3, science: 2, history: 1 }
```

The `<Record<string, number>>` tells TypeScript what type the accumulator has, because an empty `{}` gives it nothing to infer from. `Record<string, number>` means "an object with string keys and number values". The next lesson covers it.

If `reduce` feels hard to read, a simple `for...of` loop that builds the result is a perfectly good alternative.

## `some` and `every`: ask a yes-or-no question

```ts
const pages = [412, 365, 608, 183, 432];

console.log(pages.some((p) => p > 600));
console.log(pages.every((p) => p > 100));
console.log(pages.every((p) => p > 200));
```

```output
true
true
false
```

## `sort` and `toSorted`

`sort` changes the array in place. `toSorted` does the same job but returns a new array and leaves the original alone, so prefer it:

```ts
const nums = [30, 4, 100, 21];

const ascending = nums.toSorted((a, b) => a - b);
const descending = nums.toSorted((a, b) => b - a);

console.log(ascending);
console.log(descending);
console.log(nums);
```

```output
[ 4, 21, 30, 100 ]
[ 100, 30, 21, 4 ]
[ 30, 4, 100, 21 ]
```

To sort text, use `localeCompare`, which understands alphabet rules:

```ts
const names = ["Zoë", "Adam", "Émile", "bob"];

console.log(names.toSorted((a, b) => a.localeCompare(b)));
```

```output
[ 'Adam', 'bob', 'Émile', 'Zoë' ]
```

To sort objects, compare the property you care about:

```ts
const people = [
  { name: "Ira", age: 40 },
  { name: "Kai", age: 25 },
  { name: "Lea", age: 33 },
];

const byAge = people.toSorted((a, b) => a.age - b.age);

console.log(byAge.map((p) => p.name));
```

```output
[ 'Kai', 'Lea', 'Ira' ]
```

Similarly, `toReversed()` returns a reversed copy.

## `flat` and `flatMap`

`flat` flattens nested arrays by one level. `flatMap` maps and then flattens:

```ts
const nested = [[1, 2], [3], [4, 5]];

console.log(nested.flat());

const sentences = ["hello world", "good morning"];
console.log(sentences.flatMap((s) => s.split(" ")));
```

```output
[ 1, 2, 3, 4, 5 ]
[ 'hello', 'world', 'good', 'morning' ]
```

## `forEach`: do something for each item

`forEach` runs a callback on each item and returns nothing. Use it for side effects such as printing. For building a new list, use `map` or `filter`:

```ts
["a", "b"].forEach((letter, index) => {
  console.log(index, letter);
});
```

```output
0 a
1 b
```

The callback for `map`, `filter`, `forEach` and others also receives the **index** as its second argument, as shown above.

## Chaining methods

Because `map` and `filter` return arrays, you can chain them. Read the chain from left to right as a pipeline:

```ts
interface Book {
  title: string;
  author: string;
  year: number;
  pages: number;
}

const books: Book[] = [
  { title: "Dune", author: "Herbert", year: 1965, pages: 412 },
  { title: "Cosmos", author: "Sagan", year: 1980, pages: 365 },
  { title: "SPQR", author: "Beard", year: 2015, pages: 608 },
  { title: "Earthsea", author: "Le Guin", year: 1968, pages: 183 },
  { title: "Contact", author: "Sagan", year: 1985, pages: 432 },
];

const summary = books
  .filter((b) => b.pages > 300)
  .toSorted((a, b) => a.year - b.year)
  .map((b) => `${b.title} (${b.year})`);

console.log(summary);
```

```output
[ 'Dune (1965)', 'Cosmos (1980)', 'Contact (1985)', 'SPQR (2015)' ]
```

In words: keep the books over 300 pages, sort them by year, and describe each one. Each step is small and the whole chain is easy to follow.

## Removing duplicates with `Set`

A `Set` holds only unique values. Spread it back into an array to remove duplicates:

```ts
const authors = ["Sagan", "Herbert", "Sagan", "Beard", "Sagan"];

const unique = [...new Set(authors)];

console.log(unique);
```

```output
[ 'Sagan', 'Herbert', 'Beard' ]
```

## `splice`: change the middle of an array

`splice` removes and inserts items at a position, and **changes the array in place**. It is powerful but easy to get wrong:

```ts
const items = ["a", "b", "c", "d", "e"];

const removed = items.splice(1, 2);
console.log(removed, items);

items.splice(1, 0, "X", "Y");
console.log(items);
```

```output
[ 'b', 'c' ] [ 'a', 'd', 'e' ]
[ 'a', 'X', 'Y', 'd', 'e' ]
```

`splice(start, deleteCount, ...itemsToInsert)` removes `deleteCount` items from `start`, then inserts the extras. For non-mutating alternatives, combine `slice` with spread, or use `toSpliced`.

## Which method for which job?

| You want to... | Use |
| --- | --- |
| Transform every item | `map` |
| Keep only some items | `filter` |
| Find the first match | `find` |
| Check whether any / all match | `some` / `every` |
| Boil the list down to one value | `reduce` (or a loop) |
| Sort without changing the original | `toSorted` |
| Flatten nested lists | `flat`, `flatMap` |
| Remove duplicates | `[...new Set(list)]` |

## Exercises

Use this array for the exercises:

```ts
const orders = [
  { id: 1, customer: "Pita", total: 45 },
  { id: 2, customer: "Anna", total: 120 },
  { id: 3, customer: "Pita", total: 30 },
  { id: 4, customer: "Mele", total: 75 },
];
```

1. Create an array of just the totals.
2. Find the sum of all totals.
3. Find the first order over 100 (or `undefined`) and print its `customer`, handling the missing case.
4. Produce the unique customer names, sorted alphabetically.
5. Produce an array of strings like `"#2 Anna: $120"` for orders over 50.

## Solutions

```ts
const orders = [
  { id: 1, customer: "Pita", total: 45 },
  { id: 2, customer: "Anna", total: 120 },
  { id: 3, customer: "Pita", total: 30 },
  { id: 4, customer: "Mele", total: 75 },
];

const totals = orders.map((o) => o.total);
console.log(totals);

const sum = totals.reduce((acc, t) => acc + t, 0);
console.log(sum);

const big = orders.find((o) => o.total > 100);
console.log(big ? big.customer : "none");

const customers = [...new Set(orders.map((o) => o.customer))].toSorted();
console.log(customers);

const lines = orders.filter((o) => o.total > 50).map((o) => `#${o.id} ${o.customer}: $${o.total}`);
console.log(lines);
```

```output
[ 45, 120, 30, 75 ]
270
Anna
[ 'Anna', 'Mele', 'Pita' ]
[ '#2 Anna: $120', '#4 Mele: $75' ]
```
