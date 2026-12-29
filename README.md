# Reverse the lines of a file

[![make.fun](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c/ovokai/reverse-lines-20261229/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c/ovokai/reverse-lines-20261229/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c)

A zero-dependency Node.js program (`main.ts`, standard library only) that
writes a file's lines in reverse order, byte for byte.

## Approach

The program never decodes text. UTF-8 multibyte sequences never contain
the byte `0x0A`, so LF bytes are exactly the line boundaries, and copying
raw byte ranges preserves every line exactly — CR characters, a leading
BOM, NUL bytes, trailing spaces and all. A trailing LF ends the last
line (no extra empty line follows); a last line without an LF gains one
in the output; empty input gives empty output.

1. Read the whole input as one `Buffer`.
2. Count the lines with one scan for LF bytes.
3. Record each line's start offset in a `Uint32Array` (native
   `Buffer.indexOf` scan).
4. Copy the lines back to front into a single preallocated output
   buffer — one allocation and one copy per line, so a million lines
   stay linear instead of quadratic.

With a file path as its first argument it writes to stdout; with no
argument it reads the single `.in` file from `$MAKEFUN_INPUT_DIR`
(fallback `/input`) and writes the matching `.out` file into
`$MAKEFUN_OUTPUT_DIR` (fallback `/output`).

## Measured results

Two approaches were timed on the kit's largest public example
(`p2-largest`, 10 MB, 1,000,000 lines), whole process including Node
startup, best of 5 runs:

- Line-start offsets + preallocated output (this entry): **~159 ms**
- Array of `subarray` views reversed + `Buffer.concat`: ~459 ms

The offsets approach was kept. Correctness: all **16/16** public kit
examples match the reference outputs byte for byte (including
`s1-empty-file`, `s2-newlines`, `s3-empty-last`, `s4-no-newline`,
`s7-windows`), plus 15/15 self-made edge cases (empty input, a single
LF, no trailing newline, trailing empty line, CRLF lines, lone CR,
BOM, NUL bytes, unicode outside the BMP, U+2028 inside a line).
Grader-mode runs (no argument, input/output directories via environment)
were run twice with identical output, and an empty input still produces
an empty answer file.
