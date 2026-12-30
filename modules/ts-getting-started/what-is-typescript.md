# What TypeScript Is and Why It's Worth Learning

A **program** is a list of instructions for a computer. You write those instructions in a **programming language**. JavaScript is the language that runs in every web browser and, through a tool called Node.js, on servers and your own computer too. It is one of the most widely used languages in the world.

**TypeScript** is JavaScript plus a **type system**. Almost any JavaScript program is also a TypeScript program, though the checker may point out problems in it. TypeScript adds a way to describe what kind of value each piece of your program holds, and a checker that uses those descriptions to find mistakes before you run anything.

## What a type is

A **type** is a label for a kind of value. The value `42` is a `number`. The value `"hello"` is a `string` (a piece of text). The value `true` is a `boolean` (yes or no).

Types matter because every kind of value supports different operations. You can multiply two numbers. You cannot sensibly multiply two pieces of text. A type system keeps track of this for you.

## The problem TypeScript solves

JavaScript checks nothing until your program is already running. Here is a small mistake that JavaScript allows:

```ts error
const price: number = 12;
const quantity: number = "3";
console.log(quantity + price);
```

The second line tries to store text where a number belongs. JavaScript would not complain about the equivalent code. When it reaches `"3" + 12` it quietly joins them into the text `"312"` instead of adding to `15`, and the bug surfaces later somewhere else. TypeScript reports an error on that line immediately, before the program runs:

```text
Type 'string' is not assignable to type 'number'.
```

You find the bug in your editor, in seconds, instead of finding it later in front of a user.

## Types are erased

The most important fact about TypeScript is this: **types exist only while you are writing and checking code. They are removed before the program runs.**

```ts
const greeting: string = "Hello, TypeScript";
console.log(greeting);
```

```output
Hello, TypeScript
```

When this runs, the `: string` part is gone. The computer only ever sees JavaScript. This has two consequences you will rely on throughout the course:

1. TypeScript has **no runtime cost**. Your program is exactly as fast as the same JavaScript.
2. TypeScript **cannot check data that arrives while the program is running**, such as text a user types or a response from a server. Module 8 shows how to handle that safely.

## Two moments in time

Keep these two moments separate in your head, because beginners often mix them up:

| Moment | What happens | Who is involved |
| --- | --- | --- |
| **Compile time** (or "check time") | Your code is read and checked, but nothing runs | The TypeScript compiler, `tsc`, or your editor |
| **Runtime** | Your program actually runs and does its job | Node.js (or a browser) |

A type error is a **compile-time** error. A crash while the program runs is a **runtime** error. TypeScript's purpose is to turn as many runtime errors as possible into compile-time errors.

## What TypeScript does not do

- It does not make your program correct. It catches one family of mistakes (using a value as something it is not), not logic errors such as calculating the wrong tax rate.
- It does not check data from outside your program unless you write code to do that.
- It does not replace testing.

## Why learn it

- **Fewer bugs reach users.** Misspelled names, missing cases and `undefined` surprises become red underlines in your editor.
- **Your editor becomes much smarter.** Autocomplete knows exactly which properties an object has, and renaming something updates every use.
- **Code explains itself.** A function signature such as `(price: number, quantity: number) => number` tells you how to use it without reading its body.
- **It is everywhere.** Large projects, front-end frameworks, servers and tools are written in it, and TypeScript skills transfer between all of them.

## A first taste

Do not worry about understanding every piece yet. Notice how little there is:

```ts
function describePet(name: string, age: number): string {
  return `${name} is ${age} years old`;
}

console.log(describePet("Biscuit", 4));
```

```output
Biscuit is 4 years old
```

The `: string` and `: number` after each name are **type annotations**. They say that `name` must be text, `age` must be a number, and the function gives back text. If you passed `describePet(4, "Biscuit")`, the checker would stop you.

## Exercises

1. In your own words, what is the difference between compile time and runtime?
2. A user types their age into a form, and your program receives it as text. Can TypeScript's types alone guarantee that it is a valid number? Why or why not?
3. True or false: TypeScript makes your program run slower, because it has to check types while the program runs.

## Solutions

1. Compile time is when code is read and checked without running. Runtime is when the program actually runs. Type errors appear at compile time.
2. No. Types are erased before the program runs, so TypeScript cannot inspect values that arrive while it runs. You must check such data in your own code.
3. False. The types are erased, so the running program is plain JavaScript with no checking cost.
