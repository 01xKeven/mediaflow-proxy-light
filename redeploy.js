const { chromium } = require('playwright');

const APP_URL = 'https://containers.back4app.com/apps/803c9652-9300-4784-b1e6-f075d7a12509';

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ storageState: 'state.json' });
  const page = await context.newPage();
  page.on('dialog', (d) => d.accept().catch(() => {}));

  await page.goto(APP_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(3000);

  if (/login|signin|sign-in/i.test(page.url())) {
    await page.screenshot({ path: 'error.png', fullPage: true });
    console.error('La sesión caducó: vuelve a generar state.json');
    process.exit(1);
  }

  // Si Back4app bloqueó la app (revisión de seguridad), no hay botón que pulsar
  const initialText = await page.locator('body').innerText().catch(() => '');
  if (/blocked by a security review|under review/i.test(initialText)) {
    await page.screenshot({ path: 'blocked.png', fullPage: true });
    console.log('App bloqueada/en revisión por Back4app; no se redeploya por ahora');
    await browser.close();
    process.exit(0);
  }

  let clicked = false;
  const redeployBtn = page.getByRole('button', { name: /redeploy app/i }).first();

  // 1) Botón principal "Redeploy App" (espera a que cargue el dashboard)
  if (await redeployBtn.waitFor({ state: 'visible', timeout: 30000 }).then(() => true).catch(() => false)) {
    await redeployBtn.click();
    clicked = true;
  } else {
    // 2) Fallback: menú "Action" -> opción Redeploy
    const action = page.getByRole('button', { name: /^action$/i }).first();
    if (await action.isVisible().catch(() => false)) {
      await action.click().catch(() => {});
      const item = page.getByText(/redeploy/i).first();
      if (await item.waitFor({ state: 'visible', timeout: 5000 }).then(() => true).catch(() => false)) {
        await item.click();
        clicked = true;
      }
    }
  }

  if (!clicked) {
    await page.screenshot({ path: 'error.png', fullPage: true });
    console.error('No encontré el botón de redeploy');
    process.exit(1);
  }

  // Si aparece un modal/diálogo de confirmación, confirmarlo
  await page.waitForTimeout(1500);
  const confirm = page.getByRole('dialog').getByRole('button', { name: /redeploy|confirm|yes|continue|deploy/i }).first();
  if (await confirm.isVisible().catch(() => false)) {
    await confirm.click().catch(() => {});
    await page.waitForTimeout(1500);
  }

  await page.waitForTimeout(15000);
  await page.screenshot({ path: 'after.png', fullPage: true });
  const text = await page.locator('body').innerText().catch(() => '');
  if (/deploying|deployment in progress|building/i.test(text)) {
    console.log('Redeploy enviado (estado Deploying confirmado)');
  } else {
    console.log('Redeploy enviado (revisa after.png)');
  }
  await browser.close();
})();
