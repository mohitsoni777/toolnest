import { defineTool } from "@/types/tool";

export default defineTool({
  id: "CALC-013",
  slug: "number-base-converter",
  studio: "calculator",
  name: "Number Base Converter",
  title: "Number Base Converter – Binary, Octal, Decimal & Hex",
  description:
    "Convert numbers between binary, octal, decimal, hexadecimal and any base from 2 to 36, with negatives, fractions and huge integers. Free and private.",
  category: "Developer",
  priority: "P0",
  icon: "Hash",
  keywords: [
    "number base converter",
    "binary to decimal",
    "decimal to binary",
    "hex to decimal",
    "decimal to hexadecimal",
    "binary to hex converter",
    "octal converter",
    "base converter any base",
  ],
  intro:
    "Type a number in any field (binary, octal, decimal, hexadecimal or a custom base from 2 to 36) and every other field updates instantly. Conversions are exact: whole numbers can be thousands of digits long with no 2^53 rounding limit, negative numbers keep their sign, and fractions such as 10.5 convert digit by digit. Developers also get the bit length, optional 0b, 0o and 0x prefixes, digit grouping and a table showing how the value is stored in 8, 16, 32 and 64 bits, including two's complement.",
  howTo: [
    "Click the field for the base you know and type your number, for example 255 in decimal or FF in hexadecimal.",
    "Read the other fields. Each shows the same value in its own base, and the Copy button copies the digits (with the prefix if you switched prefixes on).",
    "Choose any base from 2 to 36 in the Custom base field. Base 36 uses the digits 0 to 9 and the letters A to Z.",
    "Under Display options, switch on uppercase letters, digit grouping or prefixes, and choose how many digits to show after the point for fractions.",
    "Check the table at the bottom to see the 8, 16, 32 and 64-bit patterns for a whole number and whether it fits as signed or unsigned.",
  ],
  faq: [
    {
      q: "How do I convert binary to decimal?",
      a: "Each binary digit is worth a power of two, from right to left: 1, 2, 4, 8 and so on. Add up the powers where the digit is 1. For 1010 that is 8 + 2 = 10. Type 1010 in the binary field and read the answer in the decimal field.",
    },
    {
      q: "How do I convert decimal to hexadecimal?",
      a: "Divide the number by 16 repeatedly and read the remainders from last to first, writing 10 to 15 as A to F. For 255, 255 ÷ 16 = 15 remainder 15, so the digits are F and F: 255 is FF in hexadecimal.",
    },
    {
      q: "Is there a size limit on the numbers?",
      a: "Whole numbers use exact arbitrary-size integers, so there is no rounding at 2^53 as in ordinary JavaScript numbers. The only limit is the input length of 3,000 characters.",
    },
    {
      q: "Why are some fractions cut off?",
      a: "A fraction ends in a new base only if its denominator factors into that base's prime factors. 0.1 in decimal is 0.0001100110011… in binary and never ends, so the converter shows the first digits (32 by default, adjustable) and marks the field. Digits are truncated, not rounded.",
    },
    {
      q: "How are negative numbers shown?",
      a: "With a minus sign in front of the converted magnitude, so −255 is −FF in hexadecimal. The table at the bottom shows the two's complement patterns that computers actually store: −1 is FF in 8 bits and FFFF in 16 bits.",
    },
    {
      q: "Which prefixes and separators can I type?",
      a: "A 0b, 0o or 0x prefix is accepted when it matches the field's base, in any letter case. Spaces and underscores between digits are ignored, and decimal also accepts thousands commas such as 1,234,567. Use a dot for the decimal point.",
    },
  ],
  examples: [
    { title: "One value, four bases", body: "255 in decimal is 11111111 in binary, 377 in octal and FF in hexadecimal." },
    { title: "A fraction", body: "10.5 in decimal is 1010.1 in binary and A.8 in hexadecimal." },
    { title: "Two's complement", body: "−1 is stored as FF in 8 bits, FFFF in 16 bits and FFFFFFFF in 32 bits." },
  ],
  privacy: "local",
});
