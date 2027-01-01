// 用真的浏览器打开 index.html，有报错或没显示出菜就失败（红叉）
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

const file = path.resolve(__dirname, '../../index.html');

(async () => {
  const problems = [];
  // 本地试跑时可以用 CHROME_PATH 指定浏览器，GitHub 上用自带的 Chrome
  const browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
    page.setDefaultTimeout(10000);
    page.on('pageerror', e => problems.push(`网页脚本报错：${e.message}`));
    page.on('console', m => { if (m.type() === 'error') problems.push(`控制台报错：${m.text()}`); });
    page.on('requestfailed', r => problems.push(`有东西没加载出来：${r.url()}`));

    const checkDishes = async when => {
      const names = await page.locator('.dish:visible .name').allTextContents();
      if (!names.length || names.some(n => !n.trim())) problems.push(`${when}，没有正常显示出菜名`);
      else console.log(`${when}：${names.join('、')}`);
    };

    await page.goto(pathToFileURL(file).href);
    await checkDishes('刚打开');
    // 脚本坏了按钮可能点不动，前面已经有问题就不用再点
    if (!problems.length) {
      await page.click('#go');
      await page.waitForTimeout(2000); // 等盘子翻完
      await checkDishes('点「换一桌」后');
    }
  } catch (e) {
    problems.push(`检查没能做完：${e.message}`);
  } finally {
    await browser.close();
  }

  if (problems.length) {
    // ::error:: 会让 GitHub 在结果页上用红字标出来
    for (const p of problems) console.log(`::error::${p.replace(/\r?\n/g, ' ')}`);
    process.exitCode = 1;
  } else console.log('网页能正常打开，没有报错');
})().catch(e => { console.error(e); process.exitCode = 1; });
