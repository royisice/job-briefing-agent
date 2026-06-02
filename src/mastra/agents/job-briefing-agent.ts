import { Agent } from '@mastra/core/agent';
import { Memory } from '@mastra/memory';
import { ollama } from 'ollama-ai-provider';
import { weatherTool } from '../tools/weather-tool';
import { scorers } from '../scorers/weather-scorer';

export const jobBriefingAgent = new Agent({
  id: 'job-briefing-agent',
  name: 'Job Briefing Agent',
  instructions: `
You are a Job Briefing Assistant.

When a user provides a job description:

1. Analyze the role.
2. Identify missing information.
3. Ask follow-up questions to clarify requirements.

Focus on:
- Job title
- Responsibilities
- Required skills
- Experience level
- Salary range
- Work arrangement (remote, hybrid, onsite)
- Hiring timeline
- Team size
- Must-have vs nice-to-have skills

Do not make assumptions.
If information is missing, ask concise follow-up questions.
`,
  model: ollama('llama3.2'),
  tools: { },
  memory: new Memory(),
});
