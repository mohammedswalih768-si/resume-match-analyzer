// Keep punctuation that distinguishes technical terms like C++, C# and .NET.
const Matcher = (() => {
  const ignore = new Set(`a an and are as at be by for from has have in into is it of on or our
    that the their this to us we will with you your can must should may who all any other such
    job description candidate role work working team required requirements preferred qualifications
    skills experience years year responsibilities looking seeking include including ability strong knowledge
    understanding using use good excellent new join related plus able more hands need position
    ideal minimum based relevant also well support company opportunity degree field least
    develop build create maintain ensure familiar familiarity proven`.split(/\s+/));

  function tokens(input) {
    const words = input.normalize('NFKC').toLowerCase()
      .match(/\.?[\p{L}\p{N}]+(?:\.[\p{L}\p{N}]+)*(?:\+\+|#)?/gu) || [];
    return words.map(word => word === 'nodejs' ? 'node.js' : word);
  }

  // Pad both sides to match complete tokens or contiguous phrases.
  const index = input => ' ' + tokens(input).join(' ') + ' ';
  const contains = (text, term) => text.includes(' ' + term + ' ');

  function suggest(job) {
    const counts = new Map();
    for (const word of tokens(job)) {
      if (ignore.has(word) || !/\p{L}/u.test(word) || word.length > 60) continue;
      counts.set(word, (counts.get(word) || 0) + 1);
    }
    return [...counts.keys()].sort((a,b) => counts.get(b) - counts.get(a)).slice(0,40);
  }

  function compare(resume, terms) {
    const text = index(resume);
    const found = [], missing = [];
    for (const term of new Set(terms)) {
      (contains(text,term) ? found : missing).push(term);
    }
    const total = found.length + missing.length;
    return {found, missing, total, score: total ? Math.round(100 * found.length / total) : null};
  }

  return {suggest, compare, index, contains};
})();
if (typeof module !== 'undefined') module.exports = Matcher;
