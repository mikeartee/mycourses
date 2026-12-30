# Variables and Basic Types

A **variable** is a name attached to a value, so you can use the value again later. Almost every program is built from variables, so this lesson is the foundation for the rest of the course.

## Declaring variables with `const` and `let`

```ts
const bookTitle = "The Hobbit";
let pagesRead = 0;

pagesRead = 120;
console.log(bookTitle, pagesRead);
```

```output
The Hobbit 120
```

- **`const`** declares a name that cannot be pointed at a different value later. Use it by default.
- **`let`** declares a name you plan to reassign.

Trying to reassign a `const` is an error:

```ts error
const bookTitle = "The Hobbit";
bookTitle = "The Silmarillion";
```

```text
Cannot assign to 'bookTitle' because it is a constant.
```

You may also see `var` in older code. It behaves in confusing ways. **Do not use `var`.**

A good habit: start every variable as `const`, and change it to `let` only when the compiler tells you that you need to reassign it.

## The basic types

TypeScript calls the simplest kinds of value **primitive types**. The three you will use constantly:

| Type | Holds | Examples |
| --- | --- | --- |
| `string` | Text | `"hello"`, `'hi'`, `` `hi` `` |
| `number` | Any number, whole or decimal | `42`, `3.14`, `-7` |
| `boolean` | True or false | `true`, `false` |

```ts
const shopName: string = "Corner Books";
const bookCount: number = 1250;
const isOpen: boolean = true;

console.log(shopName, bookCount, isOpen);
```

```output
Corner Books 1250 true
```

The part after the colon, such as `: string`, is a **type annotation**. It tells TypeScript what kind of value the variable must always hold.

## Type inference: you often do not need to write the type

TypeScript can usually work out the type from the value you assign. This is called **type inference**.

```ts
const shopName = "Corner Books";
let bookCount = 1250;

bookCount = bookCount + 1;
console.log(shopName, bookCount);
```

```output
Corner Books 1251
```

Here no annotation was written, yet `bookCount` is known to be a `number`. If you then try to put text in it, you get an error:

```ts error
let bookCount = 1250;
bookCount = "lots";
```

Hover over `bookCount` in your editor to see the inferred type. **A good rule: let TypeScript infer the type when you assign a value right away, and write the annotation when you cannot, or when you want to state your intent clearly.**

```ts
let discountCode: string;
discountCode = "SPRING10";
console.log(discountCode);
```

```output
SPRING10
```

Here there is no starting value, so the annotation `: string` is needed. Without it TypeScript could not know what you intend to store.

## Literal types: `const` is more specific

When you declare a `const` with a simple value, its type is that exact value, not just the general type:

```ts
const answer = 42;
let guess = 42;

const exactly: 42 = answer;
console.log(exactly, guess);
```

```output
42 42
```

`answer` has the type `42` (only the number 42 is allowed), while `guess` has the wider type `number`. This is because a `const` can never change, so TypeScript can be more precise. Module 5 shows how powerful this idea becomes.

## Working with text

Strings can use single quotes, double quotes or backticks. Backticks create a **template literal**, which can embed values with `${...}`:

```ts
const customer = "Priya";
const items = 3;
const price = 4.5;

console.log(`${customer} bought ${items} items for ${items * price} dollars`);
```

```output
Priya bought 3 items for 13.5 dollars
```

Anything inside `${ }` is calculated and joined into the text. You can also join strings with `+`:

```ts
const first = "Sea";
const second = "weed";
console.log(first + second);
```

```output
Seaweed
```

## Working with numbers

TypeScript has one `number` type for both whole numbers and decimals. The usual arithmetic works:

```ts
console.log(7 + 2);
console.log(7 - 2);
console.log(7 * 2);
console.log(7 / 2);
console.log(7 % 2);
console.log(7 ** 2);
```

```output
9
5
14
3.5
1
49
```

`%` gives the remainder after division, and `**` raises to a power. Unlike some languages, `7 / 2` is `3.5`, not `3`.

**A famous gotcha.** Computers store decimals in binary, so some decimals cannot be stored exactly:

```ts
console.log(0.1 + 0.2);
console.log(0.1 + 0.2 === 0.3);
```

```output
0.30000000000000004
false
```

This happens in every language that uses standard floating-point numbers. For money, store whole cents (for example `1250` for $12.50) instead of decimal dollars, and only convert when you display the value.

## Converting between types

TypeScript will not silently convert text to a number for you. You do it explicitly:

```ts
const input = "42";
const asNumber = Number(input);
const backToText = String(asNumber + 1);

console.log(asNumber + 1, backToText);
```

```output
43 43
```

`Number(...)` turns text into a number, and `String(...)` turns a value into text. If the text is not a valid number, you get the special value `NaN` ("not a number"):

```ts
console.log(Number("hello"));
console.log(Number.isNaN(Number("hello")));
```

```output
NaN
true
```

## `null` and `undefined`

Two special values mean "no value":

- **`undefined`** means "nothing has been given a value here yet".
- **`null`** means "there is deliberately no value".

With `strict` on, which you set up in lesson 2, neither can be stored in a `string` or `number` variable by accident:

```ts error
const nickname: string = null;
```

If a value might be missing, you say so in the type. This is the first step towards **unions**, covered in module 5:

```ts
let nickname: string | undefined;
console.log(nickname);

nickname = "Sunny";
console.log(nickname);
```

```output
undefined
Sunny
```

`string | undefined` reads as "a string, or undefined". This simple idea removes a huge class of bugs, because the checker forces you to deal with the missing case.

## Checking a type while the program runs

The `typeof` operator tells you what kind of value you have at runtime:

```ts
console.log(typeof "hello");
console.log(typeof 42);
console.log(typeof true);
console.log(typeof undefined);
```

```output
string
number
boolean
undefined
```

Note that this is a **runtime** check. It is a JavaScript feature that TypeScript understands and builds on.

## Naming variables

- Use **camelCase**: `bookCount`, `isOpen`, `totalPrice`. Start lower case, and capitalise each new word.
- Make names describe the value. `price` beats `p`, and `isOpen` suggests a boolean.
- Names cannot start with a digit or contain spaces, and cannot be a reserved word such as `const`.

## Exercises

1. Declare a `const` named `temperature` with the value `21.5`, without writing the type. What type does TypeScript infer? Is it `number` or `21.5`?
2. Declare `let score` as a `number` with no starting value, then give it the value `10`.
3. Using a template literal and these three variables, print `Rosa is 34 and lives in Dunedin`: `name` (`"Rosa"`), `age` (`34`), `city` (`"Dunedin"`).
4. What does `Number("12px")` give? What does `Number("")` give? Run it and see.
5. Fix this code so it compiles: `const total: number = "100";`

## Solutions

1. The inferred type is `21.5`, the literal type, because it is a `const`. With `let` it would be `number`.
2. Use an annotation because there is no initial value:

```ts
let score: number;
score = 10;
console.log(score);
```

```output
10
```

3. 

```ts
const name = "Rosa";
const age = 34;
const city = "Dunedin";
console.log(`${name} is ${age} and lives in ${city}`);
```

```output
Rosa is 34 and lives in Dunedin
```

4. `Number("12px")` is `NaN`, because the text is not entirely a number. `Number("")` is `0`, which surprises many people. Always check what your conversion produced when the input comes from a person.
5. Either remove the quotes, or convert:

```ts
const total: number = Number("100");
console.log(total);
```

```output
100
```
