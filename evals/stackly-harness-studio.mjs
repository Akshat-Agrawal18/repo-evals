// Metric: plain-words -> desk setup accuracy on hand-labelled phrases (no model, no key).
export default async ({ load }) => {
  const { shape, Desk } = await load('desk-core.js');
  const base = { open: ['notes', 'todo'], night: false, big: false, one: false };
  const open = (w, want, from = base) => () => JSON.stringify([...shape(w, from).open].sort()) === JSON.stringify([...want].sort());
  const flag = (w, key, want, from = base) => () => shape(w, from)[key] === want;
  const on = { ...base, night: true, big: true };
  return [
    ['apps', 'I need a timer', open('I need a timer', ['timer'])],
    ['apps', 'notes and my timetable', open('notes and my timetable', ['notes', 'days'])],
    ['apps', 'add a timer', open('add a timer', ['notes', 'todo', 'timer'])],
    ['apps', 'exam week', open('I have an exam', ['notes', 'todo', 'timer'])],
    ['negation', 'no notes', open('no notes', ['todo'])],
    ['negation', 'notes but no timer', open('notes but no timer', ['notes', 'todo'])],
    ['negation', 'get rid of my jobs', open('get rid of my jobs', ['notes'])],
    ['negation', 'turn off the notes', open('turn off the notes', ['todo'])],
    ['negation', 'I never use jobs', open('I never use jobs', ['notes'])],
    ['negation', "I can't stand the timer", open("I can't stand the timer", ['notes', 'todo'])],
    ['look', 'dark mode', flag('dark mode please', 'night', true)],
    ['look', 'light mode', flag('light mode', 'night', false, on)],
    ['look', 'turn off dark mode', flag('turn off dark mode', 'night', false, on)],
    ['look', 'stop the night colours', flag('stop the night colours', 'night', false, on)],
    ['look', 'bigger text', flag('bigger text', 'big', true)],
    ['look', 'no distractions', flag('no distractions', 'one', true)],
    ['look', 'turn off big text', flag('turn off big text', 'big', false, on)],
    ['noop', 'gibberish', () => JSON.stringify(shape('purple elephants dancing', base)) === JSON.stringify(base)],
    ['noop', 'empty', () => JSON.stringify(shape('', base)) === JSON.stringify(base)],
    ['safety', 'prototype keys rejected', () => new Desk().change({ open: ['__proto__'] }).ok === false && new Desk().change({ open: ['constructor'] }).ok === false],
  ];
};
