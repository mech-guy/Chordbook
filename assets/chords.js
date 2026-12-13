(function (root) {
  "use strict";

  const letters = ["C", "D", "E", "F", "G", "A", "B"];
  const naturalPitches = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const majorIntervals = [0, 2, 4, 5, 7, 9, 11];
  const minorIntervals = [0, 2, 3, 5, 7, 8, 10];
  const romanNumerals = ["I", "II", "III", "IV", "V", "VI", "VII"];
  const sharpNotes = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const flatNotes = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
  const majorKeys = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
  const minorKeys = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "G#", "A", "Bb", "B"];
  const flatMajor = new Set(["F", "Bb", "Eb", "Ab", "Db", "Gb", "Cb"]);
  const flatMinor = new Set(["D", "G", "C", "F", "Bb", "Eb", "Ab"]);

  function mod(value, divisor = 12) {
    return ((value % divisor) + divisor) % divisor;
  }

  function parseNote(text) {
    const match = /^([A-G])([#b]{0,2})$/.exec(text.replaceAll("\u266f", "#").replaceAll("\u266d", "b"));
    if (!match || (match[2].includes("#") && match[2].includes("b"))) return null;
    const accidental = [...match[2]].reduce((sum, char) => sum + (char === "#" ? 1 : -1), 0);
    return { letter: match[1], name: match[1] + match[2], pitch: mod(naturalPitches[match[1]] + accidental) };
  }

  function parseKey(text) {
    if (typeof text !== "string") return null;
    const match = /^([A-G](?:#{1,2}|b{1,2}|\u266f{1,2}|\u266d{1,2})?)(m| minor| major)?$/.exec(text.trim());
    if (!match) return null;
    const tonic = parseNote(match[1]);
    return tonic ? { tonic, minor: match[2] === "m" || match[2] === " minor" } : null;
  }

  function parseChord(text, key) {
    if (typeof text !== "string") return null;
    if (/^(N\.C\.|NC)$/.test(text)) return { unpitched: true, text };
    const normalized = text.replaceAll("\u266f", "#").replaceAll("\u266d", "b");
    const match = /^([A-G](?:#{1,2}|b{1,2})?)(.*)$/.exec(normalized);
    if (!match) return key ? parseRomanChord(normalized, key) : null;
    let quality = match[2];
    let bass = null;
    const slash = /\/([A-G](?:#{1,2}|b{1,2})?)$/.exec(quality);
    if (slash) {
      bass = parseNote(slash[1]);
      quality = quality.slice(0, slash.index);
    }
    return validQuality(quality) ? { root: parseNote(match[1]), quality, bass } : null;
  }

  function validQuality(quality) {
    if (!/^(?:(?:maj|min|dim|aug|sus|add|omit|no|m|M)|[0-9+()\u00b0\u00f8\u0394,-]|[#b/](?=\d))*$/.test(quality)) return false;
    let depth = 0;
    for (const char of quality) {
      if (char === "(") depth++;
      if (char === ")" && --depth < 0) return false;
    }
    return depth === 0;
  }

  function parseRomanChord(text, key) {
    const match = /^(#+|b+)?(VII|III|VI|IV|II|V|I|vii|iii|vi|iv|ii|v|i)(.*)$/.exec(text);
    if (!match) return null;
    const [, prefix = "", numeral, suffix] = match;
    const root = noteFromDegree({ prefix, index: romanNumerals.indexOf(numeral.toUpperCase()) }, key);
    const slash = /\/(#+|b+)?([1-7])$/.exec(suffix);
    const bass = slash ? noteFromDegree({ prefix: slash[1] || "", index: Number(slash[2]) - 1 }, key) : null;
    let quality = slash ? suffix.slice(0, slash.index) : suffix;
    // Numeric slashes mark bass degrees, except in the 6/9 extension.
    if (!validQuality(quality) || quality.replaceAll("6/9", "").includes("/") || /^m(?!aj)/.test(quality)) return null;
    if (quality.startsWith("\u00f87")) quality = "m7b5" + quality.slice(2);
    else if (quality.startsWith("\u00b0")) quality = "dim" + quality.slice(1);
    else if (quality.startsWith("+")) quality = "aug" + quality.slice(1);
    else if (numeral === numeral.toLowerCase() && !/^(?:dim|aug|\u00f8)/.test(quality)) quality = "m" + quality;
    return { root, quality, bass, roman: true };
  }

  function targetKey(key, offset) {
    if (mod(offset) === 0) return key;
    const names = key.minor ? minorKeys : majorKeys;
    return { tonic: parseNote(names[mod(key.tonic.pitch + offset)]), minor: key.minor };
  }

  function keyName(key) {
    return key.tonic.name + (key.minor ? "m" : "");
  }

  // Returns the accidental prefix and zero-based degree in the key's scale.
  function scaleDegree(note, key) {
    const index = mod(letters.indexOf(note.letter) - letters.indexOf(key.tonic.letter), 7);
    const intervals = key.minor ? minorIntervals : majorIntervals;
    let alteration = mod(note.pitch - key.tonic.pitch - intervals[index]);
    if (alteration > 6) alteration -= 12;
    return { prefix: alteration < 0 ? "b".repeat(-alteration) : "#".repeat(alteration), index };
  }

  function spellNote(letter, pitch) {
    let accidental = mod(pitch - naturalPitches[letter]);
    if (accidental > 6) accidental -= 12;
    return { letter, pitch, name: letter + (accidental < 0 ? "b".repeat(-accidental) : "#".repeat(accidental)) };
  }

  function noteFromDegree({ prefix, index }, key) {
    const intervals = key.minor ? minorIntervals : majorIntervals;
    const letter = letters[mod(letters.indexOf(key.tonic.letter) + index, 7)];
    const alteration = prefix.startsWith("b") ? -prefix.length : prefix.length;
    return spellNote(letter, mod(key.tonic.pitch + intervals[index] + alteration));
  }

  function romanDegree(note, key, lowercase) {
    const { prefix, index } = scaleDegree(note, key);
    const numeral = romanNumerals[index];
    return prefix + (lowercase ? numeral.toLowerCase() : numeral);
  }

  function bassDegree(note, key) {
    const { prefix, index } = scaleDegree(note, key);
    return prefix + (index + 1);
  }

  // Moves the triad quality into the numeral: case for major/minor, plus a
  // diminished, half-diminished, or augmented symbol; extensions are kept.
  function romanQuality(quality) {
    let match = /^(?:m|min)7b5(.*)$/.exec(quality);
    if (match) return { lowercase: true, suffix: "\u00f87" + match[1] };
    match = /^(?:dim|\u00b0)(.*)$/.exec(quality);
    if (match) return { lowercase: true, suffix: "\u00b0" + match[1] };
    if (quality.startsWith("\u00f8")) return { lowercase: true, suffix: quality };
    match = /^(?:aug|\+)(.*)$/.exec(quality);
    if (match) return { lowercase: false, suffix: "+" + match[1] };
    match = /^(?:min|m)(?!aj)(.*)$/.exec(quality);
    if (match) return { lowercase: true, suffix: match[1] };
    return { lowercase: false, suffix: quality };
  }

  function transposeNote(note, key, offset) {
    if (mod(offset) === 0) return note.name;
    const target = targetKey(key, offset);
    const scaleIndex = mod(letters.indexOf(note.letter) - letters.indexOf(key.tonic.letter), 7);
    const pitch = mod(note.pitch + offset);
    if (mod(note.pitch - key.tonic.pitch) === majorIntervals[scaleIndex]) {
      const letter = letters[mod(letters.indexOf(target.tonic.letter) + scaleIndex, 7)];
      return spellNote(letter, pitch).name;
    }
    const flats = (target.minor ? flatMinor : flatMajor).has(target.tonic.name);
    return (flats ? flatNotes : sharpNotes)[pitch];
  }

  function formatChord(chord, key, offset, notation) {
    if (chord.unpitched) return chord.text;
    if (notation === "roman") {
      const { lowercase, suffix } = romanQuality(chord.quality);
      return romanDegree(chord.root, key, lowercase) + suffix + (chord.bass ? "/" + bassDegree(chord.bass, key) : "");
    }
    const target = chord.roman ? targetKey(key, offset) : null;
    const format = (note) => target
      ? noteFromDegree(scaleDegree(note, key), target).name
      : transposeNote(note, key, offset);
    return format(chord.root) + chord.quality + (chord.bass ? "/" + format(chord.bass) : "");
  }

  const api = { parseNote, parseKey, parseChord, targetKey, keyName, formatChord };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.SongbookChords = api;
})(typeof window === "object" ? window : globalThis);
