# Objects, Type Aliases and Interfaces

An array holds a list of similar things in order. An **object** holds a group of related facts, each with its own **name**. A book has a title, an author and a page count. A customer has a name, an email and a loyalty level. Objects are the main way to model real-world things in a program.

## Creating objects

An object is written between curly braces, as a list of `key: value` pairs, which are called **properties**:

```ts
const book = {
  title: "The Left Hand of Darkness",
  author: "Ursula K. Le Guin",
  pages: 304,
  inStock: true,
};

console.log(book.title);
console.log(book["pages"]);
console.log(book);
```

```output
The Left Hand of Darkness
304
{
  title: 'The Left Hand of Darkness',
  author: 'Ursula K. Le Guin',
  pages: 304,
  inStock: true
}
```

Read a property with a dot (`book.title`) or with square brackets and a string (`book["pages"]`). Use the dot form unless the property name is stored in a variable or contains unusual characters.

TypeScript infers the **shape** of the object from what you wrote: `title` is a `string`, `pages` is a `number`, and so on. The checker now knows exactly which properties exist, and catches typos:

```ts error
const book = { title: "Emma", pages: 474 };
console.log(book.titel);
```

```text
Property 'titel' does not exist on type '{ title: string; pages: number; }'. Did you mean 'title'?
```

## Changing and adding properties

You can change the value of a property, even on a `const` object, as long as the type matches:

```ts
const book = { title: "Emma", pages: 474 };

book.pages = 480;
console.log(book);
```

```output
{ title: 'Emma', pages: 480 }
```

You cannot add a property the type does not know about:

```ts error
const book = { title: "Emma", pages: 474 };
book.author = "Jane Austen";
```

```text
Property 'author' does not exist on type '{ title: string; pages: number; }'.
```

If you intend to add it later, describe it in a named type, as the next section shows.

## Naming a shape with `type` and `interface`

Writing the whole shape each time is clumsy. TypeScript lets you give a shape a name in two ways:

```ts
type Book = {
  title: string;
  author: string;
  pages: number;
};

interface Author {
  name: string;
  born: number;
}

const emma: Book = { title: "Emma", author: "Jane Austen", pages: 474 };
const austen: Author = { name: "Jane Austen", born: 1775 };

console.log(emma.title, austen.name);
```

```output
Emma Jane Austen
```

Now you can use `Book` and `Author` anywhere a type is expected, such as in function parameters:

```ts
interface Book {
  title: string;
  pages: number;
}

function describe(book: Book): string {
  return `${book.title} has ${book.pages} pages`;
}

console.log(describe({ title: "Emma", pages: 474 }));
```

```output
Emma has 474 pages
```

## `type` or `interface`?

For describing the shape of an object, the two are nearly the same, and either is fine. Here are the practical differences:

| | `interface` | `type` |
| --- | --- | --- |
| Describe an object shape | Yes | Yes |
| Extend another shape | `extends` | `&` (intersection) |
| Can name unions, tuples, function types | No | Yes |
| Can be reopened and added to later | Yes ("declaration merging") | No |

A simple rule: **use `interface` for object shapes that other things may extend or implement, and `type` for everything else**, such as unions and function types. Pick one convention for the object shapes in your project and stay consistent.

## Optional and read-only properties

A `?` marks a property that may be missing. `readonly` forbids changing it after creation:

```ts
interface Member {
  readonly id: number;
  name: string;
  phone?: string;
}

const m: Member = { id: 1, name: "Hana" };

m.name = "Hana K";
console.log(m);
console.log(m.phone ?? "no phone");
```

```output
{ id: 1, name: 'Hana K' }
no phone
```

```ts error
interface Member {
  readonly id: number;
  name: string;
}

const m: Member = { id: 1, name: "Hana" };
m.id = 2;
```

```text
Cannot assign to 'id' because it is a read-only property.
```

An optional property has the type `T | undefined`, so you must handle the missing case, just as with optional function parameters.

## Excess property checks

When you write an object literal directly where a type is expected, TypeScript complains about extra properties, since they are probably typos:

```ts error
interface Point {
  x: number;
  y: number;
}

const p: Point = { x: 1, y: 2, z: 3 };
```

```text
Object literal may only specify known properties, and 'z' does not exist in type 'Point'.
```

## Structural typing

Here is an idea that sets TypeScript apart from many languages. **A value fits a type if it has the required shape. Its name does not matter.** This is called **structural typing**, or "duck typing": if it has everything a duck needs, it is a duck.

