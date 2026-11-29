/* Generates the game's sound effects and background music as 16-bit mono WAV files.
 * Run with: npm run gen:sounds
 */
const fs = require('fs');
const path = require('path');

const RATE = 22050;
const OUT = path.join(__dirname, '..', 'src', 'assets', 'sounds');

function writeWav(name, samples) {
  const data = Buffer.alloc(samples.length * 2);
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    data.writeInt16LE(Math.round(v * 32767), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(RATE, 24);
  header.writeUInt32LE(RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, name), Buffer.concat([header, data]));
}

/** Adds a soft bell-like note into `buf` starting at `start` seconds. */
function note(buf, start, freq, dur, vol, { attack = 0.005, harmonics = [1, 0.35, 0.15] } = {}) {
  const s0 = Math.floor(start * RATE);
  const n = Math.floor(dur * RATE);
  for (let i = 0; i < n && s0 + i < buf.length; i++) {
    const t = i / RATE;
    const env = Math.min(1, t / attack) * Math.exp((-4.5 * t) / dur);
    let v = 0;
    harmonics.forEach((h, k) => {
      v += h * Math.sin(2 * Math.PI * freq * (k + 1) * t);
    });
    buf[s0 + i] += v * env * vol;
  }
}

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const blank = (sec) => new Float32Array(Math.floor(sec * RATE));

// click: very short pop
{
  const b = blank(0.08);
  note(b, 0, 880, 0.08, 0.6, { attack: 0.001, harmonics: [1, 0.2] });
  writeWav('click.wav', b);
}
// move: soft tick
{
  const b = blank(0.06);
  note(b, 0, 520, 0.06, 0.4, { attack: 0.002, harmonics: [1, 0.1] });
  writeWav('move.wav', b);
}
// hint: two rising chimes
{
  const b = blank(0.5);
  note(b, 0, mtof(76), 0.3, 0.45);
  note(b, 0.12, mtof(83), 0.38, 0.45);
  writeWav('hint.wav', b);
}
// victory: rising arpeggio fanfare
{
  const b = blank(1.6);
  [72, 76, 79, 84, 88].forEach((m, i) => note(b, i * 0.11, mtof(m), 0.7, 0.4));
  [72, 76, 79, 84].forEach((m) => note(b, 0.6, mtof(m), 0.9, 0.22));
  writeWav('victory.wav', b);
}
// fail: descending
{
  const b = blank(0.9);
  [67, 63, 58].forEach((m, i) =>
    note(b, i * 0.2, mtof(m), 0.45, 0.4, { harmonics: [1, 0.5, 0.2] }),
  );
  writeWav('fail.wav', b);
}
// music: calm looping pentatonic pattern, 16 beats at 100 bpm
{
  const beat = 0.6;
  const beats = 32;
  const b = blank(beat * beats);
  const chords = [
    [57, 60, 64],
    [53, 57, 60],
    [55, 59, 62],
    [52, 55, 59],
  ];
  const scale = [69, 72, 74, 76, 79, 81];
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let bar = 0; bar < beats / 4; bar++) {
    const chord = chords[bar % chords.length];
    chord.forEach((m, i) =>
      note(b, bar * 4 * beat + i * 0.02, mtof(m - 12), beat * 4, 0.1, {
        attack: 0.08,
        harmonics: [1, 0.2],
      }),
    );
    for (let k = 0; k < 8; k++) {
      if (rnd() < 0.7) {
        const m = scale[Math.floor(rnd() * scale.length)];
        note(b, bar * 4 * beat + k * (beat / 2), mtof(m), 0.9, 0.09);
      }
    }
  }
  // soften the loop point with a tiny fade
  const fade = Math.floor(0.02 * RATE);
  for (let i = 0; i < fade; i++) {
    b[i] *= i / fade;
    b[b.length - 1 - i] *= i / fade;
  }
  writeWav('music.wav', b);
}
console.log('Sounds written to', OUT);
