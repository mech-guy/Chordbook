"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const music = require("../assets/chords.js");

function format(symbol, key, offset = 0, notation = "letters") {
  const parsedKey = music.parseKey(key);
  const chord = music.parseChord(symbol, parsedKey);
  assert.ok(chord, "Expected a supported chord: " + symbol);
  return music.formatChord(chord, parsedKey, offset, notation);
}

test("transposes roots and slash basses while preserving qualities", () => {
  assert.equal(format("G/B", "C", 2), "A/C#");
  assert.equal(format("Bbmaj7/D", "Bb", 2), "Cmaj7/E");
  assert.equal(format("G7(b9)", "C", 2), "A7(b9)");
  assert.equal(format("C6/9", "C", 2), "D6/9");
  assert.equal(format("N.C.", "C", 2), "N.C.");
});

test("uses tonic-relative Roman numerals for major and minor keys", () => {
  assert.deepEqual(["C", "Dm", "G/B", "Bdim", "G7"].map((chord) => format(chord, "C", 0, "roman")), ["I", "ii", "V/7", "vii\u00b0", "V7"]);
  assert.deepEqual(["G/B", "C/Eb", "F/A"].map((chord) => format(chord, "Am", 0, "roman")), ["VII/2", "III/b5", "VI/1"]);
  assert.deepEqual(["Am", "F", "C", "G"].map((chord) => format(chord, "Am", 0, "roman")), ["i", "VI", "III", "VII"]);
  assert.deepEqual(["Cmaj7", "CM7", "Dm7", "Dmin7", "Bm7b5", "Caug", "C+7", "Bdim7", "Dmadd9"].map((chord) => format(chord, "C", 0, "roman")),
    ["Imaj7", "IM7", "ii7", "ii7", "vii\u00f87", "I+", "I+7", "vii\u00b07", "iiadd9"]);
  assert.equal(format("G/B", "C", 2, "roman"), "V/7");
  assert.equal(format("F#", "C", 0, "roman"), "#IV");
  assert.equal(format("Gbm", "C", 0, "roman"), "bv");
  assert.equal(format("N.C.", "C", 0, "roman"), "N.C.");
});

test("uses the key's mode for scale degrees and slash basses", () => {
  const chords = ["C", "Dm", "Eb", "Fm", "Gm", "Ab", "Bb"];
  assert.deepEqual(chords.map((chord) => format(chord, "C major", 0, "roman")),
    ["I", "ii", "bIII", "iv", "v", "bVI", "bVII"]);
  assert.deepEqual(chords.map((chord) => format(chord, "C minor", 0, "roman")),
    ["I", "ii", "III", "iv", "v", "VI", "VII"]);
  assert.deepEqual(["Am/C", "Dm/F", "E7/G#", "F#dim", "G#dim"].map((chord) => format(chord, "Am", 0, "roman")),
    ["i/3", "iv/6", "V7/#7", "#vi\u00b0", "#vii\u00b0"]);
  assert.deepEqual(["C#m", "D#dim", "E", "F#m", "G#m", "A", "B"].map((chord) => format(chord, "C#m", 0, "roman")),
    ["i", "ii\u00b0", "III", "iv", "v", "VI", "VII"]);
});

test("reads a mix of Roman and letter chords against the written key", () => {
  const chords = ["I", "G/B", "vi7", "IV", "vii\u00b07", "vii\u00f87", "I+",
    "Imaj7", "V7(b9)", "I6/9/3", "N.C."];
  assert.deepEqual(chords.map((chord) => format(chord, "C")),
    ["C", "G/B", "Am7", "F", "Bdim7", "Bm7b5", "Caug", "Cmaj7", "G7(b9)", "C6/9/E", "N.C."]);
  assert.deepEqual(chords.map((chord) => format(chord, "C", 2, "roman")),
    ["I", "V/7", "vi7", "IV", "vii\u00b07", "vii\u00f87", "I+", "Imaj7", "V7(b9)", "I6/9/3", "N.C."]);
});

test("transposes Roman roots and basses with their scale-degree spelling", () => {
  const chords = ["i", "VI", "III", "VII", "V7/#7", "iv/6"];
  assert.deepEqual(chords.map((chord) => format(chord, "Am")),
    ["Am", "F", "C", "G", "E7/G#", "Dm/F"]);
  assert.deepEqual(chords.map((chord) => format(chord, "Am", 4)),
    ["C#m", "A", "E", "B", "G#7/B#", "F#m/A"]);
  assert.deepEqual(chords.map((chord) => format(chord, "Am", 4, "roman")), chords);
  assert.equal(format("#IV", "C", 2), "G#");
  assert.equal(format("\u266dV", "C", 2), "Ab");
});

test("rejects invalid Roman numerals and unsupported slash syntax", () => {
  const key = music.parseKey("C");
  for (const chord of ["VIII", "vIi", "Iaj7", "V/V", "I/8", "V/77", "ii7("]) {
    assert.equal(music.parseChord(chord, key), null, chord);
  }
  assert.equal(music.parseChord("I"), null, "Roman input requires a written key");
});

test("spells diatonic chords correctly in sharp and flat keys", () => {
  assert.equal(format("B", "E", 1), "C");
  assert.equal(format("G", "C", 1), "Ab");
  assert.equal(format("B", "C", 6), "E#");
  assert.equal(format("F#", "B", -1), "F");
  assert.equal(format("E7", "Am", 1), "F7");
  assert.equal(music.keyName(music.targetKey(music.parseKey("Am"), 1)), "Bbm");
});

test("a full octave returns the original spelling and chart", () => {
  for (const key of ["C", "Bb", "F#", "Am", "C#m"]) {
    for (const chord of ["Cmaj7", "F#dim", "Bb/D", "G7(b9)"]) {
      assert.equal(format(chord, key, 12), chord);
      for (let offset = 0; offset < 12; offset++) {
        assert.equal(format(chord, key, offset, "roman"), format(chord, key, 0, "roman"));
      }
    }
  }
});

test("accepts common notation and rejects invalid chord or key input", () => {
  assert.equal(format("D\u266dm7/A\u266d", "Db", 0), "Dbm7/Ab");
  assert.ok(music.parseKey("Bb minor").minor);
  for (const chord of ["hello", "H7", "C/Bogus", "Cwat", "C7(", "C#b", ""]) {
    assert.equal(music.parseChord(chord), null, chord);
  }
  for (const key of ["H", "A dorian", "", null]) assert.equal(music.parseKey(key), null);
});
