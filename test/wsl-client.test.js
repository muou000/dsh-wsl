import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createWslClient } from '../client/wsl.js'
import { createRoutes, serve } from '../vendor/wsl/index.mjs'

function clientHarness(t, fetch) {
  const plugin = createWslClient(() => ({ createElement() {} }))
  let provider
  let cleanup
  let reset
  t.mock.method(globalThis, 'fetch', fetch)
  const ctx = {
    locale: {
      bind: () => key => key,
      register: () => () => {},
    },
    effect(install) { install() },
    on(event, listener) {
      assert.equal(event, 'connection/reset')
      reset = listener
      return () => { reset = undefined }
    },
    logger: () => ({ warn: error => assert.fail(error) }),
    remoteAccess: {
      whenAccess(action, install) {
        assert.equal(action, 'directoryPicker/pick')
        cleanup = install()
      },
    },
    get workspaceChooser() {
      assert.ok(plugin.inject.includes('workspaceChooser'), 'Cordis requires explicit service injection')
      return {
        register(value) {
          assert.equal(provider, undefined)
          provider = value
          return () => { provider = undefined }
        },
      }
    },
  }
  plugin.apply(ctx)
  return {
    get provider() { return provider },
    reset: () => reset(),
    revoke: () => cleanup(),
  }
}

const tick = () => new Promise(resolve => setImmediate(resolve))

test('registers inline and legacy WSL UI even without a native or browse picker', async t => {
  const harness = clientHarness(t, async (url, init) => {
    assert.equal(url, 'api/dsh-ssh/wsl/capabilities')
    assert.ok(init.signal instanceof AbortSignal)
    return Response.json({ wsl: true, picker: null })
  })
  await tick()
  assert.equal(harness.provider.id, 'wsl')
  assert.equal(typeof harness.provider.renderInline, 'function')
  assert.equal(typeof harness.provider.render, 'function')
  assert.equal(harness.provider.selfFramed, true)
  harness.revoke()
  assert.equal(harness.provider, undefined)
})

test('does not register before an affirmative Host probe and retries on reset', async t => {
  let calls = 0
  const harness = clientHarness(t, async () => ++calls === 1
    ? Response.json({ error: 'forbidden' }, { status: 403 })
    : Response.json({ wsl: true }))
  await tick()
  assert.equal(harness.provider, undefined)
  await harness.reset()
  assert.equal(harness.provider.id, 'wsl')
  harness.revoke()
})

test('revoking access aborts the WSL probe and ignores late responses', async t => {
  let pendingSignal
  let finish
  const harness = clientHarness(t, (_url, init) => {
    pendingSignal = init.signal
    return new Promise(resolve => { finish = resolve })
  })
  harness.revoke()
  assert.equal(pendingSignal.aborted, true)
  finish(Response.json({ wsl: true }))
  await tick()
  assert.equal(harness.provider, undefined)
})

test('the WSL Host capability is available even with no installed distributions', async () => {
  const routes = createRoutes({ distributions: async () => [], pickerKind: () => null })
  const ask = route => serve(new Request(`http://localhost/api/dsh-ssh/wsl/${route}`), routes[route])
  assert.deepEqual(await (await ask('capabilities')).json(), { wsl: true, picker: null })
  assert.deepEqual(await (await ask('distros')).json(), { distros: [] })
})
