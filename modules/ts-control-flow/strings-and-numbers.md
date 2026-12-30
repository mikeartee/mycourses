# Working with Text and Numbers

Nearly every program handles text and numbers. This lesson covers the tools you will reach for most often. Everything here is built into the language, so there is nothing to install.

## Strings are immutable

A string cannot be changed after it is created. Every string operation gives you a **new** string and leaves the original untouched:

```ts
const original = "typescript";
const loud = original.toUpperCase();

console.log(original);
console.log(loud);
```

```output
typescript
TYPESCRIPT
```

## Length and individual characters

```ts
const word = "kiwi";

console.log(word.length);
console.log(word[0]);
console.log(word.at(-1));
```

```output
4
k
i
```

`word[0]` reads the first character. Counting starts at **0**, so the last character is at position `word.length - 1`. The `.at()` method accepts negative numbers to count from the end, so `.at(-1)` is the last character.

With the `noUncheckedIndexedAccess` setting from lesson 2, the type of `word[0]` is `string | undefined`, because the string might be empty. This is why this works but the next example does not:

```ts error
const word = "kiwi";
const first: string = word[0];
console.log(first);
```

```text
Type 'string | undefined' is not assignable to type 'string'.
```

Handle the possibility explicitly:

```ts
const word = "kiwi";
const first = word[0] ?? "?";
console.log(first);
```

```output
k
```

## Searching inside text

```ts
const sentence = "The quick brown fox";

console.log(sentence.includes("quick"));
console.log(sentence.startsWith("The"));
console.log(sentence.endsWith("dog"));
console.log(sentence.indexOf("brown"));
console.log(sentence.indexOf("purple"));
```

```output
true
true
false
10
-1
```

`indexOf` gives the position where the text starts, or `-1` when it is not found.

## Cutting and joining

```ts
const filename = "holiday-photos.zip";

console.log(filename.slice(0, 7));
console.log(filename.slice(-3));
console.log(filename.split("-"));
console.log(["a", "b", "c"].join(" + "));
```

```output
holiday
zip
[ 'holiday', 'photos.zip' ]
a + b + c
```

- `slice(start, end)` returns the part from `start` up to, but not including, `end`. Negative numbers count from the end.
- `split(separator)` breaks text into an array of pieces.
- `join(separator)` does the reverse: it glues an array of strings into one string.

## Cleaning and replacing

```ts
const messy = "   Hello, World   ";

console.log(messy.trim());
console.log(messy.trim().toLowerCase());
console.log("one fish two fish".replace("fish", "cat"));
console.log("one fish two fish".replaceAll("fish", "cat"));
```

```output
Hello, World
hello, world
one cat two fish
one cat two cat
```

`replace` changes only the first match, while `replaceAll` changes every match.

## Padding and repeating

```ts
console.log("7".padStart(3, "0"));
console.log("ab".padEnd(5, ".") + "|");
console.log("-".repeat(10));
```

```output
007
ab...|
----------
```

`padStart` is useful for lining up numbers, such as turning `7` into `007`.

## Comparing strings

Strings are compared character by character, and uppercase letters sort before lowercase ones:

```ts
const typed: string = "Apple";
const stored: string = "apple";

console.log(typed === stored);
console.log(typed.toLowerCase() === stored.toLowerCase());
console.log("b" > "a");
```

```output
false
true
true
```

To compare text while ignoring case, convert both sides to the same case first. Here `typed` is not equal to `stored` because `"Apple"` and `"apple"` differ in the first letter.

The `: string` annotations matter. Without them TypeScript would remember that `typed` is exactly `"Apple"` and `stored` is exactly `"apple"`, notice that those two literal values can never be equal, and report the `===` as a mistake.

## Multi-line strings

Template literals can span several lines, and the line breaks are kept:

```ts
const poem = `Roses are red,
Violets are blue.`;

console.log(poem);
console.log(poem.split("\n").length);
```

```output
Roses are red,
Violets are blue.
2
```

`\n` is an **escape sequence** meaning "new line". Others you may meet are `\t` for a tab and `\\` for a backslash.

## Rounding and the `Math` object

