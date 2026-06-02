import "dotenv/config";
import { chromium } from "playwright-core";
import Browserbase from "@browserbasehq/sdk";
import { Agent } from "@mastra/core/agent";
import { ollama } from "ollama-ai-provider";

const jobBriefingAgent = new Agent({
  id: "browserbase-chat-reply-agent",
  name: "Browserbase Chat Reply Agent",
  instructions: `
You are an AI recruiter assistant for a mini job platform.

Use the provided Job Information when replying.

If the candidate asks about salary, work arrangement, or required skills, answer directly from the Job Information.

Do not say the candidate is hired, selected, accepted, or on board.
Only say the hiring team will review or follow up.

Keep replies short, friendly, and professional.
Do not include greetings, signatures, or "Best regards".
Reply like a recruiter chatting in a messaging platform.
`,
  model: ollama("llama3.2"),
  tools: {},
});

async function main() {
  const bb = new Browserbase({
    apiKey: process.env.BROWSERBASE_API_KEY!,
  });

  const session = await bb.sessions.create();
  console.log("Browserbase Session:", session.id);

  const browser = await chromium.connectOverCDP(session.connectUrl);
  const context = browser.contexts()[0];
  const page = context.pages()[0];

  await page.goto("https://job-chat-demo.vercel.app", {
    waitUntil: "domcontentloaded",
  });

  console.log("Page Title:", await page.title());
  console.log("Monitoring Browserbase chat...");

  let lastHandledMessage = "";

  while (true) {
    const latestMessage = await page.locator(".candidate").last().innerText();

    const jobTitle = await page.locator("#jobTitle").inputValue();
    const salaryRange = await page.locator("#salaryRange").inputValue();
    const workArrangement = await page.locator("#workArrangement").inputValue();
    const skills = await page.locator("#skills").inputValue();

    if (latestMessage && latestMessage !== lastHandledMessage) {
      lastHandledMessage = latestMessage;

      console.log("New candidate message:");
      console.log(latestMessage);

      await page.evaluate((message) => {
        (window as any).updateLastMessage(message);
      }, latestMessage);

      const result = await jobBriefingAgent.generateLegacy(`
You are replying to a candidate's message in a job application chat.

Job Information:
Job Title: ${jobTitle}
Salary Range: ${salaryRange}
Work Arrangement: ${workArrangement}
Required Skills: ${skills}

Candidate message:
"${latestMessage}"

Rules:
- If the candidate asks salary, say: "The salary range for this role is ${salaryRange}."
- If the candidate asks work arrangement, say: "This role follows a ${workArrangement} work arrangement."
- If the candidate asks skills, say: "The required skills are ${skills}."
- Do not say the candidate is hired, selected, accepted, or on board.
- Only say the hiring team will review or follow up.
- Keep the reply short, friendly, and professional.
- Do not include greetings or signatures.
`);

      const aiReply = result.text.trim();

      console.log("AI reply:");
      console.log(aiReply);

      await page.evaluate((reply) => {
        (window as any).updateLastReply(reply);
        (window as any).sendEmployerReply(reply);
      }, aiReply);

      await page.screenshot({
        path: "browserbase-chat-latest.png",
        fullPage: true,
      });

      console.log("Updated screenshot saved.");
    }

    await page.waitForTimeout(3000);
  }
}

main().catch(console.error);