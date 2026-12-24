import test from 'node:test';
import assert from 'node:assert/strict';
import { createLoader } from './support/loadTs.mjs';

const { isActionRequest } = createLoader()('src/features/ai/services/actionDraft.ts');

test('questions about saved data are not treated as requests to change it', () => {
  const questions = [
    'What is my schedule tomorrow?',
    'How many marks do I need to make 8.5 SGPA?',
    'How do I add a subject',
    'Can I cancel a class here?',
    'If I mark myself absent today, what happens?',
    'What happens if I was absent for the lab?',
    'I was absent yesterday, how many can I still miss?',
    'Should I study for the exam first?',
    'Which exams are set for next week?',
    'Is my timetable complete?',
    'Can you tell me how to change my target?',
    'Can you show my schedule for tomorrow?',
    'I missed CN today, can I skip tomorrow?',
    'Is Friday a holiday?',
  ];
  for (const text of questions) assert.equal(isActionRequest(text), false, text);
});

test('everyday requests that only sound like changes are answered as questions', () => {
  const requests = [
    'Hello',
    'Schedule for tomorrow',
    'Changes in my attendance this month',
    'Explain set theory',
    'Make a study plan for my exam',
    'Create a table of my grades',
    'Edit my essay introduction',
    'Show which classes were cancelled',
    'Make it shorter',
    'Show me everything in my app',
  ];
  for (const text of requests) assert.equal(isActionRequest(text), false, text);
});

test('requests to change saved data are recognised however they are phrased', () => {
  const requests = [
    'Add Physics and Chemistry',
    'please delete that one',
    'Can you add these subjects?',
    'Could you please mark me absent for today?',
    "I'd like to move Monday's lab to Friday",
    'I need to add a quiz on Friday',
    'Okay, save them',
    'Here is my timetable. Put the classes in my app',
    'I need this in the app',
    'Set my attendance target to 80',
    'Switch to dark mode',
    'Show my schedule and cancel the lab',
    "I'm absent today",
    'Schedule an exam for Friday',
    'Change it to 3 pm',
    'I missed CN today',
    "I'll skip the lab tomorrow",
    'Friday is a holiday',
    'cancel oom on wednesday',
    'What is due today? Also reschedule the quiz to Friday.',
  ];
  for (const text of requests) assert.equal(isActionRequest(text), true, text);
});
