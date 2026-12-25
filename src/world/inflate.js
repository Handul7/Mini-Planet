// Gunzip for browsers without DecompressionStream (Safari before 16.4, Firefox
// before 113); nothing else loads this file. It reads RFC 1951 one bit at a time:
// short rather than fast, and quick enough for the one packed file we have.
const LENGTHS = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LENGTH_BITS = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DISTANCES = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073,
  4097, 6145, 8193, 12289, 16385, 24577];
const CODE_ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
const LONGEST = 15;   // bits in a Huffman code

/** How many codes there are of each length, and their symbols in code order. */
function codebook(lengths) {
  const count = new Uint16Array(LONGEST + 1), symbols = [];
  for (let length = 1; length <= LONGEST; length++) {
    lengths.forEach((own, symbol) => { if (own === length) { symbols.push(symbol); count[length]++; } });
  }
  return { count, symbols };
}

/** Unpack one gzip file whose header carries no optional fields, as art/build.py writes it. */
export function gunzip(data) {
  if (data[0] !== 0x1f || data[1] !== 0x8b || data[2] !== 8 || data[3] !== 0) throw new Error('Not a plain gzip file');
  const out = new Uint8Array(new DataView(data.buffer, data.byteOffset + data.length - 4).getUint32(0, true));
  let at = 10, bit = 0, end = 0;
  const take = (count) => {
    let value = 0;
    for (let i = 0; i < count; i++) {
      if (at >= data.length) throw new Error('The gzip file ends too early');
      value |= ((data[at] >> bit) & 1) << i;
      if (++bit === 8) { bit = 0; at++; }
    }
    return value;
  };
  const symbol = ({ count, symbols }) => {
    let code = 0, first = 0, index = 0;
    for (let length = 1; length <= LONGEST; length++) {
      code |= take(1);
      if (code - first < count[length]) return symbols[index + code - first];
      index += count[length];
      first = (first + count[length]) << 1;
      code <<= 1;
    }
    throw new Error('Broken gzip data');
  };
  const fixed = () => [codebook(Array.from({ length: 288 }, (_, i) => (i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8))),
    codebook(new Array(30).fill(5))];
  const dynamic = () => {
    const literals = take(5) + 257, distances = take(5) + 1, codes = take(4) + 4, order = new Array(19).fill(0);
    for (let i = 0; i < codes; i++) order[CODE_ORDER[i]] = take(3);
    const book = codebook(order), lengths = [];
    while (lengths.length < literals + distances) {
      const next = symbol(book);
      if (next < 16) lengths.push(next);
      else {
        const value = next === 16 ? lengths[lengths.length - 1] : 0;
        for (let left = next === 16 ? 3 + take(2) : next === 17 ? 3 + take(3) : 11 + take(7); left; left--) lengths.push(value);
      }
    }
    return [codebook(lengths.slice(0, literals)), codebook(lengths.slice(literals))];
  };
  for (let last = 0; !last;) {
    last = take(1);
    const type = take(2);
    if (type === 3) throw new Error('Broken gzip data');
    if (type === 0) {   // stored as it is, from the next whole byte
      if (bit) { bit = 0; at++; }
      const size = data[at] | (data[at + 1] << 8);
      out.set(data.subarray(at + 4, at + 4 + size), end);
      at += 4 + size;
      end += size;
      continue;
    }
    const [literals, distances] = type === 1 ? fixed() : dynamic();
    for (let next = symbol(literals); next !== 256; next = symbol(literals)) {
      if (next < 256) { out[end++] = next; continue; }
      const length = LENGTHS[next - 257] + take(LENGTH_BITS[next - 257]), step = symbol(distances);
      const back = DISTANCES[step] + take(step < 4 ? 0 : (step >> 1) - 1);
      for (let i = 0; i < length; i++, end++) out[end] = out[end - back];
    }
  }
  if (end !== out.length) throw new Error('Broken gzip data');
  return out;
}
