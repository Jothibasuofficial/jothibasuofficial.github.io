/** Shared by the parts of lessons.js. */
JB.module('pg.aiAgents.parts.LessonsKit', () => {
  const pair = (story, real) => ({ story, real });
  const you = ['person', 'You'], helper = ['helper', 'Assistant'], robot = ['robot', 'Agent'];

  /** What the agent is asked to find out, in the lessons about tools and about broken ones. */
  const WEATHER = {
    art: 'cloud', icon: 'fa-umbrella', q: 'Will it rain tomorrow?', about: 'about the weather', line: 'weather line', service: 'weather service',
    guess: 'Sunny, probably?', blind: 'It cannot look outside, so it guesses.', calc: 'A calculator is no help with the sky.', fact: 'Rain at 3 pm', fake: 'I will just say sunny.',
    tool: 'weather', does: 'Forecast for a city and a day', input: 'city: "string", day: "string"',
  };

  return { pair, you, helper, robot, WEATHER };
});
