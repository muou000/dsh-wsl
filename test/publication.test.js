import assert from 'node:assert/strict'
import { test } from 'node:test'
import { patchWslPublication } from '../vendor/wsl/index.mjs'

test('captured filesystem hooks isolate overlapping WSL, native and failed writes', async t => {
  const gate = Promise.withResolvers()
  class Local {
    internals = { platform: 'win32' }
    files = async options => {
      await gate.promise
      if (options.fail) throw Error('failed')
      return [this.internals, options]
    }
    writeText(target, data, options) { return this.files(options) }
    writeBytes(target, data, options) { return this.files(options) }
    moveFile(from, to, options) { return this.files(options) }
  }
  const fs = new Local()
  const original = Object.getOwnPropertyDescriptor(fs, 'internals')
  const restore = patchWslPublication(Local.prototype)
  t.after(restore)
  const share = { targetKey: String.raw`\\wsl.localhost\Ubuntu\home\file` }
  const local = { targetKey: 'C:/file' }
  const options = { mode: 0o644 }
  const text = fs.writeText(share, 'a', options)
  const bytes = fs.writeBytes(share, new Uint8Array(), options)
  const native = fs.moveFile(share, local, options)
  const failed = assert.rejects(fs.moveFile(local, share, { fail: true }), /failed/)
  assert.equal(fs.internals, original.value)
  gate.resolve()
  for (const [hooks, opts] of await Promise.all([text, bytes])) {
    assert.equal(hooks.platform, 'linux')
    assert.equal(typeof hooks.linkFile, 'function')
    assert.equal(opts, options)
  }
  assert.equal((await native)[0], original.value)
  await failed
  assert.deepEqual(Object.getOwnPropertyDescriptor(fs, 'internals'), original)
})
