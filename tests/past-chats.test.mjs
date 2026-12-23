import assert from 'node:assert/strict';
import test from 'node:test';
import { createLoader } from './support/loadTs.mjs';

const { getTitle, limitChats, putChat } = createLoader()('src/features/ai/chats/savedChat.ts');
const NOW = new Date(2026, 11, 22, 10, 42);
const photo = { mimeType: 'image/png', data: 'x'.repeat(5000), uri: 'data:' };
const question = (content, extra = {}) => ({ id: content, role: 'user', content, ...extra });
const answer = (content, extra = {}) => ({ id: `re ${content}`, role: 'assistant', content, provider: 'claude', ...extra });

test('a chat is saved without its photo and without an unfinished answer', () => {
  const [chat] = putChat([], 'a', [question('Read this', { image: photo }), answer('Work', { pending: true, question: { photo } })], NOW);
  assert.equal(chat.messages.length, 1);
  assert.equal(chat.messages[0].hadPhoto, true);
  assert.ok(!JSON.stringify(chat).includes(photo.data));
});

test('continuing a chat moves it to the top and keeps its title', () => {
  const first = putChat([], 'a', [question('What is a hash table?'), answer('A map.')], NOW);
  const both = putChat(first, 'b', [question('Hello')], NOW);
  const continued = putChat(both, 'a', [question('What is a hash table?'), answer('A map.'), question('And a tree?')], NOW);
  assert.deepEqual(continued.map(({ id, title }) => [id, title]), [['a', 'What is a hash table?'], ['b', 'Hello']]);
  assert.equal(putChat(continued, 'b', [question('Hello')], new Date()), continued, 'only looking at a chat changes nothing');
  assert.equal(putChat(continued, 'c', [], NOW), continued, 'an empty chat is not saved');
});

test('titles are short and end at a word', () => {
  assert.equal(getTitle([question('  How many\nclasses can I skip?  ')]), 'How many classes can I skip?');
  const long = getTitle([question('Please explain the difference between a process and a thread in simple words')]);
  assert.equal(long, 'Please explain the difference between a process and a thread…');
  assert.equal(getTitle([question('')]), 'Photo');
});

test('old chats make room, but the newest is always kept', () => {
  const chat = (id, size) => ({ id, title: id, updatedAt: NOW.toISOString(), messages: [answer('x'.repeat(size))] });
  assert.equal(limitChats(Array.from({ length: 80 }, (_, index) => chat(String(index), 10))).length, 50);
  assert.deepEqual(limitChats([chat('new', 2_000_000), chat('old', 10)]).map(({ id }) => id), ['new']);
});
