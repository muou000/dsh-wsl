import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import { syncBuiltinESMExports } from 'node:module'
import { test } from 'node:test'
import { createRoutes, decode, parseLxss, parseWslList } from '../vendor/wsl/index.mjs'

test('registry discovery distinguishes an unknown default user from root', () => {
  const text = String.raw`HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Lxss
    DefaultDistribution REG_SZ {one}
HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Lxss\{ONE}
    DistributionName REG_SZ Dev
    Version REG_DWORD 0x1
HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Lxss\{two}
    DistributionName REG_SZ Other
    DefaultUid REG_DWORD 0x0`
  assert.deepEqual(parseLxss(text), [
    { name: 'Dev', default: true, version: 1, uid: undefined },
    { name: 'Other', default: false, version: 2, uid: 0 },
  ])
})

test('WSL fallback understands UTF-16LE, UTF-8 and multi-word states', () => {
  const rows = '  NAME  STATE  VERSION\r\n* Dev  En cours  2\r\n  Other  Stopped  1\r\n'
  for (const encoding of ['utf16le', 'utf8']) {
    assert.deepEqual(parseWslList(decode(Buffer.from(rows, encoding))), [
      { name: 'Dev', default: true, version: 2, uid: undefined },
      { name: 'Other', default: false, version: 1, uid: undefined },
    ])
  }
})

function mockFiles(t, methods) {
  for (const [name, fn] of Object.entries(methods)) t.mock.method(fs, name, fn)
  syncBuiltinESMExports()
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports() })
}

test('home requests share concurrent work but re-read the home on a later visit', async t => {
  let reads = 0
  mockFiles(t, { readFile: async file => file.endsWith('wsl.conf')
    ? '[user]\ndefault = user'
    : `user:x:1000:1000::/home/dev${++reads}:/bin/sh` })
  const routes = createRoutes({ distributions: async () => [{ name: 'Dev' }] })
  const home = () => routes.home.handle(new URLSearchParams({ distro: 'dev' }))
  assert.deepEqual(await Promise.all([home(), home()]), [{ home: '/home/dev1' }, { home: '/home/dev1' }])
  assert.deepEqual(await home(), { home: '/home/dev2' })
})

test('directory listings sort numerically and flag hidden folders and truncation', async t => {
  mockFiles(t, {
    readFile: async () => '',
    readdir: async () => ['.config', ...Array.from({ length: 2000 }, (_, i) => `dir${2000 - i}`)]
      .map(name => ({ name, isDirectory: () => true })),
  })
  const routes = createRoutes({ distributions: async () => [{ name: 'Test' }] })
  const result = await routes.list.handle(new URLSearchParams({ distro: 'Test', path: '/work//' }))
  assert.equal(result.entries.length, 2000)
  assert.equal(result.truncated, true)
  assert.deepEqual(result.entries[0], { path: '/work/.config', name: '.config', hidden: true })
  assert.equal(result.entries[2].path, '/work/dir2')
})
