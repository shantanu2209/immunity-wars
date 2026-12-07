/**
 * The text of a Word document, read straight from the .docx file at build time, so the tutor reads
 * the printed rulebook, quick reference and study packet as they stand in docs/ and never a copy
 * that could drift from them.
 *
 * A .docx is a zip archive; its words are in word/document.xml. This reads the zip's central
 * directory to find that one entry and inflates it with Node's own zlib, which is all a .docx needs
 * (Word stores its entries deflated or stored). Paragraphs become lines; table cells are separated
 * by " | " so a printed table still reads as rows.
 */
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';

function entry(zip: Buffer, wanted: string): Buffer {
  // The end-of-central-directory record is in the last 64 KiB plus 22 bytes.
  let eocd = -1;
  for (let i = zip.length - 22; i >= Math.max(0, zip.length - 65557); i -= 1) {
    if (zip.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('not a zip archive: no end-of-central-directory record');
  const count = zip.readUInt16LE(eocd + 10);
  let at = zip.readUInt32LE(eocd + 16);
  for (let n = 0; n < count; n += 1) {
    if (zip.readUInt32LE(at) !== 0x02014b50) throw new Error('zip central directory is damaged');
    const method = zip.readUInt16LE(at + 10);
    const compressed = zip.readUInt32LE(at + 20);
    const nameLength = zip.readUInt16LE(at + 28);
    const extraLength = zip.readUInt16LE(at + 30);
    const commentLength = zip.readUInt16LE(at + 32);
    const local = zip.readUInt32LE(at + 42);
    const name = zip.toString('utf8', at + 46, at + 46 + nameLength);
    if (name === wanted) {
      const localName = zip.readUInt16LE(local + 26);
      const localExtra = zip.readUInt16LE(local + 28);
      const start = local + 30 + localName + localExtra;
      const data = zip.subarray(start, start + compressed);
      if (method === 0) return Buffer.from(data);
      if (method === 8) return inflateRawSync(data);
      throw new Error(`zip entry ${wanted} uses compression method ${method}`);
    }
    at += 46 + nameLength + extraLength + commentLength;
  }
  throw new Error(`zip has no entry ${wanted}`);
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

function unescape(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (whole, name: string) => {
    if (name.startsWith('#x') || name.startsWith('#X'))
      return String.fromCodePoint(parseInt(name.slice(2), 16));
    if (name.startsWith('#')) return String.fromCodePoint(parseInt(name.slice(1), 10));
    return ENTITIES[name.toLowerCase()] ?? whole;
  });
}

/** The document's words, one paragraph to a line. */
export function docxText(path: string): string {
  const xml = entry(readFileSync(path), 'word/document.xml').toString('utf8');
  // Only the document's text runs are read, each unescaped on its own, with the marks that end a
  // cell or a paragraph. Nothing is stripped out of markup, so nothing in the result is markup: it
  // is plain text for the model, never put into a page.
  const pieces: string[] = [];
  const marks = /<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<w:tab\/>|<w:br\/>|<\/w:tc>|<\/w:p>/g;
  for (const match of xml.matchAll(marks)) {
    const [whole, run] = match;
    if (run !== undefined) pieces.push(unescape(run));
    else if (whole === '<w:tab/>') pieces.push('\t');
    else if (whole === '<w:br/>') pieces.push('\n');
    else if (whole === '</w:tc>') pieces.push(' | ');
    else pieces.push('\n');
  }
  return pieces
    .join('')
    .split('\n')
    .map((line) =>
      line
        .replace(/[ \t]+/g, ' ')
        .replace(/( \| )+$/, '')
        .trim(),
    )
    .filter((line) => line.length > 0)
    .join('\n');
}
