# Dictionaries: Records, Maps and Sets

A very common job is looking something up by a key: a price by product name, a user by id, a word by its count. This lesson shows the tools TypeScript gives you for lookups, and how to choose between them.

## `Record`: an object used as a dictionary

`Record<K, V>` is a built-in type meaning "an object whose keys are of type `K` and whose values are of type `V`":

```ts
const prices: Record<string, number> = {
  tea: 3.5,
  coffee: 4.2,
};

prices["juice"] = 5;
prices.milk = 2.8;

console.log(prices);
console.log(prices["tea"]);
console.log(prices["water"]);
```

```output
{ tea: 3.5, coffee: 4.2, juice: 5, milk: 2.8 }
3.5
undefined
```

Because of `noUncheckedIndexedAccess`, `prices["tea"]` has the type `number | undefined`. A key might not be there, and the checker makes you decide what to do:

```ts
const prices: Record<string, number> = { tea: 3.5, coffee: 4.2 };

function priceOf(item: string): string {
  const price = prices[item];
  if (price === undefined) {
    return `${item}: not on the menu`;
  }
  return `${item}: $${price.toFixed(2)}`;
}

console.log(priceOf("tea"));
console.log(priceOf("water"));
```

```output
tea: $3.50
water: not on the menu
```

### Records with a fixed set of keys

When the set of keys is known and limited, give `Record` a **union of exact strings** as the key type. The checker then insists that every key is present, and rejects keys that do not belong:

```ts
type Day = "mon" | "tue" | "wed";

const openingHours: Record<Day, string> = {
  mon: "9-5",
  tue: "9-5",
  wed: "closed",
};

console.log(openingHours.wed);
```

```output
closed
```

```ts error
type Day = "mon" | "tue" | "wed";

const openingHours: Record<Day, string> = {
  mon: "9-5",
  tue: "9-5",
};
```

```text
Property 'wed' is missing in type '{ mon: string; tue: string; }' but required in type 'Record<Day, string>'.
```

This is a powerful safety net. Add a new day to the union, and the checker points to every record that now needs the new key.

## Listing keys, values and entries

```ts
const stock = { apples: 12, pears: 4, plums: 30 };

console.log(Object.keys(stock));
console.log(Object.values(stock));
console.log(Object.entries(stock));

for (const [fruit, count] of Object.entries(stock)) {
  console.log(`${fruit}: ${count}`);
}
```

```output
[ 'apples', 'pears', 'plums' ]
[ 12, 4, 30 ]
[ [ 'apples', 12 ], [ 'pears', 4 ], [ 'plums', 30 ] ]
apples: 12
pears: 4
plums: 30
```

`Object.fromEntries` goes the other way, building an object from pairs:

```ts
const pairs: [string, number][] = [
  ["a", 1],
  ["b", 2],
];

console.log(Object.fromEntries(pairs));
```

```output
{ a: 1, b: 2 }
```

### Checking whether a key exists

```ts
const stock: Record<string, number> = { apples: 12, pears: 0 };

console.log("apples" in stock);
console.log("kiwis" in stock);
console.log(stock["pears"] !== undefined);
```

```output
true
false
true
```

Notice that `pears` is present even though its value is `0`. That is why `stock["pears"] !== undefined` is the safe check, not a truthiness check such as `if (stock["pears"])`.

## `Map`: a dedicated dictionary

A **`Map`** is a built-in collection of key and value pairs. It is purpose-built for lookups, and it has advantages over a plain object:

- Keys can be **any type**, not only strings.
- It remembers the **insertion order**.
- It has a built-in `size`.
- It never clashes with names such as `toString` that every ordinary object already has.

```ts
const capitals = new Map<string, string>();

capitals.set("New Zealand", "Wellington");
capitals.set("Australia", "Canberra");
capitals.set("Fiji", "Suva");

console.log(capitals.get("Fiji"));
console.log(capitals.get("Chile"));
console.log(capitals.has("Australia"));
console.log(capitals.size);

capitals.delete("Fiji");
console.log(capitals.size);
```

```output
Suva
undefined
true
3
2
```

`new Map<string, string>()` says "keys are strings, values are strings". `get` returns `string | undefined`, because the key may be missing, and the checker keeps you honest.

You can start a map from an array of pairs, and loop over it with `for...of`:

```ts
const scores = new Map([
  ["Ana", 90],
  ["Ben", 72],
]);

for (const [name, score] of scores) {
  console.log(`${name} scored ${score}`);
}

console.log([...scores.keys()]);
console.log([...scores.values()]);
```

```output
Ana scored 90
Ben scored 72
[ 'Ana', 'Ben' ]
[ 90, 72 ]
```

