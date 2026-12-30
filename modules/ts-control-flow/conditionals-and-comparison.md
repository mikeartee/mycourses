# Making Decisions: Conditionals and Comparison

Programs become useful when they can choose between actions. In this lesson you will learn how to compare values, combine conditions, and run different code depending on the result.

## Comparison operators

A comparison produces a `boolean`: either `true` or `false`.

| Operator | Meaning |
| --- | --- |
| `===` | equal to |
| `!==` | not equal to |
| `<` `>` | less than, greater than |
| `<=` `>=` | less than or equal, greater than or equal |

```ts
const temperature = 18;

console.log(temperature > 20);
console.log(temperature <= 18);
console.log(temperature === 18);
console.log(temperature !== 18);
```

```output
false
true
true
false
```

**Always use `===` and `!==`, never `==` and `!=`.** The double-equals versions quietly convert types before comparing, which gives surprising answers such as `"5" == 5` being true. TypeScript will warn you when you compare values of different types with `===`:

```ts error
const age: number = 30;
console.log(age === "30");
```

```text
This comparison appears to be unintentional because the types 'number' and 'string' have no overlap.
```

## Logical operators

Combine booleans with three operators:

| Operator | Name | True when |
| --- | --- | --- |
| `&&` | and | both sides are true |
| `\|\|` | or | at least one side is true |
| `!` | not | flips true to false and false to true |

```ts
const hour: number = 14;
const isWeekday: boolean = true;

const isOpen = isWeekday && hour >= 9 && hour < 17;
const isClosed = !isOpen;
const isLunch = hour === 12 || hour === 13;

console.log(isOpen, isClosed, isLunch);
```

```output
true false false
```

Notice the annotations `: number` and `: boolean`. Without them, TypeScript would remember that `hour` is exactly `14` and would report `hour === 12` as pointless, because `14` can never equal `12`. That is TypeScript being helpful, but in real programs the value usually comes from somewhere else, such as user input or a function parameter, so it is not a fixed literal. The annotations here stand in for that.

## The `if` statement

An `if` runs a block of code only when its condition is true:

```ts
const temperature = 31;

if (temperature > 30) {
  console.log("It's hot. Drink water.");
}
```

```output
It's hot. Drink water.
```

Add `else` for the other case, and `else if` for extra cases. TypeScript checks them from top to bottom and runs the first one that matches:

```ts
const score = 72;

if (score >= 90) {
  console.log("Grade A");
} else if (score >= 75) {
  console.log("Grade B");
} else if (score >= 60) {
  console.log("Grade C");
} else {
  console.log("Not passed");
}
```

```output
Grade C
```

Order matters. If you put `score >= 60` first, every score of 90 would be graded C. Always check the most specific condition first.

## Blocks and scope

The curly braces `{ }` form a **block**. A variable declared with `const` or `let` inside a block exists only inside it. This is called **scope**:

```ts error
const total = 5;

if (total > 3) {
  const message = "big";
}

console.log(message);
```

```text
Cannot find name 'message'.
```

To use a value after the block, declare the variable before the `if`:

```ts
const total = 5;
let message = "small";

if (total > 3) {
  message = "big";
}

console.log(message);
```

```output
big
```

## The conditional (ternary) operator

For a simple choice between two values, `condition ? valueIfTrue : valueIfFalse` is shorter than an `if`:

```ts
const age = 16;
const ticket = age < 18 ? "child" : "adult";
console.log(ticket);
```

```output
child
```

Use it only for simple choices. A nested ternary is hard to read, so use `if` for anything bigger.

## `switch` for many exact values

When you are comparing one value against many exact options, `switch` is clearer than a long chain of `else if`:

```ts
const day: string = "sat";

switch (day) {
  case "sat":
  case "sun":
    console.log("Weekend");
    break;
  case "fri":
    console.log("Almost the weekend");
    break;
  default:
    console.log("Weekday");
}
```

```output
Weekend
```

