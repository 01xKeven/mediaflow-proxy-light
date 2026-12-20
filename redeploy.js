const { chromium } = require('playwright');

const APP_URL = 'https://containers.back4app.com/apps/803c9652-9300-4784-b1e6-f075d7a12509';

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ storageState: 'state.json' });
  const page = await context.newPage();
  await page.goto(APP_URL, { waitUntil: 'networkidle' });

  if (/login|signin|sign-in/i.test(page.url())) {
    console.error('La sesión caducó: vuelve a generar state.json');
    process.exit(1);
  }

  let btn = page.getByRole('button', { name: /redeploy app/i }).first();
  if (!(await btn.isVisible().catch(() => false))) {
    await page.getByRole('button', { name: /^action$/i }).click();
    btn = page.getByText(/redeploy|deploy/i).first();
  }

  if (!(await btn.isVisible().catch(() => false))) {
    await page.screenshot({ path: 'error.png', fullPage: true });
    console.error('No encontré el botón de redeploy');
    process.exit(1);
  }

  await btn.click();
  await page.waitForTimeout(15000);
  await page.screenshot({ path: 'after.png', fullPage: true });
  console.log('Redeploy enviado');
  await browser.close();
})();
