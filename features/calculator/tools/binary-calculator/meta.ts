import { defineTool } from "@/types/tool";

export default defineTool({
  id: "CALC-014",
  slug: "binary-calculator",
  studio: "calculator",
  name: "Binary Calculator",
  title: "Binary Calculator – AND, OR, XOR, NOT, Add & Subtract",
  description:
    "Add, subtract, multiply and divide binary numbers and apply AND, OR, XOR, NOT and shifts, with bit widths, overflow and column-by-column working.",
  category: "Developer",
  priority: "P0",
  icon: "Binary",
  keywords: [
    "binary calculator",
    "binary addition calculator",
    "binary subtraction calculator",
    "bitwise calculator",
    "binary and or xor calculator",
    "binary multiplication calculator",
    "binary division calculator",
    "two's complement calculator",
  ],
  intro:
    "A binary calculator for students and programmers. Enter one or two binary numbers and choose AND, OR, XOR, NOT (plus NAND, NOR and XNOR), addition, subtraction, multiplication, division or a bit shift. The answer appears in binary, decimal, hexadecimal and octal, together with the working laid out column by column, including carries for addition. Choose a register width of 4 to 64 bits to see leading zeros, overflow and two's complement exactly as a CPU register would hold them. Numbers can be hundreds of bits long.",
  howTo: [
    "Pick the operation: AND, OR, XOR, NOT, addition, subtraction and so on.",
    "Type the first binary number. Enter a second number too, or a shift distance for the shift operations. Spaces, underscores and a 0b prefix are ignored.",
    "Leave the bit width on Auto, or choose 4, 8, 16, 32 or 64 bits to see leading zeros, NOT within a fixed register, and overflow.",
    "Read the answer in binary, decimal, hexadecimal and octal, and check the working block to see each column or partial product.",
  ],
  faq: [
    {
      q: "How does binary addition work?",
      a: "Add column by column from the right: 0 + 0 = 0, 0 + 1 = 1 and 1 + 1 = 10, which writes 0 and carries 1 to the next column. For 1011 + 0110 (11 + 6) the result is 10001, which is 17. The working block shows the carry bits above each column.",
    },
    {
      q: "What do AND, OR and XOR do?",
      a: "They compare two numbers bit by bit. AND keeps a 1 only where both bits are 1, OR keeps a 1 where either is 1, and XOR keeps a 1 where the bits differ. For 1011 and 0110 the results are 0010, 1111 and 1101.",
    },
    {
      q: "How many bits does NOT use?",
      a: "NOT flips bits within a register, so it needs a width. With Auto it uses the length of the number you typed (NOT 1011 is 0100). Choose 8-bit and NOT 1011 becomes 11110100, because the four leading zeros are flipped too.",
    },
    {
      q: "What happens when a result is negative or too big for the register?",
      a: "The exact answer is always shown. If you choose a fixed width, the calculator also shows the value stored in that many bits: for 255 + 1 in 8 bits that is 00000000 with an overflow flag, and for 6 − 11 it is 11111011, the two's complement of −5.",
    },
    {
      q: "Can I use negative numbers or fractions?",
      a: "Negative numbers work for addition, subtraction, multiplication and division: put a minus sign in front. Bitwise operations and shifts need non-negative inputs, so enter a negative value as its two's complement bit pattern. Fractions are not supported; the calculator works on whole numbers.",
    },
    {
      q: "Is there a limit on how long the numbers can be?",
      a: "No practical one. The calculator uses exact big integers, so 100-bit or 200-bit numbers work without rounding. The column-by-column working is only drawn for numbers up to 128 bits.",
    },
  ],
  examples: [
    { title: "Bitwise operations", body: "1011 AND 0110 = 0010, 1011 OR 0110 = 1111 and 1011 XOR 0110 = 1101 (decimal 11 and 6 give 2, 15 and 13)." },
    { title: "Overflow in a byte", body: "11111111 + 1 is 100000000 (256) exactly, but an 8-bit register keeps only 00000000 and sets the overflow flag." },
    { title: "Negative result", body: "0110 − 1011 = −101 (6 − 11 = −5). In an 8-bit register −5 is stored as 11111011." },
  ],
  privacy: "local",
});