Each `case` runs from its match until it reaches `break`. Two `case` lines with no code between them share one block, as `"sat"` and `"sun"` do above. If you forget `break`, execution "falls through" into the next case, which is a common bug. `default` runs when nothing else matched.

## Truthy and falsy

Anywhere a condition is expected, JavaScript will accept any value and treat it as true or false. These values are **falsy**, meaning they count as false:

`false`, `0`, `""` (empty string), `null`, `undefined`, `NaN`, and `0n`.

Everything else is **truthy**, including `"0"`, `"false"` and empty arrays.

```ts
const name = "";

if (name) {
  console.log("Hello, " + name);
} else {
  console.log("No name given");
}
```

```output
No name given
```

Be careful: `0` is a perfectly good number but it is falsy. Checking `if (count)` is wrong when `0` is a valid count. Be specific instead:

```ts
const count = 0;

if (count) {
  console.log("truthy path");
}

if (count === 0) {
  console.log("zero, explicitly checked");
}
```

```output
zero, explicitly checked
```

## Handling a value that might be missing

You can combine what you learned in the last lesson (`string | undefined`) with an `if`. This is the heart of TypeScript, so look closely:

```ts
function shout(text: string | undefined): string {
  if (text === undefined) {
    return "nothing to shout";
  }
  return text.toUpperCase() + "!";
}

console.log(shout("hello"));
console.log(shout(undefined));
```

```output
HELLO!
nothing to shout
```

Inside the `if`, the checker knows `text` is `undefined`. After the `if` returns, it knows `text` must be a `string`, so `.toUpperCase()` is allowed. Remove the `if` and the checker refuses:

```ts error
function shout(text: string | undefined): string {
  return text.toUpperCase() + "!";
}
```

```text
'text' is possibly 'undefined'.
```

This is called **narrowing**: your `if` narrows the type from `string | undefined` down to `string`. Module 5 covers it in depth.

## The nullish operators `??` and `?.`

Two small operators make missing values easy to handle:

- `a ?? b` gives `a`, unless `a` is `null` or `undefined`, in which case it gives `b`.
- `a?.b` reads `b` from `a`, but gives `undefined` instead of crashing if `a` is `null` or `undefined`.

```ts
const nickname: string | undefined = undefined;
const display = nickname ?? "Guest";
console.log(display);

function petName(pet: { name: string } | undefined): string | undefined {
  return pet?.name;
}

console.log(petName(undefined));
console.log(petName({ name: "Rex" }));
```

```output
Guest
undefined
Rex
```

Use `??` rather than `||` for defaults, because `||` also replaces valid values such as `0` and `""`:

```ts
const quantity = 0;
console.log(quantity || 10);
console.log(quantity ?? 10);
```

```output
10
0
```

## Exercises

1. Write code that stores a `number` called `age` and prints `"child"` under 13, `"teenager"` from 13 to 19, and `"adult"` for 20 or more.
2. Given `const year = 2024;`, print whether it is a leap year. A leap year is divisible by 4, except years divisible by 100 are not, unless they are also divisible by 400.
3. Rewrite `if (score >= 50) { result = "pass"; } else { result = "fail"; }` using a ternary.
4. What does `const speed = 0; console.log(speed || 50);` print, and what does `speed ?? 50` print? Explain the difference.

## Solutions

1. 

```ts
const age = 15;

if (age < 13) {
  console.log("child");
} else if (age < 20) {
  console.log("teenager");
} else {
  console.log("adult");
}
```

```output
teenager
```

2. 

```ts
const year = 2024;
const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
console.log(isLeap);
```

```output
true
```

3. 

```ts
const score = 64;
const result = score >= 50 ? "pass" : "fail";
console.log(result);
```

```output
pass
```

4. `speed || 50` prints `50`, because `0` is falsy and `||` replaces it. `speed ?? 50` prints `0`, because `??` only replaces `null` and `undefined`. Use `??` when `0` is a legitimate value.
