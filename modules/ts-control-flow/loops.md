# Repeating Work with Loops

A **loop** runs the same block of code several times. Without loops, printing the numbers 1 to 100 would take 100 lines. With a loop it takes three.

## The `for` loop

The classic `for` loop has three parts inside the parentheses, separated by semicolons:

```ts
for (let i = 1; i <= 5; i++) {
  console.log("Round", i);
}
```

```output
Round 1
Round 2
Round 3
Round 4
Round 5
```

1. **Start**: `let i = 1` runs once before the loop begins.
2. **Condition**: `i <= 5` is checked before every round. When it becomes false, the loop ends.
3. **Update**: `i++` runs after every round. It is shorthand for `i = i + 1`.

`i` is the traditional name for a loop counter. Because it is declared with `let` inside the loop, it exists only inside the loop.

A common mistake is an update that never makes the condition false. That creates an **infinite loop**, which keeps running forever. If that happens, press `Ctrl + C` in the terminal to stop your program.

## Counting down and in steps

The update part can be anything:

```ts
for (let n = 10; n > 0; n -= 3) {
  console.log(n);
}
```

```output
10
7
4
1
```

`n -= 3` is shorthand for `n = n - 3`. The operators `+=`, `-=`, `*=` and `/=` all work the same way.

## Building up a result

Loops often **accumulate** a result in a variable declared before the loop:

```ts
let total = 0;

for (let i = 1; i <= 10; i++) {
  total += i;
}

console.log("Sum of 1 to 10:", total);
```

```output
Sum of 1 to 10: 55
```

The variable `total` is declared with `let` because it changes on every round.

## The `while` loop

A `while` loop keeps going as long as its condition is true. Use it when you do not know in advance how many rounds you need:

```ts
let balance = 100;
let years = 0;

while (balance < 200) {
  balance = balance * 1.1;
  years++;
}

console.log(`Doubled after ${years} years`);
```

```output
Doubled after 8 years
```

Here you cannot easily say "run this exactly N times", so `while` is the right tool. A `do...while` loop is the same, except it always runs at least once because it checks the condition at the end:

```ts
let attempts = 0;

do {
  attempts++;
  console.log("Attempt", attempts);
} while (attempts < 3);
```

```output
Attempt 1
Attempt 2
Attempt 3
```

## `for...of`: looping over a collection

Most of the time you want to visit every item in a list, not count numbers. `for...of` does that, and it is the loop you will use most:

```ts
const fruits = ["apple", "banana", "cherry"];

for (const fruit of fruits) {
  console.log(fruit.toUpperCase());
}
```

```output
APPLE
BANANA
CHERRY
```

The square brackets make an **array**, an ordered list of values. Module 4 covers arrays fully. Notice that `fruit` is declared with `const`, because a fresh variable is created on each round. TypeScript also knows each `fruit` is a `string`, so `.toUpperCase()` is allowed.

A string is a collection of characters, so you can loop over it too:

```ts
let vowels = 0;

for (const letter of "programming") {
  if ("aeiou".includes(letter)) {
    vowels++;
  }
}

console.log(vowels);
```

```output
3
```

## `break` and `continue`

- **`break`** ends the loop immediately.
- **`continue`** skips the rest of this round and moves on to the next.

```ts
for (let i = 1; i <= 10; i++) {
  if (i % 2 === 0) {
    continue;
  }
  if (i > 7) {
    break;
  }
  console.log(i);
}
```

```output
1
3
5
7
```

Even numbers are skipped by `continue`. When `i` reaches 9, `break` stops the loop.

## Looping over the keys of an object

`Object.entries()` gives you each key and value of an object as a pair. Combined with `for...of` it is a clean way to walk through an object:

```ts
const prices = { tea: 3.5, coffee: 4.2, juice: 5 };

for (const [item, price] of Object.entries(prices)) {
  console.log(`${item}: $${price.toFixed(2)}`);
}
```

```output
tea: $3.50
coffee: $4.20
juice: $5.00
```

The `[item, price]` in the loop head is called **destructuring**, which pulls the pair apart into two variables. Module 4 explains it properly. `toFixed(2)` formats a number with two decimal places.

You may also see `for...in`, which loops over the keys of an object. It has quirks, such as including inherited properties and always giving keys as strings, so prefer `Object.entries()`.

## Nested loops

A loop inside a loop runs the inner loop completely for every round of the outer one:

```ts
for (let row = 1; row <= 3; row++) {
  let line = "";
  for (let col = 1; col <= 3; col++) {
    line += row * col + " ";
  }
  console.log(line.trim());
}
```

```output
1 2 3
2 4 6
3 6 9
```

That prints a small multiplication table: three rows of three columns.

## Choosing a loop

| You want to... | Use |
| --- | --- |
| Visit every item in a list or every character in text | `for...of` |
| Repeat a known number of times | `for` |
| Repeat until something becomes true | `while` |
| Walk the keys and values of an object | `for...of` with `Object.entries()` |

## Exercises

1. Print the even numbers from 2 to 20.
2. Use a loop to calculate 6 factorial (6 × 5 × 4 × 3 × 2 × 1).
3. Given `const words = ["sun", "moon", "star"];`, print each word followed by its length, for example `sun: 3`.
4. Starting from `let n = 27;`, repeat these rules until `n` becomes 1, and count the steps: if `n` is even, halve it; otherwise multiply by 3 and add 1. Print the number of steps. (This is the famous Collatz sequence.)

## Solutions

1. 

```ts
for (let n = 2; n <= 20; n += 2) {
  console.log(n);
}
```

```output
2
4
6
8
10
12
14
16
18
20
```

2. 

```ts
let result = 1;

for (let n = 6; n >= 1; n--) {
  result *= n;
}

console.log(result);
```

```output
720
```

3. 

```ts
const words = ["sun", "moon", "star"];

for (const word of words) {
  console.log(`${word}: ${word.length}`);
}
```

```output
sun: 3
moon: 4
star: 4
```

4. 

```ts
let n = 27;
let steps = 0;

while (n !== 1) {
  n = n % 2 === 0 ? n / 2 : n * 3 + 1;
  steps++;
}

console.log(steps);
```

```output
111
```
