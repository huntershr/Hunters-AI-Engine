const test = require('node:test');
const assert = require('node:assert');
const { build } = require('../src/prompts/promptBuilder');
const { complete } = require('../src/llm/llmClient');
const { buildMarkdown } = require('../src/knowledge/knowledgeSaver');

const skill = { role: 'writes a job posting', output: '' };
const run = async (md, extra = {}) => JSON.parse(await complete(build({
  skill, knowledge: { combined: md }, inputs: { title: 'Drone Operator', industry: 'Technology' }, ...extra,
})));

test('additional context reaches the prompt', () => {
  const p = build({ skill, knowledge: { combined: '' }, context: { additionalContext: 'New Cairo campus' } });
  assert.match(p.systemPrompt, /Additional Context: New Cairo campus/);
});

test('a saved (learned) file keeps skills, deal breakers and nice to have when read back', async () => {
  const md = buildMarkdown({
    title: 'Drone Operator', summary: 'Operates unmanned aircraft for survey missions.',
    responsibilities: ['Conduct pre-flight checks on every aircraft'], competencies: ['Safety awareness in all operations'],
    qualifications: "Bachelor's degree in Aviation. At least 2 years of experience.",
    requirements: { skills: ['UAV piloting', 'Flight planning'] }, deal_breakers: ['UAV piloting'], nice_to_have: ['GIS'],
  });
  const out = await run(md);
  assert.deepStrictEqual(out.requirements.skills, ['UAV piloting', 'Flight planning']);
  assert.deepStrictEqual(out.deal_breakers, ['UAV piloting']);
  assert.deepStrictEqual(out.nice_to_have, ['GIS']);
  assert.strictEqual(out.qualification_items.length, 2);
});
