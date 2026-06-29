const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const ConfigStore = require('../src/config-store');

async function withTempDir(run) {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'echo-config-'));
  try {
    await run(tempDir);
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
}

test('loads defaults when config file does not exist', async () => {
  await withTempDir(async (tempDir) => {
    const store = new ConfigStore(tempDir);

    assert.deepEqual(await store.load(), {
      chromePath: '',
      atlasPath: '',
      syncDirection: 'bidirectional'
    });
  });
});

test('saves and reloads bookmark sync config', async () => {
  await withTempDir(async (tempDir) => {
    const store = new ConfigStore(tempDir);
    const config = {
      chromePath: '/Users/example/Chrome/Bookmarks',
      atlasPath: '/Users/example/Atlas/Bookmarks',
      syncDirection: 'chrome-to-atlas',
      ignored: 'not persisted'
    };

    await store.save(config);

    assert.deepEqual(await store.load(), {
      chromePath: config.chromePath,
      atlasPath: config.atlasPath,
      syncDirection: config.syncDirection
    });
  });
});

test('invalid config JSON falls back to defaults', async () => {
  await withTempDir(async (tempDir) => {
    const store = new ConfigStore(tempDir);
    await fs.writeFile(path.join(tempDir, 'config.json'), '{ nope', 'utf8');

    assert.deepEqual(await store.load(), {
      chromePath: '',
      atlasPath: '',
      syncDirection: 'bidirectional'
    });
  });
});

