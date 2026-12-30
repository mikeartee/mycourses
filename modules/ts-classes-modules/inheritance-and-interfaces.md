# Inheritance, Abstract Classes and `implements`

Classes can build on one another, and they can promise to follow a shape. This lesson covers both, and ends with a piece of advice about when to avoid inheritance altogether.

## Inheritance with `extends`

A class can **extend** another, inheriting all its fields and methods, and then add or change some. The class being extended is the **base** (or parent) class. The new one is the **derived** (or child) class:

```ts
class Animal {
  name: string;

  constructor(name: string) {
    this.name = name;
  }

  describe(): string {
    return `${this.name} is an animal`;
  }
}

class Dog extends Animal {
  breed: string;

  constructor(name: string, breed: string) {
    super(name);
    this.breed = breed;
  }

  bark(): string {
    return `${this.name} says woof`;
  }
}

const rex = new Dog("Rex", "Collie");

console.log(rex.describe());
console.log(rex.bark());
console.log(rex instanceof Dog, rex instanceof Animal);
```

```output
Rex is an animal
Rex says woof
true true
```

Key points:

- `Dog extends Animal` means a `Dog` is an `Animal`, with everything an `Animal` has, plus a `breed` and `bark`.
- **`super(name)`** calls the base class's constructor. In a derived class's constructor you **must** call `super(...)` before using `this`.
- A `Dog` is accepted anywhere an `Animal` is expected, because it has everything an `Animal` has.

## Overriding methods

A derived class can replace a method from its base class. The `override` keyword marks the intent, and the checker verifies that the base class really does have a method of that name:

```ts
class Animal {
  speak(): string {
    return "...";
  }
}

class Cat extends Animal {
  override speak(): string {
    return "meow";
  }
}

class Cow extends Animal {
  override speak(): string {
    return `${super.speak()} moo`;
  }
}

console.log(new Animal().speak());
console.log(new Cat().speak());
console.log(new Cow().speak());
```

```output
...
meow
... moo
```

`super.speak()` calls the base version, so an override can extend the original rather than replace it. If you misspell the method name, `override` turns a silent bug into an error:

```ts error
class Animal {
  speak(): string {
    return "...";
  }
}

class Cat extends Animal {
  override speek(): string {
    return "meow";
  }
}
```

```text
This member cannot have an 'override' modifier because it is not declared in the base class 'Animal'.
```

## `protected`: share with subclasses only

In the last lesson, `private` meant "only this class". `protected` means "this class and anything that extends it":

```ts
class Account {
  protected balance = 0;

  deposit(amount: number): void {
    this.balance += amount;
  }
}

class SavingsAccount extends Account {
  addInterest(rate: number): void {
    this.balance += this.balance * rate;
  }

  report(): string {
    return `Balance: ${this.balance}`;
  }
}

const savings = new SavingsAccount();
savings.deposit(1000);
savings.addInterest(0.05);

console.log(savings.report());
```

```output
Balance: 1050
```

Outside the class family, `savings.balance` is an error.

## Abstract classes

Sometimes a base class is only an idea, never meant to be created directly, such as "Shape". An **abstract class** can declare methods without bodies that every derived class **must** fill in:

```ts
abstract class Shape {
  abstract area(): number;

  describe(): string {
    return `This shape has an area of ${this.area().toFixed(2)}`;
  }
}

class Circle extends Shape {
  radius: number;

  constructor(radius: number) {
    super();
    this.radius = radius;
  }

  area(): number {
    return Math.PI * this.radius ** 2;
  }
}

class Square extends Shape {
  side: number;

  constructor(side: number) {
    super();
    this.side = side;
  }

  area(): number {
    return this.side ** 2;
  }
}

const shapes: Shape[] = [new Circle(1), new Square(3)];

for (const shape of shapes) {
  console.log(shape.describe());
}
```

```output
This shape has an area of 3.14
This shape has an area of 9.00
```

The abstract `area()` is a promise: every concrete shape will have it, so the shared `describe()` can safely call it. The checker enforces both halves:

```ts error
abstract class Shape {
  abstract area(): number;
}

const s = new Shape();
```

```text
Cannot create an instance of an abstract class.
```

This is **polymorphism**: one piece of code (`shape.describe()`) works on many different kinds of object, each supplying its own behaviour.

## `implements`: promise to follow a shape

A class can promise to have a particular shape by **implementing** an interface. Unlike `extends`, this copies no code. It is only a check:

```ts
interface Printable {
  print(): string;
}

interface Resettable {
  reset(): void;
}

class Receipt implements Printable, Resettable {
  items: string[] = [];

  print(): string {
    return this.items.join(", ");
  }

  reset(): void {
    this.items = [];
  }
}

const r = new Receipt();
r.items.push("tea", "scone");

console.log(r.print());
r.reset();
console.log(r.print() === "");
```

```output
tea, scone
true
```

A class can implement **several** interfaces, but extend only **one** class. If the class is missing something the interface requires, the checker says so:

```ts error
interface Printable {
  print(): string;
}

class Report implements Printable {
  title = "Q1";
}
```

```text
Class 'Report' incorrectly implements interface 'Printable'.
```

