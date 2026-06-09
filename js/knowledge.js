/* ─────────────────────────────────────────────
   ARIA Knowledge Module
   Wikipedia API + built-in joke bank
   ───────────────────────────────────────────── */
window.ARIA = window.ARIA || {};

ARIA.Knowledge = (() => {
  const JOKES = [
    "Why don't scientists trust atoms? Because they make up everything! 😄",
    "I told my wife she was drawing her eyebrows too high. She looked surprised! 😲",
    "Why do we tell actors to 'break a leg'? Because every play has a cast! 🎭",
    "What do you call a fake noodle? An impasta! 🍝",
    "How do you organize a space party? You planet! 🌍",
    "I'm reading a book about anti-gravity. It's impossible to put down! 📚",
    "Why did the scarecrow win an award? He was outstanding in his field! 🌾",
    "What do you call cheese that isn't yours? Nacho cheese! 🧀",
    "Did you hear about the mathematician afraid of negative numbers? He'll stop at nothing to avoid them! ➕",
    "Why can't you give Elsa a balloon? Because she'll let it go! 🎈",
    "I asked my dog what 2 minus 2 is. He said nothing. 🐕",
    "What do you call a sleeping dinosaur? A dino-snore! 🦕",
    "Why did the bicycle fall over? Because it was two-tired! 🚲",
    "I only know 25 letters of the alphabet. I don't know why! 😂",
    "Why can't an elephant use a computer? Because it's afraid of the mouse! 🐘",
  ];

  async function search(query) {
    /* Search Wikipedia */
    const searchRes  = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&format=json&origin=*&srlimit=1`
    );
    const searchData = await searchRes.json();

    if (!searchData.query.search.length) {
      return `I couldn't find information about "${query}". Try rephrasing or ask something else!`;
    }

    const title = searchData.query.search[0].title;

    /* Get page summary */
    const sumRes  = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`
    );
    const sumData = await sumRes.json();

    if (sumData.extract) {
      let text = sumData.extract;
      if (text.length > 450) text = text.substring(0, 450).trimEnd() + '…';
      return `📚 ${sumData.title}\n${text}\n\n(Source: Wikipedia)`;
    }

    return `I found a Wikipedia article titled "${title}" but couldn't extract a summary.`;
  }

  function getJoke() {
    return JOKES[Math.floor(Math.random() * JOKES.length)];
  }

  return { search, getJoke };
})();
