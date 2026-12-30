# Defining and Calling Functions

A **function** is a named, reusable piece of code. You give it some input, it does some work, and it can hand back a result. Functions are how you avoid writing the same code twice, and how you break a big problem into small pieces you can understand.

## Your first function

```ts
function greet(name: string): string {
  return `Hello, ${name}!`;
}

console.log(greet("Aroha"));
console.log(greet("Tom"));
```

```output
Hello, Aroha!
Hello, Tom!
```

Break it down:

- `function` is the keyword that starts a function declaration.
- `greet` is the name.
- `(name: string)` is the **parameter list**. A **parameter** is a variable that receives a value when the function is called. Here it must be a `string`.
- `: string` after the parentheses is the **return type**, the type of the value the function gives back.
- `return` sends a value back to the caller and ends the function.

Calling `greet("Aroha")` runs the function with `name` set to `"Aroha"`. The value you pass in, `"Aroha"`, is called an **argument**. People often mix the words up. Parameters are in the definition and arguments are in the call.

## Why parameter types are required

TypeScript can infer a lot, but it cannot guess what a parameter should be, because it has not seen how the function will be called. So with `strict` on, every parameter needs an annotation:

```ts error
function double(n) {
  return n * 2;
}
```

```text
Parameter 'n' implicitly has an 'any' type.
```

Writing the types is how a function documents itself: anyone reading `double(n: number): number` knows exactly what goes in and what comes out.

## Checking calls

TypeScript checks every call against the signature:

```ts error
function area(width: number, height: number): number {
  return width * height;
}

console.log(area(5));
console.log(area(5, "10"));
console.log(area(5, 10, 2));
```

```text
Expected 2 arguments, but got 1.
Argument of type 'string' is not assignable to parameter of type 'number'.
Expected 2 arguments, but got 3.
```

All three mistakes are found before the program runs. In plain JavaScript they would silently produce `NaN` or a wrong answer.

## Return types

You can leave off the return type and TypeScript will infer it from your `return` statements. For short functions that is fine. Writing the return type explicitly has two benefits. It documents your intent, and it makes the checker verify that every path through the function really does return the right thing:

```ts error
function sign(n: number): string {
  if (n > 0) {
    return "positive";
  } else if (n < 0) {
    return "negative";
  }
}
```

```text
Function lacks ending return statement and return type does not include 'undefined'.
```

When `n` is `0`, nothing is returned. The checker found the missing case. Here is the fix:

```ts
function sign(n: number): string {
  if (n > 0) {
    return "positive";
  } else if (n < 0) {
    return "negative";
  }
  return "zero";
}

console.log(sign(5), sign(-2), sign(0));
```

```output
positive negative zero
```

## Functions that return nothing: `void`

Some functions do something (such as printing) but give no result back. Their return type is `void`:

```ts
function logTotal(prices: number[]): void {
  let total = 0;
  for (const p of prices) {
    total += p;
  }
  console.log("Total:", total);
}

logTotal([4, 6, 10]);
```

```output
Total: 20
```

`prices: number[]` means "an array of numbers". Module 4 explains arrays in full.

## Arrow functions

JavaScript has a shorter way to write functions, called an **arrow function**. You will see it everywhere:

```ts
const square = (n: number): number => {
  return n * n;
};

const cube = (n: number): number => n * n * n;

console.log(square(4), cube(3));
```

```output
16 27
```

When the body is just one expression, you can drop the braces and the word `return`, as `cube` does. The expression's value is returned automatically.

A regular `function` declaration and an arrow function behave the same for most purposes. A declaration can be called before the line where it is written, while an arrow function stored in a `const` cannot. Use whichever reads better. A common convention is `function` declarations for named top-level functions and arrow functions for short inline ones.

## Functions are values

A function is a value like any other. You can store it in a variable, and the variable has a **function type** that you can write out:

```ts
const add: (a: number, b: number) => number = (a, b) => a + b;

console.log(add(2, 3));
```

```output
5
```

The type `(a: number, b: number) => number` reads "a function taking two numbers and returning a number". Because that type is already given, the parameters `a` and `b` in the arrow function need no annotation of their own. TypeScript fills them in from the context. The next lessons use this heavily.

## Small, focused functions

A good function does one thing and has a name that says what it is. Compare:

```ts
function isEven(n: number): boolean {
  return n % 2 === 0;
}

function sumOfEvens(numbers: number[]): number {
  let total = 0;
  for (const n of numbers) {
    if (isEven(n)) {
      total += n;
    }
  }
  return total;
}

console.log(sumOfEvens([1, 2, 3, 4, 5, 6]));
```

```output
12
```

`isEven` is tiny and reusable. `sumOfEvens` reads almost like English. When a function gets longer than a screen, look for a part you can pull out into its own function with its own name.

## Pure functions

A **pure function** depends only on its inputs, and changes nothing outside itself. The same inputs always give the same output. They are the easiest functions to understand and test:

```ts
function totalWithTax(price: number, rate: number): number {
  return price * (1 + rate);
}

console.log(totalWithTax(200, 0.25));
```

```output
250
```

A function that prints, reads files or changes a variable outside itself has a **side effect**. Side effects are necessary, because a program that does nothing visible is useless, but it helps to keep them in a few clearly named functions and keep the rest of your code pure.

## Exercises

1. Write `function fahrenheit(celsius: number): number` that converts Celsius to Fahrenheit using `celsius * 9 / 5 + 32`. What is `fahrenheit(100)`?
2. Write an arrow function `isAdult` that takes an `age: number` and returns a `boolean` that is true from 18 upwards.
3. Write `function initials(first: string, last: string): string` that returns, for example, `"A.T."` for `"Ada"` and `"Turing"`.
4. This function has a bug the checker will find. What is it, and how do you fix it?

```ts error
function describe(n: number): string {
  if (n > 0) return "positive";
}
```

## Solutions

1. 

```ts
function fahrenheit(celsius: number): number {
  return (celsius * 9) / 5 + 32;
}

console.log(fahrenheit(100));
```

```output
212
```

2. 

```ts
const isAdult = (age: number): boolean => age >= 18;

console.log(isAdult(17), isAdult(18));
```

```output
false true
```

3. 

```ts
function initials(first: string, last: string): string {
  return `${first.charAt(0)}.${last.charAt(0)}.`.toUpperCase();
}

console.log(initials("Ada", "Turing"));
```

```output
A.T.
```

4. When `n` is zero or negative the function returns nothing, but the declared return type is `string`. Add a final `return "not positive";` (or whatever fits) so every path returns a string.
