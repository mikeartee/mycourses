# Built-in Utility Types

TypeScript ships with a set of generic types that **transform other types**. They save you from rewriting almost-the-same interface over and over. Each one is simply a generic type alias you could write yourself, and the next lesson shows how. For now, learn what they do and when to reach for them.

All examples in this lesson use this type:

```ts
interface User {
  id: number;
  name: string;
  email: string;
  age?: number;
}

const user: User = { id: 1, name: "Aroha", email: "aroha@example.com" };
console.log(user);
```

```output
{ id: 1, name: 'Aroha', email: 'aroha@example.com' }
```

## `Partial<T>`: make every property optional

```ts
interface User {
  id: number;
  name: string;
  email: string;
}

function updateUser(user: User, changes: Partial<User>): User {
  return { ...user, ...changes };
}

const before: User = { id: 1, name: "Aroha", email: "old@example.com" };
const after = updateUser(before, { email: "new@example.com" });

console.log(after);
```

```output
{ id: 1, name: 'Aroha', email: 'new@example.com' }
```

`Partial<User>` is "a `User`, but every field may be missing". It is perfect for update functions, where the caller supplies only what changed.

## `Required<T>`: make every property required

The opposite of `Partial`. It removes every `?`:

```ts
interface Options {
  retries?: number;
  timeout?: number;
}

const defaults: Required<Options> = { retries: 3, timeout: 5000 };

function withDefaults(options: Options): Required<Options> {
  return { ...defaults, ...options };
}

console.log(withDefaults({ timeout: 100 }));
```

```output
{ retries: 3, timeout: 100 }
```

## `Readonly<T>`: forbid changes

```ts
interface Settings {
  theme: string;
  volume: number;
}

const settings: Readonly<Settings> = { theme: "dark", volume: 7 };

console.log(settings.theme);
```

```output
dark
```

```ts error
interface Settings {
  theme: string;
}

const settings: Readonly<Settings> = { theme: "dark" };
settings.theme = "light";
```

```text
Cannot assign to 'theme' because it is a read-only property.
```

Note that `Readonly` is shallow. It protects the top-level properties only, not objects nested inside.

## `Pick<T, K>` and `Omit<T, K>`: choose properties

`Pick` keeps only the properties you name. `Omit` keeps everything except the properties you name:

```ts
interface User {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
}

type PublicUser = Omit<User, "passwordHash">;
type UserSummary = Pick<User, "id" | "name">;

const pub: PublicUser = { id: 1, name: "Aroha", email: "a@example.com" };
const summary: UserSummary = { id: 1, name: "Aroha" };

console.log(pub, summary);
```

```output
{ id: 1, name: 'Aroha', email: 'a@example.com' } { id: 1, name: 'Aroha' }
```

If you later add a property to `User`, `PublicUser` picks it up automatically, which is far safer than maintaining two copies by hand. The second argument is a union of property names, and the checker rejects names that do not exist.

## `Record<K, V>`

You met this in module 4: an object type with keys `K` and values `V`. It is also a utility type:

```ts
type Role = "admin" | "editor" | "viewer";

const permissions: Record<Role, string[]> = {
  admin: ["read", "write", "delete"],
  editor: ["read", "write"],
  viewer: ["read"],
};

console.log(permissions.editor);
```

```output
[ 'read', 'write' ]
```

## `Exclude`, `Extract` and `NonNullable`: filter unions

These three work on **unions**, removing or keeping members:

```ts
type Status = "draft" | "review" | "published" | "archived";

type Live = Exclude<Status, "draft" | "archived">;
type Hidden = Extract<Status, "draft" | "archived">;

const a: Live = "published";
const b: Hidden = "draft";

console.log(a, b);
```

```output
published draft
```

- `Exclude<T, U>` removes from `T` every member assignable to `U`.
- `Extract<T, U>` keeps only the members assignable to `U`.
- `NonNullable<T>` removes `null` and `undefined`:

