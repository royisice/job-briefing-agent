import 'dotenv/config';
import { chromium } from 'playwright-core';
import Browserbase from '@browserbasehq/sdk';

const bb = new Browserbase({
  apiKey: process.env.BROWSERBASE_API_KEY!,
});

async function main() {
  const session = await bb.sessions.create();

  console.log('Session created:', session.id);

  const browser = await chromium.connectOverCDP(session.connectUrl);
  const context = browser.contexts()[0];
  const page = context.pages()[0];

  await page.goto('https://www.jobstreet.com.sg', {
    waitUntil: 'domcontentloaded',
  });

  console.log('Title:', await page.title());

  await page.screenshot({ path: 'jobstreet-home.png', fullPage: true });

  await browser.close();
}

main().catch(console.error);