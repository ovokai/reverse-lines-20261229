// Reverse the lines of a file, byte for byte.
//
// A line ends at LF (byte 0x0A) and only at LF: a CR before it, a BOM at
// the start of the file, NUL bytes and every other byte belong to their
// line and are copied unchanged. A trailing LF ends the last line (no
// extra empty line follows it); a last line without an LF still counts
// and gains one in the output. Empty input gives empty output.
//
// Working on raw bytes instead of decoded text is what makes this exact:
// UTF-8 multibyte sequences never contain the byte 0x0A, so scanning for
// LF at the byte level finds precisely the line boundaries, and copying
// byte ranges preserves every line exactly as it was.
//
// Usage:
//   node main.ts <input-file>   writes the reversed lines to stdout
//   node main.ts                grader mode: reads the single file in
//                               $MAKEFUN_INPUT_DIR (fallback /input) and
//                               writes <id>.out into $MAKEFUN_OUTPUT_DIR
//                               (fallback /output)
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LF = 0x0a;

function reverseLines(buf: Buffer): Buffer {
  if (buf.length === 0) return Buffer.alloc(0);

  const endsWithLf = buf[buf.length - 1] === LF;

  // First pass: count the lines. Every LF ends one line; if the file
  // does not end with LF there is one more line after the last LF.
  let lineCount = endsWithLf ? 0 : 1;
  for (let i = 0; i < buf.length; i++) {
    if (buf[i] === LF) lineCount++;
  }

  // Second pass: record where each line starts. Buffer.indexOf scans in
  // native code, which beats a byte-at-a-time loop on long lines and
  // costs about the same on a file of nothing but empty lines.
  const starts = new Uint32Array(lineCount);
  let line = 0;
  let start = 0;
  for (;;) {
    const nl = buf.indexOf(LF, start);
    if (nl === -1) break;
    starts[line++] = start;
    start = nl + 1;
  }
  if (!endsWithLf) starts[line] = start;

  // The output is the same size as the input, plus one LF when the last
  // line had none. Copy the lines back to front into one preallocated
  // buffer, so a million lines cost one allocation and one copy each.
  const out = Buffer.alloc(buf.length + (endsWithLf ? 0 : 1));
  let pos = 0;
  for (let k = lineCount - 1; k >= 0; k--) {
    const from = starts[k];
    const to =
      k + 1 < lineCount
        ? starts[k + 1] - 1
        : endsWithLf
          ? buf.length - 1
          : buf.length;
    buf.copy(out, pos, from, to);
    pos += to - from;
    out[pos++] = LF;
  }
  return out;
}

const arg = process.argv[2];
if (arg !== undefined) {
  process.stdout.write(reverseLines(readFileSync(arg)));
} else {
  const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  const names = readdirSync(inputDir)
    .filter((name) => name.endsWith(".in"))
    .sort();
  mkdirSync(outputDir, { recursive: true });
  for (const name of names) {
    const answer = reverseLines(readFileSync(join(inputDir, name)));
    writeFileSync(join(outputDir, name.slice(0, -3) + ".out"), answer, {
      mode: 0o644,
    });
  }
}
