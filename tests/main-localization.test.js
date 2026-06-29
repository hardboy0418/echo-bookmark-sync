const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const mainSource = fs.readFileSync(
  path.join(__dirname, '..', 'src', 'main.js'),
  'utf8'
);

test('tray menu labels are localized in Simplified Chinese', () => {
  const englishTrayLabels = [
    'Status:',
    'Open Settings',
    'Start Sync',
    'Stop Sync',
    'Sync Once',
    "'Quit'"
  ];

  for (const label of englishTrayLabels) {
    assert.equal(mainSource.includes(label), false, `Unexpected English tray label: ${label}`);
  }

  for (const label of ['状态：同步运行中', '打开设置', '启动同步', '停止同步', '手动同步一次', '退出']) {
    assert.equal(mainSource.includes(label), true, `Missing Chinese tray label: ${label}`);
  }
});

test('tray uses the dedicated template status-bar icon instead of the app icon', () => {
  assert.equal(mainSource.includes('../assets/tray-iconTemplate.png'), true);
  assert.equal(mainSource.includes('resize({ width: 22, height: 22 })'), true);
  assert.equal(mainSource.includes('setTemplateImage(true)'), true);
  assert.equal(mainSource.includes("const iconPath = path.join(__dirname, '../assets/icon.png');"), false);
});