```ts
interface Named {
  name: string;
}

function greet(thing: Named): string {
  return `Hello, ${thing.name}`;
}

const dog = { name: "Rex", breed: "Collie", age: 5 };

console.log(greet(dog));
```

```output
Hello, Rex
```

`dog` was never declared as a `Named`, and it has extra properties, but it has a `name` that is a `string`, so it is accepted. (The excess property check applies only to object literals written in place, not to existing variables.)

## Nested objects

Properties can themselves be objects or arrays:

```ts
interface Address {
  street: string;
  city: string;
}

interface Customer {
  name: string;
  address: Address;
  orders: number[];
}

const customer: Customer = {
  name: "Ruth",
  address: { street: "12 Rimu Road", city: "Napier" },
  orders: [101, 102],
};

console.log(customer.address.city);
console.log(customer.orders.length);
```

```output
Napier
2
```

Remember `?.` for chains where something may be missing. For example `customer.address?.city` when `address` is optional.

## Extending a shape

Build bigger shapes from smaller ones instead of repeating fields:

```ts
interface Animal {
  name: string;
}

interface Dog extends Animal {
  breed: string;
}

const rex: Dog = { name: "Rex", breed: "Collie" };

type Cat = Animal & { indoor: boolean };
const tia: Cat = { name: "Tia", indoor: true };

console.log(rex, tia);
```

```output
{ name: 'Rex', breed: 'Collie' } { name: 'Tia', indoor: true }
```

`interface Dog extends Animal` says "a Dog has everything an Animal has, plus a breed". The `&` form for type aliases is called an **intersection**. It means "both of these at once".

## Objects as dictionaries: index signatures

Sometimes you do not know the property names in advance, only the shape of the values. An **index signature** says "any string key is allowed, and its value has this type":

```ts
interface Stock {
  [item: string]: number;
}

const shelf: Stock = { apples: 12, pears: 4 };
shelf["plums"] = 30;

console.log(shelf);
console.log(shelf["kiwis"]);
```

```output
{ apples: 12, pears: 4, plums: 30 }
undefined
```

With `noUncheckedIndexedAccess`, `shelf["kiwis"]` has the honest type `number | undefined`. The next lessons show better tools for dictionaries: `Record` and `Map`.

## Methods in objects

An object property can hold a function. Such a function is called a **method**:

```ts
interface Counter {
  count: number;
  increment(): void;
}

const counter: Counter = {
  count: 0,
  increment() {
    this.count++;
  },
};

counter.increment();
counter.increment();
console.log(counter.count);
```

```output
2
```

Inside a method, `this` refers to the object the method was called on. Be careful: `this` depends on **how** a function is called, which is a deep topic. For your own code, prefer plain functions that take the object as a parameter.

## Exercises

1. Define an `interface Product` with `name` (string), `price` (number) and an optional `description` (string). Create two products, one with a description and one without.
2. Write `function total(items: Product[]): number` that adds up the prices.
3. Define `interface Employee extends Person`, where `Person` has `name` and `age`, and `Employee` adds `role`. Create one and print it.
4. Explain why this compiles, even though `Rex` has an extra `breed` property: `const rex = { name: "Rex", breed: "Collie" }; greet(rex);` when `greet` takes `{ name: string }`.

## Solutions

1. 

```ts
interface Product {
  name: string;
  price: number;
  description?: string;
}

const kettle: Product = { name: "Kettle", price: 45, description: "1.7 litre" };
const mug: Product = { name: "Mug", price: 8 };

console.log(kettle, mug);
```

```output
{ name: 'Kettle', price: 45, description: '1.7 litre' } { name: 'Mug', price: 8 }
```

2. 

```ts
interface Product {
  name: string;
  price: number;
}

function total(items: Product[]): number {
  let sum = 0;
  for (const item of items) {
    sum += item.price;
  }
  return sum;
}

console.log(total([{ name: "Kettle", price: 45 }, { name: "Mug", price: 8 }]));
```

```output
53
```

3. 

```ts
interface Person {
  name: string;
  age: number;
}

interface Employee extends Person {
  role: string;
}

const e: Employee = { name: "Tane", age: 41, role: "Engineer" };
console.log(e);
```

```output
{ name: 'Tane', age: 41, role: 'Engineer' }
```

4. TypeScript uses structural typing. `rex` has a `name` of type `string`, which is all `greet` requires. The excess property check only applies to object literals written directly in the call, not to a variable that already exists.
