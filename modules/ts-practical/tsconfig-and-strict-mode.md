# `tsconfig.json` and Strict Mode

The `tsconfig.json` file controls how the TypeScript compiler checks your code. You copied one in lesson 2 of module 1 without much explanation. Now that you know the language, every option will make sense. This lesson explains the ones that matter, and shows what each safety check catches.

## What `tsconfig.json` is for

When you run `tsc` in a folder, the compiler looks for a `tsconfig.json` and reads its settings. Editors such as Visual Studio Code read the same file, so the squiggles in your editor and the output of `tsc` always agree. A small file has two main parts:

```json
{
  "compilerOptions": {
    "strict": true
  },
  "include": ["src"]
}
```

- **`compilerOptions`** sets the rules.
- **`include`** (and `exclude`) say which files to check. Paths are relative to the `tsconfig.json` file.

To see the full set of options TypeScript is using, after defaults and any `extends`, run:

```bash
npx tsc --showConfig
```

To generate a starter file with every option documented, run `npx tsc --init`. The generated file has its own opinions, so compare it with the one you use.

## The big switch: `strict`

Setting `"strict": true` turns on a family of checks. Each one closes a hole in the type system. **Always keep it on.** Turning it off for a new project is a mistake, and turning it on for an old one is often the best investment you can make. Here is what is in the family, with the error each one produces.

### `strictNullChecks`

`null` and `undefined` are not part of every type:

```ts error
const name: string = null;
```

```text
Type 'null' is not assignable to type 'string'.
```

Without this flag, `null` and `undefined` slip into every type, and crashes such as "cannot read properties of undefined" come back. This is the single most valuable strict check.

### `noImplicitAny`

TypeScript will not quietly give a value the type `any` when it cannot work out a type:

```ts error
function double(n) {
  return n * 2;
}
```

```text
Parameter 'n' implicitly has an 'any' type.
```

### `strictPropertyInitialization`

Every class field must be set in the constructor, or be allowed to be `undefined`:

```ts error
class User {
  name: string;
}
```

```text
Property 'name' has no initializer and is not definitely assigned in the constructor.
```

### `useUnknownInCatchVariables`

The variable in a `catch` clause is `unknown`, because anything can be thrown:

```ts error
try {
  JSON.parse("{");
} catch (error) {
  console.log(error.message);
}
```

```text
'error' is of type 'unknown'.
```

### `noImplicitThis`

Using `this` where TypeScript cannot tell what it refers to is an error:

```ts error
function describe() {
  return this.name;
}
```

```text
'this' implicitly has type 'any' because it does not have a type annotation.
```

### `strictFunctionTypes`

A function that accepts only a narrow type cannot be used where a function accepting a wider type is promised:

```ts error
interface Animal {
  name: string;
}

interface Dog extends Animal {
  bark(): string;
}

const handleDog = (dog: Dog): string => dog.bark();

const handleAnimal: (animal: Animal) => string = handleDog;
```

```text
Type '(dog: Dog) => string' is not assignable to type '(animal: Animal) => string'.
```

`handleAnimal` promises to accept any animal, but `handleDog` would crash when given an animal that cannot bark. The checker sees that.

### `strictBindCallApply`

The methods `call`, `apply` and `bind` are checked like normal calls:

```ts error
function add(a: number, b: number): number {
  return a + b;
}

add.call(undefined, 1, "2");
```

```text
Argument of type 'string' is not assignable to parameter of type 'number'.
```

### The rest of the family

- **`alwaysStrict`** makes the output run in JavaScript's strict mode, which forbids a few dangerous old habits.
- **`strictBuiltinIteratorReturn`** gives more accurate types to the values returned by built-in iterators.

## Extra checks worth turning on

Several valuable options are **not** part of `strict`. The setup from lesson 2 already includes one. Here are the most useful.

### `noUncheckedIndexedAccess` (already on in your setup)

Reading `array[0]` or `record["key"]` includes `undefined` in the type, because the item might not be there. You have seen this throughout the course, and it prevents a very common class of crashes.

### `exactOptionalPropertyTypes`

By default, a property written as `timeout?: number` accepts an explicit `undefined`. With this flag, "missing" and "present but undefined" are different things:

```ts skip
interface Options {
  timeout?: number;
}

const o: Options = { timeout: undefined };
```

```text
Type '{ timeout: undefined; }' is not assignable to type 'Options' with 'exactOptionalPropertyTypes: true'. Consider adding 'undefined' to the types of the target's properties.
```

It is precise, but it can feel fussy when you start. Turn it on if you want the strictest checking.

### `noImplicitReturns`

If some paths through a function return a value and others fall off the end, that is an error, even if the return type allows `undefined`:

```ts skip
function sign(n: number): string | undefined {
  if (n > 0) {
    return "positive";
  }
  if (n < 0) {
    return "negative";
  }
}
```