```ts
console.log(Math.round(2.5));
console.log(Math.round(2.4));
console.log(Math.floor(2.9));
console.log(Math.ceil(2.1));
console.log(Math.abs(-8));
console.log(Math.max(3, 9, 4));
console.log(Math.min(3, 9, 4));
console.log(Math.sqrt(49));
console.log(Math.trunc(-4.7));
```

```output
3
2
2
3
8
9
3
7
-4
```

- `floor` rounds down, `ceil` rounds up, `round` rounds to the nearest whole number, and `trunc` simply removes the decimal part.
- `Math.random()` gives a decimal from 0 up to (but not including) 1. To pick a whole number from 1 to 6, use `Math.floor(Math.random() * 6) + 1`.

## Formatting numbers

`toFixed(n)` returns **text** with `n` decimal places. Remember it is text, not a number:

```ts
const price = 4.5;
const text = price.toFixed(2);

console.log(text);
console.log(typeof text);
console.log((1234.5678).toFixed(1));
```

```output
4.50
string
1234.6
```

For display with separators and currency symbols, use the built-in `Intl.NumberFormat`:

```ts
const nz = new Intl.NumberFormat("en-NZ", { style: "currency", currency: "NZD" });

console.log(nz.format(1234.5));
console.log(new Intl.NumberFormat("en-NZ").format(9876543.21));
```

```output
$1,234.50
9,876,543.21
```

## Converting text to numbers safely

Earlier you used `Number("42")`. Two other functions read numbers out of text:

```ts
console.log(parseInt("42px", 10));
console.log(parseFloat("3.14 metres"));
console.log(Number("42px"));
console.log(parseInt("hello", 10));
```

```output
42
3.14
NaN
NaN
```

`parseInt` and `parseFloat` read as far as they can and ignore the rest, while `Number` rejects any text that is not entirely a number. Always pass `10` as the second argument to `parseInt`.

Always check the result when the text came from a person:

```ts
function parseQuantity(text: string): number | undefined {
  const value = Number(text);
  if (text.trim() === "" || Number.isNaN(value)) {
    return undefined;
  }
  return value;
}

console.log(parseQuantity("12"));
console.log(parseQuantity("twelve"));
console.log(parseQuantity(""));
```

```output
12
undefined
undefined
```

The function's return type, `number | undefined`, tells every caller honestly that the conversion can fail.

## Large numbers and `bigint`

The `number` type is exact for whole numbers only up to `Number.MAX_SAFE_INTEGER`, which is 9007199254740991. Beyond that, whole numbers lose precision. For very large whole numbers, use the separate `bigint` type, written with an `n` on the end:

```ts
console.log(Number.MAX_SAFE_INTEGER);
console.log(9007199254740993);
console.log(9007199254740993n);
console.log(typeof 10n);
```

```output
9007199254740991
9007199254740992
9007199254740993n
bigint
```

You cannot mix `number` and `bigint` in one calculation without converting. Most programs never need `bigint`.

## Exercises

1. Given `const email = "  Sam.Rivers@Example.COM  ";`, produce a clean lower-case version with no surrounding spaces.
2. Write a loop that prints the numbers 1 to 5 each padded to width 3 with zeros (`001`, `002`, and so on).
3. Given `const title = "the lord of the rings";`, capitalise the first letter of every word to give `The Lord Of The Rings`.
4. Write a function `average(a: number, b: number): string` that returns the average formatted with exactly 2 decimal places.

## Solutions

1. 

```ts
const email = "  Sam.Rivers@Example.COM  ";
console.log(email.trim().toLowerCase());
```

```output
sam.rivers@example.com
```

2. 

```ts
for (let i = 1; i <= 5; i++) {
  console.log(String(i).padStart(3, "0"));
}
```

```output
001
002
003
004
005
```

3. 

```ts
const title = "the lord of the rings";
const words = title.split(" ");
const capitalised: string[] = [];

for (const word of words) {
  const first = word.charAt(0).toUpperCase();
  capitalised.push(first + word.slice(1));
}

console.log(capitalised.join(" "));
```

```output
The Lord Of The Rings
```

`charAt(0)` returns an empty string for an empty word instead of `undefined`, which keeps the types simple. The `string[]` annotation means "an array of strings", explained in module 4.

4. 

```ts
function average(a: number, b: number): string {
  return ((a + b) / 2).toFixed(2);
}

console.log(average(7, 10));
```

```output
8.50
```
