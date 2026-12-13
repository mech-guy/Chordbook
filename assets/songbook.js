(function () {
  "use strict";

  const themeToggle = document.getElementById("theme-toggle");
  const themeStorageKey = "songbook-theme";

  function setTheme(dark) {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    themeToggle.setAttribute("aria-checked", String(dark));
  }

  try {
    setTheme(window.localStorage.getItem(themeStorageKey) === "dark");
  } catch (error) {
    if (error.name !== "SecurityError") throw error;
    console.warn("Could not read the saved songbook theme.", error);
  }
  themeToggle.addEventListener("click", () => {
    const dark = themeToggle.getAttribute("aria-checked") !== "true";
    setTheme(dark);
    try {
      window.localStorage.setItem(themeStorageKey, dark ? "dark" : "light");
    } catch (error) {
      if (error.name !== "SecurityError" && error.name !== "QuotaExceededError") throw error;
      console.warn("Could not save the songbook theme.", error);
    }
  });
  themeToggle.hidden = false;

  const app = document.querySelector(".app");
  const sidebar = document.getElementById("sidebar");
  const sidebarOpen = document.getElementById("sidebar-open");
  const sidebarClose = document.getElementById("sidebar-close");
  const backdrop = document.getElementById("sidebar-backdrop");
  // Below this width the sidebar becomes an overlay drawer instead of a docked column.
  const drawer = window.matchMedia("(max-width: 40rem)");

  function setSidebar(open, moveFocus) {
    app.dataset.sidebar = open ? "open" : "closed";
    sidebarOpen.setAttribute("aria-expanded", String(open));
    if (moveFocus) (open ? document.getElementById("song-search") : sidebarOpen).focus();
  }
  sidebarOpen.addEventListener("click", () => setSidebar(true, true));
  sidebarClose.addEventListener("click", () => setSidebar(false, true));
  backdrop.addEventListener("click", () => setSidebar(false, false));
  sidebar.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && drawer.matches) setSidebar(false, true);
  });
  drawer.addEventListener("change", (event) => setSidebar(!event.matches, false));
  setSidebar(!drawer.matches, false);
  sidebarOpen.hidden = false;
  sidebarClose.hidden = false;

  const tree = document.getElementById("song-tree");
  const search = document.getElementById("song-search");
  const count = document.getElementById("song-count");
  const errors = document.getElementById("library-errors");
  const controls = document.getElementById("chart-controls");
  const notation = document.getElementById("notation");
  const keyOutput = document.getElementById("current-key");
  const article = document.getElementById("song");
  const empty = document.getElementById("empty-state");
  const chart = document.getElementById("chart");
  const warnings = document.getElementById("chart-warnings");
  const music = window.SongbookChords;
  const libraryErrors = [...window.songbookLoadErrors];
  const songs = new Map();
  let active = null;
  let offset = 0;

  function showLibraryErrors() {
    errors.textContent = libraryErrors.join("\n");
    errors.hidden = libraryErrors.length === 0;
  }

  if (!music) {
    libraryErrors.push("The chord reader could not load. Check the shared script references.");
    showLibraryErrors();
    return;
  }

  for (const [index, song] of window.songbookSongs.entries()) {
    const required = ["id", "title", "folder", "key", "chart"];
    if (!song || required.some((field) => typeof song[field] !== "string" || !song[field].trim())) {
      libraryErrors.push("Song entry " + (index + 1) + " needs a nonempty id, title, folder, key, and chart.");
      continue;
    }
    const key = music.parseKey(song.key);
    if (!key) {
      libraryErrors.push('Invalid written key for "' + song.title + '": ' + song.key);
      continue;
    }
    if (songs.has(song.id)) {
      libraryErrors.push('Duplicate song id "' + song.id + '". Give each song a unique id.');
      continue;
    }
    songs.set(song.id, { ...song, parsedKey: key });
  }

  const root = { folders: new Map(), songs: [] };
  for (const song of songs.values()) {
    let node = root;
    for (const part of song.folder.split("/").map((name) => name.trim()).filter(Boolean)) {
      if (!node.folders.has(part)) node.folders.set(part, { folders: new Map(), songs: [] });
      node = node.folders.get(part);
    }
    node.songs.push(song);
  }

  const songButtons = new Map();
  function buildList(node) {
    const list = document.createElement("ul");
    for (const name of [...node.folders.keys()].sort((a, b) => a.localeCompare(b))) {
      const item = document.createElement("li");
      item.className = "folder";
      const details = document.createElement("details");
      details.open = true;
      const summary = document.createElement("summary");
      summary.textContent = name;
      details.append(summary, buildList(node.folders.get(name)));
      item.append(details);
      list.append(item);
    }
    for (const song of [...node.songs].sort((a, b) => a.title.localeCompare(b.title))) {
      const item = document.createElement("li");
      item.className = "song-item";
      const button = document.createElement("button");
      button.type = "button";
      button.className = "song-link";
      button.textContent = song.title;
      button.addEventListener("click", () => selectSong(song.id));
      songButtons.set(song.id, button);
      item.append(button);
      list.append(item);
    }
    return list;
  }
  tree.append(buildList(root));

  function filterSongs() {
    const query = search.value.trim().toLowerCase();
    let visible = 0;
    for (const [id, button] of songButtons) {
      const song = songs.get(id);
      const match = !query || (song.title + " " + song.folder).toLowerCase().includes(query);
      button.parentElement.hidden = !match;
      if (match) visible++;
    }
    for (const details of tree.querySelectorAll("details")) {
      details.parentElement.hidden = !details.querySelector(".song-item:not([hidden])");
      if (query) details.open = true;
    }
    count.textContent = query
      ? visible + " of " + songs.size + " songs match"
      : songs.size + (songs.size === 1 ? " song" : " songs");
  }
  search.addEventListener("input", filterSongs);
  search.value = "";
  filterSongs();

  if (songs.size === 0) {
    libraryErrors.push("No usable songs were loaded. Add song files and their script references to the index.");
  }
  showLibraryErrors();

  function chordText(symbol, lineNumber, messages) {
    const chord = music.parseChord(symbol, active.parsedKey);
    if (!chord) {
      messages.add("Line " + lineNumber + ": unrecognized chord [" + symbol + "]; left unchanged.");
      return symbol;
    }
    return music.formatChord(chord, active.parsedKey, offset, notation.value);
  }

  function addFragment(word, symbol, lyric, lineNumber, messages) {
    const fragment = document.createElement("span");
    fragment.className = "fragment";
    const chord = document.createElement("span");
    chord.className = "chord";
    chord.textContent = symbol === null ? "\u00a0" : chordText(symbol, lineNumber, messages);
    const text = document.createElement("span");
    text.className = "lyric";
    text.textContent = lyric || "\u00a0";
    fragment.append(chord, text);
    word.append(fragment);
    return text;
  }

  function renderLine(text, lineNumber, messages) {
    const line = document.createElement("div");
    line.className = "chart-line";
    if (!text.trim()) {
      line.classList.add("blank-line");
      line.setAttribute("aria-hidden", "true");
      return line;
    }
    const section = /^\s*\{([^{}]+)\}\s*$/.exec(text);
    if (section) {
      const heading = document.createElement("h3");
      heading.textContent = section[1];
      line.append(heading);
      return line;
    }
    const chordOnly = text.replace(/\[[^\]]*\]/g, "").trim() === "";
    if (chordOnly) line.classList.add("chord-only");
    let word = document.createElement("span");
    word.className = "word";
    let lyric = null;
    let hasLyrics = false;

    function flushWord() {
      if (word.childNodes.length) line.append(word);
      word = document.createElement("span");
      word.className = "word";
      lyric = null;
      hasLyrics = false;
    }

    const tokens = text.match(/\[[^\]]*\]|[^\[\s]+|\s+|\[/g) || [];
    for (const token of tokens) {
      if (/^\s+$/.test(token)) {
        if (hasLyrics || chordOnly) flushWord();
      } else if (token.startsWith("[") && token.endsWith("]")) {
        if (chordOnly) flushWord();
        lyric = addFragment(word, token.slice(1, -1), "", lineNumber, messages);
      } else {
        if (token.includes("[") || token.includes("]")) {
          messages.add("Line " + lineNumber + ": unmatched chord bracket; check the source chart.");
        }
        if (!lyric) lyric = addFragment(word, null, token, lineNumber, messages);
        else lyric.textContent = (lyric.textContent === "\u00a0" ? "" : lyric.textContent) + token;
        hasLyrics = true;
      }
    }
    flushWord();
    return line;
  }

  function render() {
    if (!active) return;
    keyOutput.textContent = "Key: " + music.keyName(music.targetKey(active.parsedKey, offset));
    const messages = new Set();
    const content = document.createDocumentFragment();
    active.chart.replace(/\r\n?/g, "\n").split("\n").forEach((line, index) => {
      content.append(renderLine(line, index + 1, messages));
    });
    chart.replaceChildren(content);
    warnings.textContent = [...messages].join("\n");
    warnings.hidden = messages.size === 0;
  }

  function selectSong(id) {
    active = songs.get(id) || null;
    offset = 0;
    notation.value = "letters";
    controls.disabled = !active;
    article.hidden = !active;
    empty.hidden = Boolean(active);
    chart.replaceChildren();
    warnings.hidden = true;
    keyOutput.textContent = "Key: --";
    for (const [songId, button] of songButtons) {
      if (songId === id) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    }
    if (!active) return;
    const title = document.getElementById("song-title");
    title.textContent = active.title;
    document.getElementById("song-folder").textContent = active.folder;
    document.getElementById("written-key").textContent = "Written key: " + music.keyName(active.parsedKey);
    render();
    if (drawer.matches) {
      setSidebar(false, false);
      title.focus({ preventScroll: true });
    }
  }

  notation.addEventListener("change", render);
  document.getElementById("transpose-down").addEventListener("click", () => {
    offset = (offset + 11) % 12;
    render();
  });
  document.getElementById("transpose-up").addEventListener("click", () => {
    offset = (offset + 1) % 12;
    render();
  });
  document.getElementById("reset-key").addEventListener("click", () => {
    offset = 0;
    render();
  });
  // Browsers can restore form values on reload; every visit starts unselected.
  notation.value = "letters";
})();