```text
Not all code paths return a value.
```

### `noUnusedLocals` and `noUnusedParameters`

Report variables and parameters that are never used, which usually means leftover code or a mistake:

```text
'unusedLocal' is declared but its value is never read.
```

For a parameter you must accept but do not use, start its name with an underscore (`_event`) to say that it is intentional.

### `noFallthroughCasesInSwitch`

Forgetting a `break` in a `switch` is a classic bug. This flag reports it:

```text
Fallthrough case in switch.
```

### `noImplicitOverride`

Forces you to write `override` whenever a method replaces one from a base class, so a base-class rename cannot silently break a subclass:

```text
This member must have an 'override' modifier because it overrides a member in the base class 'Animal'.
```

### `noPropertyAccessFromIndexSignature`

Requires square brackets for properties that come from an index signature, which makes it obvious that the key might not exist:

```text
Property 'a' comes from an index signature, so it must be accessed with ['a'].
```

A strict configuration for a new project might therefore look like this:

```json
{
  "compilerOptions": {
    "target": "esnext",
    "lib": ["esnext"],
    "module": "nodenext",
    "moduleDetection": "force",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "noImplicitOverride": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noEmit": true,
    "erasableSyntaxOnly": true,
    "verbatimModuleSyntax": true,
    "rewriteRelativeImportExtensions": true,
    "skipLibCheck": true,
    "types": ["node"]
  },
  "include": ["src"]
}
```

## What the other options in your file do

You met these in lesson 2. Here is a little more about each:

- **`target`** is the version of JavaScript the output assumes. `esnext` means "the newest", which suits current Node.
- **`lib`** lists the built-in types available. `esnext` provides modern language features, with no browser objects such as `document`.
- **`module`** and **`moduleResolution`**: `nodenext` follows exactly the rules Node uses to find and load files, including the requirement to write file extensions in imports. It sets `moduleResolution` for you.
- **`noEmit`**: check only. Node runs the `.ts` files directly, so no JavaScript files need to be produced.
- **`erasableSyntaxOnly`**: errors on the few TypeScript features that Node's type stripping cannot run, namely enums, namespaces, parameter properties and `import =`.
- **`verbatimModuleSyntax`**: an `import` or `export` stays or goes exactly as written, so type-only imports must say `import type`.
- **`skipLibCheck`**: do not re-check the `.d.ts` files of installed packages. This saves time and avoids errors in code you do not control.
- **`types`**: which `@types/*` packages to include globally. Listing `["node"]` keeps stray global types out.

## Building JavaScript files

During this course you run `.ts` files directly with Node and use `tsc` only to check. When you need real JavaScript files, for example to publish a package or to run on an older Node, remove `noEmit` and set where the output goes:

```json
{
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src",
    "declaration": true,
    "sourceMap": true
  },
  "include": ["src"]
}
```

- **`outDir`** is where the `.js` files go, and **`rootDir`** is the folder they mirror.
- **`declaration`** also writes `.d.ts` files, which describe your types for people who use your code.
- **`sourceMap`** lets error messages and debuggers point back to your `.ts` lines.

Then `npx tsc` writes `dist/`, and you run it with `node dist/main.js`.

## Sharing configuration with `extends`

A project can build on another configuration, and override parts of it. This is handy for tests, or for several packages that share rules:

```json
{
  "extends": "./tsconfig.base.json",
  "compilerOptions": {
    "noEmit": false,
    "outDir": "dist"
  }
}
```

Options in the child file replace those in the base file.

## Adopting strictness gradually

Moving an existing project from loose to strict can produce hundreds of errors at once. A practical approach:

1. Turn on one flag at a time, starting with `noImplicitAny`, then `strictNullChecks`.
2. Fix the errors, or use `// @ts-expect-error` with a comment on the ones you will fix later. (The next lesson explains it.)
3. When the whole family is fixed, replace the individual flags with `"strict": true`.

## Exercises

1. Run `npx tsc --showConfig` in your course project. Which options appear that you did not write yourself?
2. Add `"noUnusedLocals": true` to your `tsconfig.json`, then declare a variable you never use. Read the error. Fix it.
3. Add `"noImplicitReturns": true` and write a function with a missing return on one path. Read the message.
4. Explain, in your own words, why `noUncheckedIndexedAccess` is not part of `strict`, even though it prevents real crashes.

## Solutions

1. Typically you will see defaults the compiler applied for you, such as `moduleResolution` and `lib` entries, shown after your own settings.
2. `const unused = 5;` reports `'unused' is declared but its value is never read.` Delete the line, or use the variable.
3. `Not all code paths return a value.` Add a final `return`.
4. TypeScript's own documentation notes that it can be noisy, especially in code that indexes arrays inside counted loops, so the team keeps it opt-in rather than adding it to `strict`, where it would produce many new errors in existing projects. It is still worth enabling for new code, because the checks are correct.
