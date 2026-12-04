function normalize(value) {
  return value.normalize("NFKC").toLowerCase().replace(/ё/g, "е");
}
function tokenize(value) {
  return normalize(value).match(/[\p{L}\p{N}]+/gu) || [];
}

// Separate indices allow "готический" to remain both a property and a style.
function phraseIndex(entries = {}) {
  const root = new Map();
  for (const [id, forms] of Object.entries(entries)) {
    for (const form of forms) {
      let node = root;
      const words = tokenize(form);
      if (!words.length) throw new Error("Empty lexical form: " + id);
      for (const word of words) {
        if (!node.has(word)) node.set(word, new Map());
        node = node.get(word);
      }
      if (node.has(null) && node.get(null) !== id) {
        throw new Error("Duplicate phrase: " + form);
      }
      node.set(null, id);
    }
  }
  return root;
}

function scanPhrases(root, words, covered) {
  const found = new Set();
  for (let i = 0; i < words.length;) {
    let node = root, best = null, end = i;
    for (let j = i; j < words.length; j++) {
      node = node.get(words[j]);
      if (!node) break;
      if (node.has(null)) {
        best = node.get(null);
        end = j + 1;
      }
    }
    if (best === null) { i++; continue; }
    found.add(best);
    for (let j = i; j < end; j++) covered.add(j);
    i = end;
  }
  return [...found];
}

export function createParser(lexicon) {
  const index = new Map();
  for (const category of ["entities", "properties", "actions"]) {
    for (const [id, forms] of Object.entries(lexicon[category])) {
      for (const form of forms) {
        const word = normalize(form);
        if (index.has(word)) throw new Error(`Duplicate lexical form: ${word}`);
        index.set(word, {category, id});
      }
    }
  }
  const ignore = new Set(lexicon.ignore.map(normalize));
  const detailIndex = phraseIndex(lexicon.details);
  const styleIndex = phraseIndex(lexicon.styles);
  const extended = lexicon.details !== undefined || lexicon.styles !== undefined;
  return function parsePhrase(phrase) {
    if (typeof phrase !== "string") throw new TypeError("Phrase must be a string");
    const properties = new Set();
    const unknown = new Set();
    let entity = null;
    let action = null;
    const words = tokenize(phrase);
    const covered = new Set();
    const details = scanPhrases(detailIndex, words, covered);
    const styles = scanPhrases(styleIndex, words, covered);
    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      const entry = index.get(word);
      if (!entry) {
        if (!ignore.has(word) && !covered.has(i)) unknown.add(word);
        continue;
      }
      if (entry.category === "entities" && entity === null) entity = entry.id;
      if (entry.category === "actions" && action === null) action = entry.id;
      if (entry.category === "properties") properties.add(entry.id);
    }
    const result = {entity, properties:[...properties], action, unknown:[...unknown], fallback:entity === null};
    return extended ? {...result, style:styles[0] ?? null, details} : result;
  };
}
