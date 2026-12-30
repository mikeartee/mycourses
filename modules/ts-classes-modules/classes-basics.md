# Classes

An object groups data. A **class** is a blueprint for making many objects that share the same data shape and the same behaviour. If you are building a library, a bank, or a game, you will often have many things of the same kind: many books, many accounts, many players. A class describes what each of them looks like and what they can do.

## A first class

```ts
class Book {
  title: string;
  pages: number;

  constructor(title: string, pages: number) {
    this.title = title;
    this.pages = pages;
  }

  describe(): string {
    return `${this.title} (${this.pages} pages)`;
  }
}

const emma = new Book("Emma", 474);
const dune = new Book("Dune", 412);

console.log(emma.describe());
console.log(dune.describe());
```

```output
Emma (474 pages)
Dune (412 pages)
```

Walk through the pieces:

- **`class Book { ... }`** defines the blueprint.
- **Fields** (`title`, `pages`) declare what data each book holds, with types.
- **`constructor`** is a special method that runs when you create a book with `new`. Its job is to set up the fields. Inside a class, **`this`** means "the object being worked on".
- **Methods** (`describe`) are functions that belong to the class.
- **`new Book(...)`** creates an **instance**, one particular book.

Each instance has its own copy of the fields, but all instances share the methods.

## Parameter properties are not allowed in this setup

Many TypeScript tutorials shorten constructors with a feature called **parameter properties**, where a modifier on a constructor parameter declares and fills a field at the same time. Your `erasableSyntaxOnly` setting rejects it, because it produces runtime code that Node's type stripping cannot create:

```ts error
class Book {
  constructor(public title: string) {}
}
```

```text
This syntax is not allowed when 'erasableSyntaxOnly' is enabled.
```

Write the fields out explicitly instead, as in the first example. It is slightly longer, but clear and equivalent:

```ts
class Book {
  title: string;

  constructor(title: string) {
    this.title = title;
  }
}

function printTitle(book: Book): string {
  return book.title;
}

console.log(printTitle(new Book("Emma")));
```

```output
Emma
```

Declaring a class also creates a type with the same name. Here `Book` is used as the type of the parameter `book`.

## Fields with default values

A field can be given a starting value right where it is declared:

```ts
class Counter {
  count = 0;

  increment(): void {
    this.count++;
  }
}

const c = new Counter();
c.increment();
c.increment();

console.log(c.count);
```

```output
2
```

TypeScript infers `count` is a `number` from the starting value.

## Strict property initialisation

With `strict` on, the checker makes sure every field gets a value in the constructor, so you never read a field that was never set:

```ts error
class User {
  name: string;
  email: string;

  constructor(name: string) {
    this.name = name;
  }
}
```

```text
Property 'email' has no initializer and is not definitely assigned in the constructor.
```

Fix it by assigning in the constructor, giving a default, or making the field optional with `email?: string`.

## Access modifiers: `public`, `private`, `protected`

By default everything in a class is `public`, meaning anyone can read and change it. Mark things `private` to hide them from outside code, so that you control how they change:

```ts
class BankAccount {
  private balance = 0;
  readonly owner: string;

  constructor(owner: string) {
    this.owner = owner;
  }

  deposit(amount: number): void {
    if (amount <= 0) {
      throw new Error("Deposit must be positive");
    }
    this.balance += amount;
  }

  getBalance(): number {
    return this.balance;
  }
}

const account = new BankAccount("Hemi");
account.deposit(100);

console.log(account.owner, account.getBalance());
```

```output
Hemi 100
```

Outside the class, the checker blocks any attempt to touch the private field or change a `readonly` one:

```ts error
class BankAccount {
  private balance = 0;
  readonly owner = "Hemi";
}

const account = new BankAccount();
account.balance = 1000000;
```

```text
Property 'balance' is private and only accessible within class 'BankAccount'.
```

The modifiers mean:

| Modifier | Who can use it |
| --- | --- |
| `public` (the default) | anyone |
| `private` | only code inside this class |
| `protected` | this class and classes that extend it (next lesson) |
| `readonly` | can be set in the declaration or constructor, then never changed |

The reason for hiding data is that the class can then guarantee its own rules. Because `balance` cannot be set directly, nobody can put the account into an impossible state. Every change goes through `deposit`, which checks the amount.

A caution: TypeScript's `private` is enforced **only by the checker**. At runtime the field is an ordinary property, and JavaScript code could still reach it.

## `#private`: privacy at runtime

JavaScript has its own privacy feature: a field whose name starts with `#` is truly hidden, even at runtime:

