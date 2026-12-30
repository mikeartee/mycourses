# Functions as Values: Callbacks and Closures

In this lesson, functions become something you pass around like numbers and strings. That one idea unlocks most of modern JavaScript and TypeScript.

## Passing a function to another function

A function that accepts another function as an argument is called a **higher-order function**. The function you pass in is called a **callback**:

```ts
function repeatAction(times: number, action: (round: number) => void): void {
  for (let i = 1; i <= times; i++) {
    action(i);
  }
}

repeatAction(3, (round) => {
  console.log(`Round ${round}`);
});
```

```output
Round 1
Round 2
Round 3
```

The parameter `action` has the type `(round: number) => void`, meaning "a function that takes a number and returns nothing useful". Because of that, the arrow function `(round) => { ... }` does not need its own annotation: TypeScript works out that `round` is a `number` from where the function is used. This is called **contextual typing**.

## Naming a function type

For function types you use often, give the type a name with `type`:

```ts
type Predicate = (value: number) => boolean;

function countMatching(numbers: number[], test: Predicate): number {
  let count = 0;
  for (const n of numbers) {
    if (test(n)) {
      count++;
    }
  }
  return count;
}

const isPositive: Predicate = (n) => n > 0;

console.log(countMatching([3, -1, 4, -1, 5], isPositive));
console.log(countMatching([3, -1, 4, -1, 5], (n) => n > 3));
```

```output
3
2
```

`Predicate` is a **type alias**, a name for a type. A predicate is simply a function that answers a yes-or-no question about a value.

## Functions that return functions

A function can build and return another function:

```ts
function makeMultiplier(factor: number): (n: number) => number {
  return (n) => n * factor;
}

const double = makeMultiplier(2);
const triple = makeMultiplier(3);

console.log(double(10), triple(10));
```

```output
20 30
```

Notice something remarkable. After `makeMultiplier(2)` finishes, the variable `factor` should be gone. Yet `double` still knows that `factor` is `2`. That is a **closure**.

## Closures

A **closure** is a function that remembers the variables from the place where it was created, even after that place has finished running. Each closure keeps its own private copy:

```ts
function makeCounter(): () => number {
  let count = 0;
  return () => {
    count++;
    return count;
  };
}

const counterA = makeCounter();
const counterB = makeCounter();

console.log(counterA(), counterA(), counterA());
console.log(counterB());
```

```output
1 2 3
1
```

`count` is not accessible from outside, but `counterA` can still read and change it. Closures let you keep state private without needing anything more complicated. The two counters do not interfere, because each call to `makeCounter` made its own `count`.

## Built-in functions that take callbacks

Arrays come with many methods that accept callbacks. Learn these three well. They replace most hand-written loops:

```ts
const prices = [5, 12, 8, 20];

const doubled = prices.map((p) => p * 2);
const expensive = prices.filter((p) => p > 10);
const total = prices.reduce((sum, p) => sum + p, 0);

console.log(doubled);
console.log(expensive);
console.log(total);
```

```output
[ 10, 24, 16, 40 ]
[ 12, 20 ]
45
```

- **`map`** builds a new array by transforming each item.
- **`filter`** builds a new array containing only the items for which the callback returns `true`.
- **`reduce`** boils an array down to one value. The callback receives the running result (`sum`) and the current item (`p`), and `0` is the starting value.

None of them change the original array. Module 4 explores these in depth.

## Sorting with a comparison function

`sort` takes a callback that compares two items. It should return a negative number if the first should come before the second, a positive number if after, and zero if they are equal:

```ts
const scores = [40, 100, 1, 5, 25];

console.log([...scores].sort());
console.log([...scores].sort((a, b) => a - b));
console.log([...scores].sort((a, b) => b - a));
```

```output
[ 1, 100, 25, 40, 5 ]
[ 1, 5, 25, 40, 100 ]
[ 100, 40, 25, 5, 1 ]
```

Two lessons here. First, a plain `.sort()` with no callback sorts as **text**, so `100` comes before `25`. Always give numbers a comparison function. Second, `sort` **changes the array it is called on**. We wrote `[...scores]` to make a copy first, so the original stays intact.

## Callbacks that run later

Callbacks are also how you say "do this when something happens". `setTimeout` runs a function after a delay:

```ts
console.log("start");

setTimeout(() => {
  console.log("one second later");
}, 1000);

console.log("end");
```

```output
start
end
one second later
```

Notice the order. The program does not wait. It registers the callback, carries on to print `end`, and runs the callback when the time is up. Module 8 builds on this idea to explain asynchronous code.

## The `void` return type for callbacks

If a callback type says it returns `void`, you may still pass a function that returns something. The return value is simply ignored:

```ts
const names = ["Kai", "Lena"];
const collected: string[] = [];

names.forEach((n) => collected.push(n.toUpperCase()));

console.log(collected);
```

```output
[ 'KAI', 'LENA' ]
```

`push` returns the new length of the array, but `forEach` expects a `void` callback, so that value is discarded.

## Exercises

1. Write `function applyTwice(fn: (n: number) => number, value: number): number` that calls `fn` on `value` and then calls `fn` again on the result. Test it with a function that adds 3.
2. Write `function makeGreeter(greeting: string): (name: string) => string`. Use it to build `hello` and `goodbye` greeters.
3. Using `filter` and `map` on `const words = ["apple", "fig", "banana", "kiwi"];`, produce the upper-case versions of the words that are longer than 4 letters.
4. Using `reduce`, write a function `longest(words: string[]): string` that returns the longest word (use the empty string as the starting value).

## Solutions

1. 

```ts
function applyTwice(fn: (n: number) => number, value: number): number {
  return fn(fn(value));
}

console.log(applyTwice((n) => n + 3, 10));
```

```output
16
```

2. 

```ts
function makeGreeter(greeting: string): (name: string) => string {
  return (name) => `${greeting}, ${name}!`;
}

const hello = makeGreeter("Hello");
const goodbye = makeGreeter("Goodbye");

console.log(hello("Mere"));
console.log(goodbye("Mere"));
```

```output
Hello, Mere!
Goodbye, Mere!
```

3. 

```ts
const words = ["apple", "fig", "banana", "kiwi"];
const result = words.filter((w) => w.length > 4).map((w) => w.toUpperCase());

console.log(result);
```

```output
[ 'APPLE', 'BANANA' ]
```

4. 

```ts
function longest(words: string[]): string {
  return words.reduce((best, word) => (word.length > best.length ? word : best), "");
}

console.log(longest(["pear", "watermelon", "plum"]));
```

```output
watermelon
```
