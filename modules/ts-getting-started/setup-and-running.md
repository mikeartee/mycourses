# Setting Up and Running TypeScript

In this lesson you will build a small project on your own machine, run a TypeScript file, and use the compiler to check it. You will use this same project for every lesson in the course.

## Step 1: Check Node.js

Node.js runs JavaScript outside a browser. Open a terminal and run:

```bash
node --version
```

You should see something like `v24.1.0`. You need **v22.18 or newer**. If the command is not found, or the version is older, install the current LTS (long-term support) release from [nodejs.org](https://nodejs.org) and open a new terminal window.

**Why the version matters.** Recent versions of Node can run a `.ts` file directly. Node simply deletes the type annotations and runs what is left. This is called **type stripping**. Older versions fail with an error mentioning an unknown file extension `.ts`.

## Step 2: Create the project

Run these commands one at a time. They work the same on Windows, macOS and Linux.

```bash
mkdir ts-course
cd ts-course
npm init -y
```

`npm` is Node's package manager, and it installs code written by other people. `npm init -y` creates a `package.json` file that describes your project.

Open `package.json` and add the line `"type": "module"`. This tells Node to treat your files as modern **ES modules**, which is how you will split code across files later in the course. The file should look like this:

```json
{
  "name": "ts-course",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "check": "tsc",
    "watch": "tsc --watch"
  }
}
```

The two entries under `scripts` are shortcuts. `npm run check` will run the type checker, and `npm run watch` will re-check every time you save a file. Any other fields `npm init` generated can stay.

## Step 3: Install TypeScript

```bash
npm install --save-dev typescript @types/node
```

This installs two packages for this project only:

- **`typescript`** contains the compiler, `tsc`. In this course you use it to *check* your code.
- **`@types/node`** describes Node's built-in features (such as `console` and `node:fs`) to the checker, so it knows what they are.

`--save-dev` means "only needed while developing". Check your TypeScript version with:

```bash
npx tsc --version
```

`npx` runs a tool installed in the current project. This course works with TypeScript **5.8 or newer**.

## Step 4: Configure the compiler

Create a file named `tsconfig.json` in the project folder with exactly this content:

```json
{
  "compilerOptions": {
    "target": "esnext",
    "lib": ["esnext"],
    "module": "nodenext",
    "moduleDetection": "force",
    "strict": true,
    "noUncheckedIndexedAccess": true,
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

You do not need to memorise this. Here is what each line does:

| Option | Meaning |
| --- | --- |
| `target`, `module` | Which JavaScript features and module system to assume. These match what modern Node supports |
| `lib` | Which built-in features exist. `esnext` is the latest JavaScript. Leaving out browser features means you cannot accidentally use `document` or `window` in a Node program |
| `moduleDetection` | `force` treats every file as its own module, so names such as `name` or `total` in one file never clash with another file |
| `strict` | Turns on all of TypeScript's main safety checks. **Always keep this on.** |
| `noUncheckedIndexedAccess` | Treats `array[0]` as possibly missing, which is true. You will see why in module 4 |
| `noEmit` | Only check the code. Do not write out `.js` files, because Node runs the `.ts` files directly |
| `erasableSyntaxOnly` | Reports an error for the few TypeScript features that Node's type stripping cannot run. You will meet them in modules 5 and 7 |
| `verbatimModuleSyntax` | Makes `import` lines mean exactly what they say, which matches how Node treats them |
| `rewriteRelativeImportExtensions` | Lets you write `import ... from "./file.ts"` |
| `skipLibCheck` | Skips re-checking other people's type files, which saves time |
| `types` | Loads the Node.js type definitions |
| `include` | Check every file inside the `src` folder |

Module 9 returns to this file and explains `strict` in detail.

## Step 5: Write and run your first file

Create a folder named `src`, and inside it a file named `hello.ts`:

```ts
const message: string = "Hello from TypeScript";
const year: number = 2026;
console.log(message, year);
```

```output
Hello from TypeScript 2026
```

Run it:

```bash
node src/hello.ts
```

You should see `Hello from TypeScript 2026`. You have just run your first TypeScript program.

## Step 6: Run the checker

Running with `node` does **not** check types. Node only removes them. The checking is the compiler's job:

```bash
npm run check
```

If there are no mistakes, the command prints nothing and finishes. Silence means success. Now introduce a mistake on purpose. Change the second line of `hello.ts` to:

```ts error
const message: string = "Hello from TypeScript";
const year: number = "twenty twenty-six";
console.log(message, year);
```

Run `npm run check` again. You will see an error like this (the colours and layout may differ slightly on your system):

```text cli
src/hello.ts:2:7 - error TS2322: Type 'string' is not assignable to type 'number'.

2 const year: number = "twenty twenty-six";
        ~~~~

Found 1 error in src/hello.ts:2
```

Read it from left to right: the **file** (`src/hello.ts`), the **line and column** (`2:7`), the **error code** (`TS2322`), then a plain-English **message**. The squiggle `~~~~` points at the problem. You can search for any error code to find more explanation.

Here is the surprise. Run `node src/hello.ts` with the mistake still in place:

```bash
node src/hello.ts
```

It prints `Hello from TypeScript twenty twenty-six`. **Node ran it without complaint**, because Node does not check types. This is why you always run the checker too. Fix the line again.

## Your workflow

For every lesson in this course you will repeat this loop:

1. Write or change code in `src/`.
2. Run `npm run check` (or leave `npm run watch` running in a second terminal window).
3. Fix any errors.
4. Run the file with `node src/yourfile.ts`.

## Using an editor

Editors such as Visual Studio Code run the TypeScript checker for you as you type. Mistakes get a red underline, and hovering over any name shows its type. It is the fastest way to learn, so use it if you can. The terminal commands above work with any editor and are the final word on whether your code is correct.

## If something goes wrong

- **`node: command not found`**: Node is not installed, or you need to open a new terminal window after installing.
- **`Unknown file extension ".ts"`**: your Node is older than 22.18. Install a newer version.
- **`Cannot find module 'typescript'` or `tsc` not found**: you are in the wrong folder. `cd` into the project folder that contains `package.json`.
- **`Cannot find name 'console'`**: `@types/node` is missing, or `"types": ["node"]` is missing from `tsconfig.json`.
- **`tsc` prints an error about `tsconfig.json`**: check for a missing comma or bracket, because JSON is strict.

## Exercises

1. Create `src/exercise1.ts` that stores your name in a `string` variable and your favourite number in a `number` variable, then prints a sentence using both.
2. Deliberately assign a `number` to a `string` variable. Read the error. Which part of the message tells you the line number?
3. Run `npm run watch` in one terminal, edit your file in another window, and watch the errors update when you save.

## Solutions

1. For example:

```ts
const name: string = "Maya";
const favouriteNumber: number = 7;
console.log(name, "likes the number", favouriteNumber);
```

```output
Maya likes the number 7
```

2. The line and column come right after the filename, for example `src/exercise1.ts:3:7` means line 3, column 7.
3. The terminal shows `Found 0 errors. Watching for file changes.` once your file is correct.
