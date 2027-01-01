// 从 index.html 的菜单里挑周六、周日两天的菜，写进「周末菜单.md」
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '../..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

// 直接读网页里的菜名列表，以后在网页里加菜、删菜，这里自动跟着变
const found = html.match(/const DISHES = (\{[\s\S]*?\n\});/);
if (!found) throw new Error('在 index.html 里没找到菜单（const DISHES = {...};）');
const dishes = vm.runInNewContext(`(${found[1]})`);

// 每类挑两道不一样的，周六、周日各一道；只有一道时两天都用它
const days = [[], []];
for (const [kind, list] of Object.entries(dishes)) {
  const left = Object.keys(list);
  if (!left.length) continue;
  const take = () => left.splice(Math.floor(Math.random() * left.length), 1)[0];
  const first = take();
  days[0].push([kind, first]);
  days[1].push([kind, left.length ? take() : first]);
}
if (!days[0].length) throw new Error('index.html 里的菜单是空的');

// 按北京时间找最近的周六（今天就是周六的话，就用今天）
const DAY = 24 * 60 * 60 * 1000;
const today = new Date(Date.now() + 8 * 60 * 60 * 1000);
const saturday = new Date(today.getTime() + (6 - today.getUTCDay()) * DAY);
const sunday = new Date(saturday.getTime() + DAY);
const label = d => `${d.getUTCFullYear()} 年 ${d.getUTCMonth() + 1} 月 ${d.getUTCDate()} 日`;

const section = (name, date, picks) =>
  `## ${name}（${label(date)}）\n\n${picks.map(([kind, dish]) => `- ${kind}：${dish}`).join('\n')}\n`;
const text = `# 周末菜单\n\n${section('周六', saturday, days[0])}\n${section('周日', sunday, days[1])}`;

fs.writeFileSync(path.join(root, '周末菜单.md'), text);
console.log(text);