```ts
class Secret {
  #code: string;

  constructor(code: string) {
    this.#code = code;
  }

  matches(guess: string): boolean {
    return guess === this.#code;
  }
}

const s = new Secret("1234");

console.log(s.matches("0000"));
console.log(s.matches("1234"));
console.log(Object.keys(s));
```

```output
false
true
[]
```

Use `#field` when you need real privacy. Use `private` when checker-level privacy is enough.

## Getters and setters

A **getter** looks like a property when you read it, but runs code. A **setter** runs code when you assign to it:

```ts
class Temperature {
  private celsius = 0;

  get fahrenheit(): number {
    return (this.celsius * 9) / 5 + 32;
  }

  set fahrenheit(value: number) {
    this.celsius = ((value - 32) * 5) / 9;
  }

  get inCelsius(): number {
    return this.celsius;
  }
}

const t = new Temperature();
t.fahrenheit = 212;

console.log(t.inCelsius);
console.log(t.fahrenheit);
```

```output
100
212
```

A getter without a setter is read-only from the outside. They are good for values calculated from other fields, so that they can never be out of date.

## Static members

A **static** member belongs to the class itself, not to each instance:

```ts
class IdGenerator {
  private static next = 1;

  static create(): number {
    return IdGenerator.next++;
  }
}

console.log(IdGenerator.create());
console.log(IdGenerator.create());
console.log(IdGenerator.create());
```

```output
1
2
3
```

You call it on the class, `IdGenerator.create()`, without making an instance. Static members suit helpers and shared counters.

## `this` and methods passed around

A method uses `this` to find the object it belongs to. That link is lost if you detach the method and call it separately:

```ts
class Greeter {
  name = "Aroha";

  greet(): string {
    return `Hello from ${this.name}`;
  }
}

const g = new Greeter();
console.log(g.greet());

const detached = g.greet;

try {
  console.log(detached());
} catch (error) {
  console.log("lost this:", error instanceof TypeError);
}
```

```output
Hello from Aroha
lost this: true
```

Passing `g.greet` as a callback would have the same problem. Two clean fixes are to wrap the call in an arrow function, `() => g.greet()`, or to define the method as an arrow-function field, which captures `this` permanently:

```ts
class Greeter {
  name = "Aroha";

  greet = (): string => `Hello from ${this.name}`;
}

const g = new Greeter();
const detached = g.greet;

console.log(detached());
```

```output
Hello from Aroha
```

## Classes or plain objects and functions?

TypeScript supports both styles, and many excellent programs use no classes at all. A sensible guide:

- Use a **class** when you have many instances that carry **state** together with the **behaviour** that protects that state, such as an account, a connection, or a game piece.
- Use **plain objects** (with an `interface`) for data, and **functions** for operations on it, when there is no hidden state to protect.

## Exercises

1. Write a class `Rectangle` with `width` and `height` fields, a method `area()`, and a getter `isSquare`.
2. Write a class `Counter` with a private count, `increment()`, `reset()`, and `value()` methods.
3. Write a class `Playlist` with a private array of song titles, `add(title)`, `remove(title)`, and a getter `size`. `add` should ignore a title that is already present.
4. Why does `class Point { constructor(public x: number, public y: number) {} }` fail in this course's setup, and how do you fix it?

## Solutions

1. 

```ts
class Rectangle {
  width: number;
  height: number;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
  }

  area(): number {
    return this.width * this.height;
  }

  get isSquare(): boolean {
    return this.width === this.height;
  }
}

console.log(new Rectangle(3, 4).area(), new Rectangle(5, 5).isSquare);
```

```output
12 true
```

2. 

```ts
class Counter {
  private count = 0;

  increment(): void {
    this.count++;
  }

  reset(): void {
    this.count = 0;
  }

  value(): number {
    return this.count;
  }
}

const c = new Counter();
c.increment();
c.increment();
console.log(c.value());
c.reset();
console.log(c.value());
```

```output
2
0
```

3. 

```ts
class Playlist {
  private songs: string[] = [];

  add(title: string): void {
    if (!this.songs.includes(title)) {
      this.songs.push(title);
    }
  }

  remove(title: string): void {
    this.songs = this.songs.filter((s) => s !== title);
  }

  get size(): number {
    return this.songs.length;
  }
}

const p = new Playlist();
p.add("Song A");
p.add("Song B");
p.add("Song A");
console.log(p.size);
p.remove("Song A");
console.log(p.size);
```

```output
2
1
```

4. Parameter properties (`public x` in the constructor) produce runtime code, so `erasableSyntaxOnly` rejects them. Declare the fields and assign them in the constructor:

```ts
class Point {
  x: number;
  y: number;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }
}

console.log(new Point(1, 2));
```

```output
Point { x: 1, y: 2 }
```