### A practical example: counting

```ts
const words = ["the", "cat", "the", "mat", "the"];
const counts = new Map<string, number>();

for (const word of words) {
  counts.set(word, (counts.get(word) ?? 0) + 1);
}

console.log(counts);
console.log(counts.get("the"));
```

```output
Map(3) { 'the' => 3, 'cat' => 1, 'mat' => 1 }
3
```

### Keys that are not strings

A plain object turns every key into a string, but a `Map` keeps the real value:

```ts
const lookup = new Map<number, string>();

lookup.set(1, "one");
lookup.set(2, "two");

console.log(lookup.get(1));
```

```output
one
```

## `Set`: a collection of unique values

A **`Set`** stores each value at most once. Adding a duplicate does nothing:

```ts
const visited = new Set<string>();

visited.add("Napier");
visited.add("Taupō");
visited.add("Napier");

console.log(visited);
console.log(visited.size);
console.log(visited.has("Taupō"));
console.log(visited.has("Rotorua"));
```

```output
Set(2) { 'Napier', 'Taupō' }
2
true
false
```

A `Set` is the right tool for "have I seen this before?" questions, and `has` is fast even with a very large collection.

You can combine sets to find what two groups share:

```ts
const alice = new Set(["pizza", "sushi", "tacos"]);
const bob = new Set(["tacos", "ramen", "pizza"]);

const both = [...alice].filter((food) => bob.has(food));
const either = new Set([...alice, ...bob]);

console.log(both);
console.log([...either]);
```

```output
[ 'pizza', 'tacos' ]
[ 'pizza', 'sushi', 'tacos', 'ramen' ]
```

## Choosing between them

| You need... | Use |
| --- | --- |
| A fixed set of named fields describing one thing | an `interface` object |
| A lookup table with a fixed, known set of keys | `Record<"a" \| "b", V>` |
| A lookup table with unknown string keys, perhaps written once | `Record<string, V>` |
| A lookup that changes a lot, or keys that are not strings | `Map` |
| A collection of unique values, or a fast "have I seen it" check | `Set` |
| An ordered list that may repeat values | an array |

## JSON: turning data into text and back

Programs often need to save objects as text, or read them back, for example when sending data to another program or writing a file. The standard text format is **JSON**:

```ts
const user = { name: "Mere", age: 30, tags: ["admin", "staff"] };

const text = JSON.stringify(user);
console.log(text);
console.log(typeof text);

const back = JSON.parse(text);
console.log(back.name);
```

```output
{"name":"Mere","age":30,"tags":["admin","staff"]}
string
Mere
```

`JSON.stringify` makes text, and `JSON.parse` reads it back. Be aware of one important thing: `JSON.parse` returns the type `any`, meaning "TypeScript has no idea". That is because the text could contain anything. The checker therefore cannot protect you from bad data. Module 8 shows how to validate parsed data safely. Also note that `Map`, `Set` and `Date` values do not survive JSON in the way you might expect.

## Exercises

1. Create a `Record<string, number>` of three students and their scores. Write a function `scoreOf(name: string): number | undefined` that looks one up.
2. Write `function countLetters(word: string): Map<string, number>` that counts how many times each letter appears.
3. Given `const tags = ["a", "b", "a", "c", "b", "a"];`, print how many unique tags there are, and the unique tags in sorted order.
4. Define `type Size = "small" | "medium" | "large";` and a `Record<Size, number>` of prices. Try removing one key and read the error.

## Solutions

1. 

```ts
const scores: Record<string, number> = { Ana: 90, Ben: 72, Cleo: 85 };

function scoreOf(name: string): number | undefined {
  return scores[name];
}

console.log(scoreOf("Ben"));
console.log(scoreOf("Zed"));
```

```output
72
undefined
```

2. 

```ts
function countLetters(word: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const letter of word) {
    counts.set(letter, (counts.get(letter) ?? 0) + 1);
  }
  return counts;
}

console.log(countLetters("banana"));
```

```output
Map(3) { 'b' => 1, 'a' => 3, 'n' => 2 }
```

3. 

```ts
const tags = ["a", "b", "a", "c", "b", "a"];
const unique = [...new Set(tags)].toSorted();

console.log(unique.length);
console.log(unique);
```

```output
3
[ 'a', 'b', 'c' ]
```

4. 

```ts
type Size = "small" | "medium" | "large";

const prices: Record<Size, number> = {
  small: 4,
  medium: 6,
  large: 8,
};

console.log(prices.medium);
```

```output
6
```

If you delete the `large` line, the checker reports that property `'large'` is missing in the object.
