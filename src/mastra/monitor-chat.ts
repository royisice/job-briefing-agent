import { chromium } from "playwright";
import { Agent } from "@mastra/core/agent";
import { ollama } from "ollama-ai-provider";

const jobBriefingAgent = new Agent({
  id: "chat-reply-agent",
  name: "Chat Reply Agent",
  instructions: `
  You are an AI recruiter assistant for a mini job platform.

  You must always use the provided Job Information when replying.

  If the candidate asks about salary, work arrangement, or required skills, answer directly from the Job Information.

  Only say you do not have the information if it is not listed in the Job Information.

  Keep replies short, friendly, and professional.
  `,
  model: ollama("llama3.2"),
  tools: {},
});

async function main() {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  await page.goto("http://localhost:3000/job-chat.html");

  let lastHandledMessage = "";

  console.log("Monitoring chat...");

  while (true) {
    const latestMessage = await page.locator(".candidate").last().innerText();
    const jobTitle = await page.locator("#jobTitle").inputValue();
    const salaryRange = await page.locator("#salaryRange").inputValue();
    const workArrangement = await page.locator("#workArrangement").inputValue();
    const skills = await page.locator("#skills").inputValue();

    const jobContext = `
      Job Title: ${jobTitle}
      Salary Range: ${salaryRange}
      Work Arrangement: ${workArrangement}
      Required Skills: ${skills}
    `;
    
    if (latestMessage && latestMessage !== lastHandledMessage) {
      lastHandledMessage = latestMessage;

      console.log("New candidate message:");
      console.log(latestMessage);

      const result = await jobBriefingAgent.generateLegacy(`
        You are replying to a candidate's message in a job application chat.
        Job information:${jobContext}
        Salary Range: ${salaryRange}
        Work Arrangement: ${workArrangement}
        Required Skills: ${skills}

        Candidate message:
        "${latestMessage}"

        Answer using the Job Information above.

        If the candidate asks salary, say:
        "The salary range for this role is ${salaryRange}."

        If the candidate asks work arrangement, say:
        "This role follows a ${workArrangement} work arrangement."

        If the candidate asks skills, say:
        "The required skills are ${skills}."

        Keep the reply short, friendly, and professional.
        Do not include greetings.
        Do not include signatures.
        Do not include "Best regards".
        Do not say the candidate is hired, selected, accepted, or on board.
        Only say the hiring team will review or follow up.
        Reply like a recruiter chatting in a messaging platform. 
        `);

      const aiReply = result.text.trim();

      console.log("AI reply:");
      console.log(aiReply);


      await page.evaluate((message) => {
        (window as any).updateLastMessage(message);
      }, latestMessage);

      await page.evaluate((reply) => {
        (window as any).updateLastReply(reply);
        (window as any).sendEmployerReply(reply);
      }, aiReply);
    }

    await page.waitForTimeout(3000);
  }
}

main();