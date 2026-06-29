const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const BookmarkManager = require('../src/bookmark-manager');

function makeBookmarks(children) {
  return {
    roots: {
      bookmark_bar: {
        type: 'folder',
        name: '书签栏',
        children
      },
      other: {
        type: 'folder',
        name: '其他书签',
        children: []
      }
    }
  };
}

function urls(bookmarks) {
  return bookmarks.roots.bookmark_bar.children
    .filter((node) => node.type === 'url')
    .map((node) => node.url)
    .sort();
}

async function withBookmarkFiles(chromeBookmarks, atlasBookmarks, run) {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'echo-bookmarks-'));
  try {
    const chromePath = path.join(tempDir, 'ChromeBookmarks');
    const atlasPath = path.join(tempDir, 'AtlasBookmarks');
    await fs.writeFile(chromePath, JSON.stringify(chromeBookmarks, null, 2), 'utf8');
    await fs.writeFile(atlasPath, JSON.stringify(atlasBookmarks, null, 2), 'utf8');
    await run(chromePath, atlasPath);
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
}

test('atlas-to-chrome sync makes Chrome match Atlas exactly', async () => {
  const chromeBookmarks = makeBookmarks([
    { type: 'url', name: 'Chrome 多余', url: 'https://chrome-extra.example', date_added: '100' },
    { type: 'url', name: '旧名称', url: 'https://shared.example', date_added: '110' }
  ]);
  const atlasBookmarks = makeBookmarks([
    { type: 'url', name: 'Atlas 独有', url: 'https://atlas-only.example', date_added: '200' },
    { type: 'url', name: '新名称', url: 'https://shared.example', date_added: '210' }
  ]);

  await withBookmarkFiles(chromeBookmarks, atlasBookmarks, async (chromePath, atlasPath) => {
    const manager = new BookmarkManager();

    const result = await manager.syncBookmarks({
      chromePath,
      atlasPath,
      syncDirection: 'atlas-to-chrome'
    });

    const syncedChrome = JSON.parse(await fs.readFile(chromePath, 'utf8'));
    const syncedAtlas = JSON.parse(await fs.readFile(atlasPath, 'utf8'));

    assert.equal(result.chromeUpdated, true);
    assert.equal(result.atlasUpdated, false);
    assert.deepEqual(syncedChrome, syncedAtlas);
    assert.deepEqual(urls(syncedChrome), ['https://atlas-only.example', 'https://shared.example']);
    assert.deepEqual(urls(syncedAtlas), ['https://atlas-only.example', 'https://shared.example']);
    assert.equal(syncedChrome.roots.bookmark_bar.children[1].name, '新名称');
    assert.equal(result.syncedItems.addedToChrome.length, 1);
    assert.equal(result.syncedItems.removedFromChrome.length, 1);
  });
});

test('bidirectional sync mirrors the browser that triggered the change', async () => {
  const chromeBookmarks = makeBookmarks([
    { type: 'url', name: 'Chrome 多余', url: 'https://chrome-extra.example', date_added: '100' }
  ]);
  const atlasBookmarks = makeBookmarks([
    { type: 'url', name: 'Atlas 来源', url: 'https://atlas-source.example', date_added: '200' }
  ]);

  await withBookmarkFiles(chromeBookmarks, atlasBookmarks, async (chromePath, atlasPath) => {
    const manager = new BookmarkManager();

    const result = await manager.syncBookmarks({
      chromePath,
      atlasPath,
      syncDirection: 'bidirectional',
      triggerBrowser: 'Atlas'
    });

    const syncedChrome = JSON.parse(await fs.readFile(chromePath, 'utf8'));
    const syncedAtlas = JSON.parse(await fs.readFile(atlasPath, 'utf8'));

    assert.equal(result.chromeUpdated, true);
    assert.equal(result.atlasUpdated, false);
    assert.deepEqual(syncedChrome, syncedAtlas);
    assert.deepEqual(urls(syncedChrome), ['https://atlas-source.example']);
  });
});

test('manual bidirectional sync mirrors the newer bookmark file', async () => {
  const chromeBookmarks = makeBookmarks([
    { type: 'url', name: 'Chrome 较新', url: 'https://chrome-newer.example', date_added: '300' }
  ]);
  const atlasBookmarks = makeBookmarks([
    { type: 'url', name: 'Atlas 较旧', url: 'https://atlas-older.example', date_added: '200' }
  ]);

  await withBookmarkFiles(chromeBookmarks, atlasBookmarks, async (chromePath, atlasPath) => {
    const oldTime = new Date('2026-01-01T00:00:00Z');
    const newTime = new Date('2026-01-02T00:00:00Z');
    await fs.utimes(atlasPath, oldTime, oldTime);
    await fs.utimes(chromePath, newTime, newTime);

    const manager = new BookmarkManager();

    const result = await manager.syncBookmarks({
      chromePath,
      atlasPath,
      syncDirection: 'bidirectional'
    });

    const syncedChrome = JSON.parse(await fs.readFile(chromePath, 'utf8'));
    const syncedAtlas = JSON.parse(await fs.readFile(atlasPath, 'utf8'));

    assert.equal(result.chromeUpdated, false);
    assert.equal(result.atlasUpdated, true);
    assert.deepEqual(syncedChrome, syncedAtlas);
    assert.deepEqual(urls(syncedAtlas), ['https://chrome-newer.example']);
  });
});
