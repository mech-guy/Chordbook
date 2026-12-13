"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const music = require("../assets/chords.js");

function format(symbol, key, offset = 0, notation = "letters") {
  const chord = music.parseChord(symbol);
  assert.ok(chord, "Expected a supported chord: " + symbol);
  return music.formatChord(chord, music.parseKey(key), offset, notation);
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
  assert.deepEqual(["G/B", "C/Eb", "F/A"].map((chord) => format(chord, "Am", 0, "roman")), ["bVII/2", "bIII/b5", "bVI/1"]);
  assert.deepEqual(["Am", "F", "C", "G"].map((chord) => format(chord, "Am", 0, "roman")), ["i", "bVI", "bIII", "bVII"]);
  assert.deepEqual(["Cmaj7", "CM7", "Dm7", "Dmin7", "Bm7b5", "Caug", "C+7", "Bdim7", "Dmadd9"].map((chord) => format(chord, "C", 0, "roman")),
    ["Imaj7", "IM7", "ii7", "ii7", "vii\u00f87", "I+", "I+7", "vii\u00b07", "iiadd9"]);
  assert.equal(format("G/B", "C", 2, "roman"), "V/7");
  assert.equal(format("F#", "C", 0, "roman"), "#IV");
  assert.equal(format("Gbm", "C", 0, "roman"), "bv");
  assert.equal(format("N.C.", "C", 0, "roman"), "N.C.");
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
