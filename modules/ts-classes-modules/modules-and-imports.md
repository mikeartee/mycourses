# Modules: Splitting Code Across Files

A real program does not live in one file. A **module** is a file that keeps its contents to itself and shares only what it chooses to **export**. Other files **import** what they need. Modules keep code organised, prevent name clashes between files, and let you reuse code.

You have been using modules all along, because of the `"type": "module"` setting from lesson 2, and `moduleDetection: "force"` in your `tsconfig.json`: every `.ts` file is a module.

## Exporting and importing

Create two files in your `src` folder. First, `src/math.ts`:

```ts skip
// src/math.ts
export function add(a: number, b: number): number {
  return a + b;
}

export const PI = 3.14159;

function secretHelper(): string {
  return "not exported";
}
```

Only things marked `export` are visible to other files. `secretHelper` stays private to the module. Now `src/main.ts`:

```ts skip
// src/main.ts
import { add, PI } from "./math.ts";

console.log(add(2, 3));
console.log(PI);
```

Run it with `node src/main.ts`. You will see:

```text
5
3.14159
```

Three details to notice:

- The path starts with `./`, meaning "in the same folder as this file".
- The path ends in **`.ts`**. Node needs the real file name, and your `rewriteRelativeImportExtensions` setting allows the `.ts` extension in imports.
- The names inside `{ }` must match the exported names exactly.

## Renaming and namespace imports

```ts skip
// src/main.ts
import { add as sum } from "./math.ts";
import * as math from "./math.ts";

console.log(sum(1, 2));
console.log(math.add(10, 20), math.PI);
```

`as` renames an import, which helps if two modules export the same name. `import * as math` gathers everything into one object so you write `math.add`.

## Default exports

A module may have one **default export**:

```ts skip
// src/greeting.ts
export default function greet(name: string): string {
  return `Hello, ${name}`;
}
```

```ts skip
// src/main.ts
import greet from "./greeting.ts";

console.log(greet("Aroha"));
```

Note there are no braces when importing a default, and the importing file chooses the name. That freedom is also a weakness: different files may call the same thing by different names. Most TypeScript style guides prefer **named exports** because the name is consistent everywhere and editors can autocomplete it.

## Exporting types: `import type`

Types exist only for the checker and vanish at runtime. Because `verbatimModuleSyntax` is on, you must say clearly when an import is **only a type**, so it can be deleted safely:

```ts skip
// src/user.ts
export interface User {
  id: number;
  name: string;
}

export function formatUser(user: User): string {
  return `#${user.id} ${user.name}`;
}
```

```ts skip
// src/main.ts
import { formatUser } from "./user.ts";
import type { User } from "./user.ts";

const u: User = { id: 1, name: "Ira" };
console.log(formatUser(u));
```

`import type { User }` is erased completely when the program runs. You can also mix them in one statement with an inline `type` marker:

```ts skip
import { formatUser, type User } from "./user.ts";
```

If you forget, the checker reminds you:

```text
'User' is a type and must be imported using a type-only import when 'verbatimModuleSyntax' is enabled.
```

## Re-exporting

A module can gather exports from others, which is a handy way to present one tidy entry point for a folder:

```ts skip
// src/shapes/index.ts
export { circleArea } from "./circle.ts";
export { squareArea } from "./square.ts";
export type { Shape } from "./types.ts";
```

Other files can then `import { circleArea, squareArea } from "./shapes/index.ts"`. Use re-exports in moderation. Large "barrel" files that re-export everything can make start-up slower and hide where things come from.

## Importing Node's built-in modules

Node comes with modules for working with files, paths, the operating system and more. Import them with the **`node:`** prefix. The prefix makes it clear they are built in:

```ts
import { basename, extname, join } from "node:path";

const full = join("projects", "notes", "todo.txt");

console.log(full.replaceAll("\\", "/"));
console.log(basename(full));
console.log(extname(full));
```

```output
projects/notes/todo.txt
todo.txt
.txt
```

(`replaceAll` smooths over the difference between Windows paths, which use backslashes, and macOS or Linux paths, so that the output looks the same everywhere.)

The `@types/node` package you installed provides the types for all of these, so every function is checked.

## Installing and importing packages

Code written by other people comes from the npm registry. Install a package, then import it by name, with no `./`:

```bash
npm install some-package
```

```ts skip
import { something } from "some-package";
```

For packages that do not include their own types, install a matching types package such as `@types/some-package`. Most modern packages bundle their own types, so you rarely need to.

## One file, many modules? Avoid circular imports

If file A imports file B and file B imports file A, you have a **circular import**. It often works, but can produce confusing "undefined at the moment of use" bugs. If you find yourself in a cycle, move the shared piece into a third file that both can import.

## Dynamic imports

A normal `import` runs at the top of the file. A **dynamic import** loads a module only when needed, and returns a promise (Module 8 covers promises):

```ts
async function loadPath(): Promise<void> {
  const { sep } = await import("node:path");
  console.log(typeof sep);
}

await loadPath();
```

```output
string
```

The top-level `await` works because your file is an ES module.

## Organising a project

A simple layout that scales well:

```text
ts-course/
  package.json
  tsconfig.json
  src/
    main.ts          the entry point
    models/
      user.ts        types and interfaces
    services/
      userService.ts functions that do the work
    utils/
      format.ts      small helpers
```

Guidelines: keep each file focused on one idea, name files after what they contain, and let the entry point (`main.ts`) mostly wire pieces together.

## Exercises

1. Create `src/geometry.ts` that exports `circleArea(radius)` and `rectangleArea(width, height)`, and `src/main.ts` that imports both and prints a result for each.
2. Add a type `Point` to `geometry.ts` and import it into `main.ts` with `import type`.
3. Convert a default export into a named export. What changes at the import site?
4. Use `node:path` to write a function `fileInfo(path: string): string` that returns `"name.ext"` as `"<base> has extension <ext>"`.

## Solutions

1. In `src/geometry.ts`:

```ts skip
export function circleArea(radius: number): number {
  return Math.PI * radius ** 2;
}

export function rectangleArea(width: number, height: number): number {
  return width * height;
}
```

and in `src/main.ts`:

```ts skip
import { circleArea, rectangleArea } from "./geometry.ts";

console.log(circleArea(2).toFixed(2));
console.log(rectangleArea(3, 4));
```

2. Add `export interface Point { x: number; y: number }` to `geometry.ts`, then in `main.ts` write `import type { Point } from "./geometry.ts";`.
3. Change `export default function greet` to `export function greet`, and change the import from `import greet from "./greeting.ts"` to `import { greet } from "./greeting.ts"` (braces, and the exact name).
4. 

```ts
import { basename, extname } from "node:path";

function fileInfo(path: string): string {
  return `${basename(path)} has extension ${extname(path)}`;
}

console.log(fileInfo("notes/todo.txt"));
```

```output
todo.txt has extension .txt
```
