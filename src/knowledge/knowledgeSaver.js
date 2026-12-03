// Saves LLM-generated job post responses as knowledge files
// so Phase 1 can handle the same role next time without LLM

const fs   = require('fs').promises;
const path = require('path');
const { normalizeIndustry } = require('./normalizeIndustry');
const { normalizeRole }     = require('./providers/markdownProvider');

async function saveGeneratedKnowledge(industry, role, data) {
  try {
    // Same slug the reader uses, so a saved file is found again (including Arabic and punctuated titles).
    const normalized = normalizeRole(role).replace(/[\/\\\0]/g, '-');
    const dir        = path.join(__dirname, '../../knowledge/jobs', normalizeIndustry(industry));
    const filePath   = path.join(dir, `${normalized}.md`);

    // Don't overwrite existing hand-crafted knowledge files
    try {
      await fs.access(filePath);
      console.log(`[KnowledgeSaver] File already exists, skipping: ${filePath}`);
      return false;
    } catch {
      // File doesn't exist — safe to create
    }

    await fs.mkdir(dir, { recursive: true });

    const md = buildMarkdown(data);
    await fs.writeFile(filePath, md, 'utf-8');
    console.log(`[KnowledgeSaver] Saved new knowledge file: ${filePath}`);
    return true;

  } catch (err) {
    console.error(`[KnowledgeSaver] Failed to save: ${err.message}`);
    return false;
  }
}

function buildMarkdown(data) {
  const lines = [];
  const list = (heading, items) => {
    if (Array.isArray(items) && items.length) lines.push(`## ${heading}`, ...items.map(i => `- ${i}`), '');
  };
  lines.push(`<!-- generated: ${new Date().toISOString()} -->`);
  lines.push('');
  lines.push(`# ${data.title}`);
  lines.push('');
  lines.push('## Summary');
  lines.push(data.summary || '');
  lines.push('');
  lines.push('## Responsibilities');
  (data.responsibilities || []).forEach(r => lines.push(`- ${r}`));
  lines.push('');
  lines.push('## Core Competencies');
  (data.competencies || []).forEach(c => lines.push(`- ${c}`));
  lines.push('');
  lines.push('## Qualifications');
  const quals = String(data.qualifications || '').split(/(?<!e\.g\.)(?<=\.)\s+(?=[A-Z])|\r?\n/).filter(q => q.trim());
  quals.forEach(q => lines.push(`- ${q.trim()}`));
  lines.push('');
  list('Required Skills', data.requirements && data.requirements.skills);
  list('Essential (Deal Breaker)', data.deal_breakers);
  list('Nice to Have', data.nice_to_have);
  return lines.join('\n');
}

module.exports = { saveGeneratedKnowledge, buildMarkdown };
