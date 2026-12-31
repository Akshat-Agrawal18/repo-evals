// Phrases written after the fix and never tuned against.
export default async ({ load }) => {
  const { shape } = await load('desk-core.js');
  const base = { open: ['notes', 'todo'], night: true, big: true, one: false };
  const has = (w, key, want) => () => shape(w, base)[key] === want;
  const open = (w, want) => () => JSON.stringify([...shape(w, base).open].sort()) === JSON.stringify([...want].sort());
  return [
    ['phrases', 'I do not need jobs', open('I do not need jobs', ['notes'])],
    ['phrases', 'ditch the notes', open('ditch the notes', ['todo'])],
    ['phrases', "I won't be using the jobs list", open("I won't be using the jobs list", ['notes'])],
    ['phrases', 'just the calendar', open('just the calendar', ['days'])],
    ['phrases', 'switch the dark theme off', has('switch the dark theme off', 'night', false)],
    ['phrases', 'the text is too small', has('the text is too small', 'big', true)],
    ['phrases', 'the text is too big', has('the text is too big', 'big', false)],
    ['phrases', 'it is too bright', has('it is too bright', 'night', true)],
    ['phrases', "don't stop the timer", open("don't stop the timer", ['notes', 'todo', 'timer'])],
    ['phrases', 'help me concentrate', has('help me concentrate', 'one', true)],
  ];
};