```ts
type MaybeName = string | null | undefined;
type Name = NonNullable<MaybeName>;

const n: Name = "Aroha";
console.log(n.toUpperCase());
```

```output
AROHA
```

## `ReturnType` and `Parameters`: reading function types

You can extract the pieces of a function type, which keeps your types in step with the function itself:

```ts
function createOrder(customer: string, items: string[]) {
  return { id: 1, customer, items, total: items.length * 10 };
}

type Order = ReturnType<typeof createOrder>;
type CreateOrderArgs = Parameters<typeof createOrder>;

const args: CreateOrderArgs = ["Ruth", ["tea", "cake"]];
const order: Order = createOrder(...args);

console.log(order);
```

```output
{ id: 1, customer: 'Ruth', items: [ 'tea', 'cake' ], total: 20 }
```

`typeof createOrder` is the type of the function. `ReturnType` extracts what it returns, here an object type, and `Parameters` extracts a tuple of its parameter types. If you change the function, these types follow automatically.

## `Awaited<T>`: unwrap a Promise

```ts
type PromisedNumber = Promise<number>;
type Plain = Awaited<PromisedNumber>;

const n: Plain = 5;
console.log(n);
```

```output
5
```

`Awaited` is useful with async functions, which Module 8 covers.

## Combining utility types

They compose, because each one produces a type that the next can transform:

```ts
interface User {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
}

type NewUser = Omit<User, "id" | "passwordHash"> & { password: string };

type UserUpdate = Partial<Omit<User, "id" | "passwordHash">>;

const create: NewUser = { name: "Mere", email: "m@example.com", password: "secret" };
const update: UserUpdate = { email: "new@example.com" };

console.log(create.name, update.email);
```

```output
Mere new@example.com
```

Read from the inside out: take `User`, omit `id` and `passwordHash`, then make everything that remains optional.

## Summary table

| Utility | What it does |
| --- | --- |
| `Partial<T>` | all properties optional |
| `Required<T>` | all properties required |
| `Readonly<T>` | all properties read-only |
| `Pick<T, K>` | keep only properties `K` |
| `Omit<T, K>` | remove properties `K` |
| `Record<K, V>` | object with keys `K`, values `V` |
| `Exclude<T, U>` | remove union members assignable to `U` |
| `Extract<T, U>` | keep union members assignable to `U` |
| `NonNullable<T>` | remove `null` and `undefined` |
| `ReturnType<F>` | the return type of function type `F` |
| `Parameters<F>` | tuple of the parameter types of `F` |
| `Awaited<T>` | the result type of a `Promise` |

## Exercises

Use `interface Product { id: number; title: string; price: number; stock: number }`.

1. Define `type NewProduct` with everything except `id`.
2. Define `type PriceUpdate` that contains only `id` and `price`.
3. Write `function patch(product: Product, changes: Partial<Omit<Product, "id">>): Product`.
4. Given `type Event = "click" | "hover" | "focus" | "blur"`, define `type MouseEvent` as only `"click" | "hover"` using `Extract`, and `type KeyEvent` as the rest using `Exclude`.

## Solutions

```ts
interface Product {
  id: number;
  title: string;
  price: number;
  stock: number;
}

type NewProduct = Omit<Product, "id">;
type PriceUpdate = Pick<Product, "id" | "price">;

function patch(product: Product, changes: Partial<Omit<Product, "id">>): Product {
  return { ...product, ...changes };
}

type Event = "click" | "hover" | "focus" | "blur";
type MouseEvent = Extract<Event, "click" | "hover">;
type KeyEvent = Exclude<Event, MouseEvent>;

const fresh: NewProduct = { title: "Mug", price: 8, stock: 40 };
const priceChange: PriceUpdate = { id: 1, price: 9 };
const mug: Product = { id: 1, ...fresh };
const e: KeyEvent = "focus";

console.log(patch(mug, { price: priceChange.price }));
console.log(e);
```

```output
{ id: 1, title: 'Mug', price: 9, stock: 40 }
focus
```
