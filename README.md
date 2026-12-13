# Chord Songbook

A single-page, responsive chord library with a searchable folder tree,
letter chords, Roman numeral chords, and semitone transposition. No build,
dependencies, backend, or account is needed to view it.

## Open the songbook

Open `index.html` in your browser, or visit your GitHub Pages site. Pick a song
from the song sidebar; its chart loads in place, not in another window. The
library shows your folders and subfolders as a collapsible tree, and the search
box filters songs by title or folder name. The library is a full-height sidebar
on the left of the page. Use the **«** button in its header to collapse it and
give the chart the full width, and the **☰** button in the top bar to
bring it back. On phone-sized screens the sidebar slides over the page instead;
it closes when you pick a song, tap outside it, or press Escape.

Each song selection starts in its written key with letter chords. The top bar
contains the notation selector, the current key, and the minus and plus buttons
for transposing. Changing notation keeps the current key. **Reset** restores the
written key but keeps the selected notation. Reloading starts with no song selected.

Use the **Dark mode** switch at the bottom of the sidebar to switch between light and dark.
The browser remembers your choice when local storage is available.

## Type a new song in VS Code

1. Copy `templates/song.js` into a folder under `songs`, using any folder and
   subfolder organization you prefer.
2. Edit the `id` (unique across all songs), `title`, `folder`, `key`, and `chart`.
   Set `folder` to the path below `songs`, for example `Originals/Acoustic`.
   Use `/` in this displayed folder label regardless of your operating system.
3. In `index.html`, add the song's relative script reference alongside the other
   song scripts, **before** `assets/songbook.js`:

   ```html
   <script src="songs/Your Folder/your-song.js"></script>
   ```

4. Save the files and reload the page. Folders and song titles are sorted
   automatically, and each `/` in `folder` becomes a nested folder in the tree. For a hosted site, commit and push the files to GitHub.

The script list is manual. GitHub Pages cannot discover folders or save edits
back to your repository. This website is a reader; author songs in VS Code.
Each song is a data file, not a separate HTML page. All listed songs load at
startup, so switching between songs needs no additional requests.

### Chart syntax

```text
{Verse}
[C]Place a chord [G/B]before a word
[Am7]Or in the mid[F]dle of a word

{Instrumental}
[C] [G/B] [Am7] [F]
```

- Put section names on their own line in braces. Blank lines separate passages.
- Put chords in square brackets before the associated word or syllable.
  You can write letter chords, Roman numerals, or both in the same chart.
  Chords stay above their lyric fragments as lines wrap on smaller screens.
- Plain lyrics and chord-only lines are supported.
- Keys can be major (`C`, `Bb`, `F#`) or minor (`Am`, `C#m`, `Bb minor`).
- Chords support sharps/flats, minor/major qualities, numeric extensions,
  `dim`, `aug`, `sus`, `add`, alterations such as `b9`, and slash bass notes.
  Examples: `Dm7`, `Cmaj7`, `F#dim`, `G7(b9)`, `C6/9`, `G/B`.
  Use `N.C.` or `NC` for no chord.
- Unsupported chords stay visible unchanged, with a warning. Correct the
  source rather than trusting an unrecognized symbol to transpose.
- The multiline chart uses JavaScript backticks. Escape a literal backtick as
  `` \` `` and a literal `${` as `\${`. Quotes, apostrophes, and HTML characters
  need no escaping; charts are rendered as text, not HTML.

### Roman numeral convention

For example, with `key: "C"`, write `[I] [V/7] [vi7] [IV]` instead of
`[C] [G/B] [Am7] [F]`. The display selector works either way.

Numerals are relative to the **written tonic and mode**: major keys use the major
scale and minor keys use the natural minor scale. Uppercase numerals are major chords and lowercase numerals
are minor chords. Chord labels use a serif font with a barred uppercase `I` and
a dotted lowercase `i`. Diminished chords use `°`, half-diminished chords (`m7b5`) use
`ø7`, and augmented chords use `+`. Other extensions are kept. Slash basses are
shown as Arabic scale degrees (`V/7`), which avoids confusion with secondary
dominants such as `V/V`:

| Written key | Chords | Roman numerals |
| --- | --- | --- |
| C | C Dm G/B Bdim G7 | I ii V/7 vii° V7 |
| Am | Am F C G | i VI III VII |

Use `/1` through `/7` for bass degrees, with an optional `b` or `#` accidental,
not secondary-dominant notation like `V/V`. The `6/9` extension stays intact
(`I6/9` or `I6/9/3` with a bass). In A minor, `Am/C` is `i/3` and `E7/G#`
is `V7/#7`: the raised seventh is marked relative to natural minor.

Accidentals use ASCII `b` and `#`. Enharmonic spelling matters: in C, `F#` is
`#IV` and `Gb` is `bV`. Transposition changes the displayed key and letter chords
but leaves the Roman numeral chart unchanged. Every rendering uses the original
chart, avoiding cumulative transposition errors.

## Host on GitHub Pages

1. Create a GitHub repository and upload this project's files, keeping
   `index.html` and `.nojekyll` at the repository root.
2. Under **Settings > Pages**, choose **Deploy from a branch**, select the
   branch containing your files, and select **/(root)**.
3. Save and wait for GitHub to publish the URL shown there.

No build workflow is required. Keep asset and song references relative (for
example `assets/songbook.css`, not `/assets/songbook.css`) so they work under
`https://<username>.github.io/<repository>/` and when opened locally.
Only include song content you have permission to publish.

## Validate

With Node.js installed, run the focused music tests:

```text
node --test tests/chords.test.js
```

For a manual UI check, open `index.html`, pick both examples from the library,
search, change notation, transpose, reset, and switch songs. Repeat at a
phone-sized viewport. Switch themes while a chart is open and reload to confirm
the theme is remembered. The nested folder example is in A minor.
