function tokens(text) {
  return text.toLowerCase().replace(/['’]/g, '').match(/[a-z0-9]+/g) || [];
}

// Consume each occurrence once, including repeated articles and prepositions.
function difference(words, other) {
  const remaining = [...other];
  return words.filter(word => {
    const index = remaining.indexOf(word);
    if (index < 0) return true;
    remaining.splice(index, 1);
    return false;
  });
}

export function compareSentence(sentence, transcript) {
  const target = tokens(sentence);
  const heard = tokens(transcript);
  // Longest common subsequence counts matches in sentence order.
  const lengths = Array(target.length + 1).fill(0);
  for (const word of heard) {
    let previous = 0;
    for (let i = 1; i <= target.length; i++) {
      const above = lengths[i];
      lengths[i] = word === target[i - 1] ? previous + 1 : Math.max(above, lengths[i - 1]);
      previous = above;
    }
  }
  const matches = lengths[target.length];
  const missing = difference(target, heard);
  return {
    score: Math.round(100 * matches / Math.max(1, target.length, heard.length)),
    missing,
    extra: difference(heard, target),
    outOfOrder: matches < target.length - missing.length,
  };
}