Because of structural typing, a class does not even need to say `implements`, as any object with a `print` method already fits `Printable`. Writing `implements` documents your intent, and makes the checker flag mistakes **in the class itself**, instead of at some later point where the class is used.

## Programming to an interface

The most flexible code depends on **interfaces**, not on concrete classes:

```ts
interface Logger {
  log(message: string): void;
}

class ConsoleLogger implements Logger {
  log(message: string): void {
    console.log(`[console] ${message}`);
  }
}

class MemoryLogger implements Logger {
  lines: string[] = [];

  log(message: string): void {
    this.lines.push(message);
  }
}

function runTask(logger: Logger): void {
  logger.log("task started");
  logger.log("task finished");
}

runTask(new ConsoleLogger());

const memory = new MemoryLogger();
runTask(memory);
console.log(memory.lines);
```

```output
[console] task started
[console] task finished
[ 'task started', 'task finished' ]
```

`runTask` knows nothing about consoles or memory. It only knows `Logger`. You can swap the real one for a fake one when testing, without changing `runTask`.

## Composition over inheritance

Inheritance is powerful, and easy to overuse. Deep chains such as `Animal → Mammal → Dog → Puppy` are rigid: a change to the base class ripples through every descendant, and you can inherit from only one class. A widely shared piece of advice is to **prefer composition**, which means building a class out of smaller parts it **has**, rather than a parent it **is**:

```ts
class Engine {
  start(): string {
    return "engine running";
  }
}

class Radio {
  play(): string {
    return "music playing";
  }
}

class Car {
  private engine = new Engine();
  private radio = new Radio();

  drive(): string {
    return `${this.engine.start()}, ${this.radio.play()}`;
  }
}

console.log(new Car().drive());
```

```output
engine running, music playing
```

A `Car` **has** an `Engine` and a `Radio`. This is simpler to change than a family tree. A good rule of thumb: use inheritance only for a true "is a" relationship with shared behaviour, and keep hierarchies shallow, one or two levels at most.

## Class types versus instances

Two small facts that confuse people. A class name is both a **value** (the constructor, which you can call with `new`) and a **type** (the instance shape). To accept a class itself as an argument, describe it with a **constructor type**:

```ts
class Box {
  readonly size: number;

  constructor(size: number) {
    this.size = size;
  }
}

function makeTwo(maker: new (size: number) => Box): Box[] {
  return [new maker(1), new maker(2)];
}

const boxes = makeTwo(Box);

console.log(boxes.map((b) => b.size));
```

```output
[ 1, 2 ]
```

The type `new (size: number) => Box` means "something you can call with `new` that takes a number and produces a `Box`". That is how you accept a class as an argument.

## Exercises

1. Create an abstract class `Employee` with a `name`, an abstract method `monthlyPay(): number`, and a method `summary()` that uses it. Add `Salaried` (annual salary divided by 12) and `Hourly` (rate times hours) subclasses.
2. Write an interface `Comparable<T>` with a method `compareTo(other: T): number`, and a class `Version` that implements it for version numbers like `1.4`.
3. Take a class hierarchy `Vehicle → Car` and describe, in a sentence, how you would restructure it with composition.
4. Why does `new Shape()` fail for an abstract class, and what does it protect you from?

## Solutions

1. 

```ts
abstract class Employee {
  name: string;

  constructor(name: string) {
    this.name = name;
  }

  abstract monthlyPay(): number;

  summary(): string {
    return `${this.name} earns $${this.monthlyPay().toFixed(2)} a month`;
  }
}

class Salaried extends Employee {
  annual: number;

  constructor(name: string, annual: number) {
    super(name);
    this.annual = annual;
  }

  monthlyPay(): number {
    return this.annual / 12;
  }
}

class Hourly extends Employee {
  rate: number;
  hours: number;

  constructor(name: string, rate: number, hours: number) {
    super(name);
    this.rate = rate;
    this.hours = hours;
  }

  monthlyPay(): number {
    return this.rate * this.hours;
  }
}

console.log(new Salaried("Ana", 60000).summary());
console.log(new Hourly("Ben", 30, 100).summary());
```

```output
Ana earns $5000.00 a month
Ben earns $3000.00 a month
```

2. 

```ts
interface Comparable<T> {
  compareTo(other: T): number;
}

class Version implements Comparable<Version> {
  major: number;
  minor: number;

  constructor(major: number, minor: number) {
    this.major = major;
    this.minor = minor;
  }

  compareTo(other: Version): number {
    return this.major !== other.major ? this.major - other.major : this.minor - other.minor;
  }
}

const versions = [new Version(1, 10), new Version(1, 4), new Version(0, 9)];
versions.sort((a, b) => a.compareTo(b));

console.log(versions.map((v) => `${v.major}.${v.minor}`));
```

```output
[ '0.9', '1.4', '1.10' ]
```

3. Instead of `Car extends Vehicle`, give `Car` fields for the parts it needs, such as an `Engine` and a set of `Wheel` objects, and let `Car` call their methods. Shared behaviour moves into small, separate classes or functions.
4. An abstract class is incomplete by design: it declares methods with no body. Creating an instance would give you an object with missing behaviour, so the checker forbids it.
