function normalize(value) {
  return value.normalize("NFKC").toLowerCase().replace(/ё/g, "е");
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
  return function parsePhrase(phrase) {
    if (typeof phrase !== "string") throw new TypeError("Phrase must be a string");
    const properties = new Set();
    const unknown = new Set();
    let entity = null;
    let action = null;
    const words = normalize(phrase).match(/[\p{L}\p{N}]+/gu) || [];
    for (const word of words) {
      const entry = index.get(word);
      if (!entry) {
        if (!ignore.has(word)) unknown.add(word);
        continue;
      }
      if (entry.category === "entities" && entity === null) entity = entry.id;
      if (entry.category === "actions" && action === null) action = entry.id;
      if (entry.category === "properties") properties.add(entry.id);
    }
    return {entity, properties:[...properties], action, unknown:[...unknown], fallback:entity === null};
  };
}
