// Draws the Scribe's sprite for the square pixel-art pack (32 by 32), `art/scribe.png`: original art, made by this
//  script, MIT licensed with the package. The robe is drawn in the pack's owner-colour keys (#60E064, #2C7800), which
//  the pack recolours to each player's.
//
//   node tools/drawScribe.js
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const palette = {
  '.': null,
  k: [0x1a, 0x14, 0x10], // outline
  s: [0xe8, 0xb8, 0x8c], // skin
  h: [0x5a, 0x3a, 0x22], // hair
  g: [0x60, 0xe0, 0x64], // robe, light owner key
  G: [0x2c, 0x78, 0x00], // robe, dark owner key
  p: [0xf2, 0xe6, 0xc2], // scroll
  P: [0xc8, 0xb4, 0x82], // scroll shade
  q: [0x30, 0x20, 0x60], // quill ink
  w: [0xff, 0xff, 0xff], // quill feather
};

const rows = [
  '................................',
  '................................',
  '..........................w.....',
  '.........................ww.....',
  '............kkkk........ww......',
  '...........khhhhk......ww.......',
  '..........khhhhhhk....ww........',
  '..........khssssshk..ww.........',
  '..........ksksskssk.ww..........',
  '..........kssssssk.wq...........',
  '...........ksssssk.q............',
  '............kssk..kq............',
  '..........kkkGGkkkskk...........',
  '.........kgggGGgggssk...........',
  '........kggggGGggggk............',
  '........kgggkGGkggggk...........',
  '.......kgggkpppppkgggk..........',
  '.......kggkpPpPpPpkggk..........',
  '.......kggkppppppppkgk..........',
  '.......kssksPpPpPpPksk..........',
  '.......kssKppppppppkk...........',
  '........kkkpPpPpPpPk............',
  '.........kGkpppppppk............',
  '.........kgggkkkkkkgk...........',
  '.........kgggggGggggk...........',
  '.........kggggGGgggggk..........',
  '........kgggggGGggggggk.........',
  '........kggggGGGgggggggk........',
  '.......kgggggGGGGggggggk........',
  '.......kkkkkkkkkkkkkkkkk........',
  '................................',
  '................................',
];

palette.K = palette.k;

const width = 32,
  height = rows.length;

if (height !== 32 || rows.some((row) => row.length !== width)) {
  throw new Error('the Scribe must be 32 by 32');
}

const raw = Buffer.concat(
  rows.map((row) =>
    Buffer.concat([
      Buffer.from([0]),
      ...[...row].map((cell) => {
        if (!(cell in palette)) {
          throw new Error(`no colour for ${cell}`);
        }

        const colour = palette[cell];

        return Buffer.from(colour === null ? [0, 0, 0, 0] : [...colour, 255]);
      }),
    ])
  )
);

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;

  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }

  return c >>> 0;
});

const crc = (buffer) => {
  let c = 0xffffffff;

  for (const byte of buffer) {
    c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  }

  return (c ^ 0xffffffff) >>> 0;
};

const chunk = (type, data) => {
  const length = Buffer.alloc(4),
    sum = Buffer.alloc(4),
    body = Buffer.concat([Buffer.from(type, 'ascii'), data]);

  length.writeUInt32BE(data.length);
  sum.writeUInt32BE(crc(body));

  return Buffer.concat([length, body, sum]);
};

const header = Buffer.alloc(13);

header.writeUInt32BE(width, 0);
header.writeUInt32BE(height, 4);
header.writeUInt8(8, 8); // bit depth
header.writeUInt8(6, 9); // RGBA

fs.writeFileSync(
  path.join(__dirname, '..', 'art', 'scribe.png'),
  Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
);
