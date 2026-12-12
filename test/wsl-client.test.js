import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createWslClient } from '../client/wsl.js'
import { createLocalRequestGuard, createRoutes, nativeSelectionPath, ROUTE, serve } from '../vendor/wsl/index.mjs'

function clientHarness(t, fetch) {
  const plugin = createWslClient(() => ({ createElement: (type, props) => ({ type, props }) }))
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

test('connection reset withdraws a stale provider and probes the new Host', async t => {
  let available = true
  const harness = clientHarness(t, async () => Response.json({ wsl: available }))
  await tick()
  assert.equal(harness.provider.id, 'wsl')
  available = false
  await harness.reset()
  assert.equal(harness.provider, undefined)
  available = true
  await harness.reset()
  assert.equal(harness.provider.id, 'wsl')
  harness.revoke()
})

test('pending, failed and edited paths never select the previous listing', () => {
  const { selectionToOpen } = createWslClient(() => ({}))
  const listing = { distro: 'Dev', path: '/home/user' }
  const ready = { listing, distro: 'Dev', editing: null }
  assert.equal(selectionToOpen(ready), listing)
  for (const change of [
    { listing: null }, { busy: true }, { loading: true }, { error: new Error('failed') },
    { editing: '/home/typo' }, { editing: '' }, { distro: 'Other' },
  ]) assert.equal(selectionToOpen({ ...ready, ...change }), null)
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

test('only the Desktop inline provider uses native distro rows', async t => {
  const original = globalThis.__DSH_DIRECTORY_PICKER__
  t.after(() => {
    if (original === undefined) delete globalThis.__DSH_DIRECTORY_PICKER__
    else globalThis.__DSH_DIRECTORY_PICKER__ = original
  })
  delete globalThis.__DSH_DIRECTORY_PICKER__
  const harness = clientHarness(t, async () => Response.json({ wsl: true }))
  await tick()
  const readProvider = harness.provider
  assert.equal(readProvider.renderInline({}).type.name, 'WslProvider')
  assert.equal(readProvider.renderInline({}).props.inline, true)
  globalThis.__DSH_DIRECTORY_PICKER__ = { pick() { assert.fail('the unseeded bridge must not open') } }
  assert.equal(readProvider.renderInline({}).type.name, 'NativeWslProvider')
  assert.equal(readProvider.render({}).type.name, 'WslProvider')
})

const proof = 'server-generated-proof'
const desktopHeaders = { 'x-dsh-wsl-desktop': '1' }
const postNative = ({ distro = 'ubuntu', headers = { 'x-dsh-wsl-local-proof': proof }, signal, method = 'POST' } = {}) => new Request(
  `http://localhost${ROUTE}/pick-native`, {
    method, headers: { 'content-type': 'application/json', ...headers }, signal,
    ...(method === 'POST' && { body: JSON.stringify({ distro }) }),
  },
)

function applyGuard(guard, address, headers, path = 'pick-native') {
  const request = { url: `${ROUTE}/${path}`, socket: { remoteAddress: address }, headers }
  let status
  guard(request, { writeHead: value => { status = value }, end() {} }, () => { status = 200 })
  return { headers, status }
}

test('native dialog admission requires an authenticated local HTTP carrier even with remote browsing enabled', async () => {
  const guard = createLocalRequestGuard({ remote: true, localProof: proof })
  assert.equal(applyGuard(guard, '192.0.2.1', { ...desktopHeaders }, 'distros').status, 200)
  assert.equal(applyGuard(guard, '192.0.2.1', { ...desktopHeaders, 'x-dsh-wsl-local-proof': proof }).status, 403)
  assert.equal(applyGuard(guard, '127.0.0.1', {}).status, 403)
  assert.equal(applyGuard(guard, '127.0.0.1', { ...desktopHeaders, origin: 'http://localhost' }).status, 403)
  assert.equal(applyGuard(guard, '127.0.0.1', { ...desktopHeaders, 'sec-fetch-site': 'same-origin' }).status, 403)
  assert.deepEqual(applyGuard(guard, '::ffff:127.0.0.1', { ...desktopHeaders, 'x-dsh-wsl-local-proof': 'spoofed' }), {
    headers: { ...desktopHeaders, 'x-dsh-wsl-local-proof': proof }, status: 200,
  })

  const routes = createRoutes({ localProof: proof, nativePicker: () => assert.fail('untrusted caller opened a dialog') })
  assert.equal((await serve(postNative({ headers: desktopHeaders }), routes['pick-native'])).status, 403)
  assert.equal((await serve(postNative({ headers: { 'x-dsh-wsl-local-proof': 'wrong' } }), routes['pick-native'])).status, 403)
  assert.equal((await serve(postNative({ method: 'GET' }), routes['pick-native'])).status, 405)
})

test('native picker uses a server-derived distro root and maps the selected path via the existing picker', async () => {
  const calls = []
  const routes = createRoutes({
    localProof: proof,
    distributions: async () => [{ name: 'Ubuntu' }],
    nativePicker: async (seed, signal) => {
      calls.push(seed, signal.aborted)
      return String.raw`\\wsl$\Ubuntu\mnt\c\项目`
    },
    select: async (distro, path) => {
      calls.push(distro, path)
      return { target: String.raw`C:\项目` }
    },
  })
  const response = await serve(postNative(), routes['pick-native'])
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { path: '/mnt/c/项目', target: String.raw`C:\项目` })
  assert.deepEqual(calls, ['\\\\wsl.localhost\\Ubuntu\\', false, 'Ubuntu', '/mnt/c/项目'])
  assert.equal((await serve(postNative({ distro: 'Other' }), routes['pick-native'])).status, 404)
})

test('native results accept WSL UNC spellings for exactly the selected share', () => {
  for (const path of [String.raw`\\wsl.localhost\Ubuntu`, String.raw`\\?\UNC\WSL$\ubuntu`]) {
    assert.equal(nativeSelectionPath('Ubuntu', path), '/')
  }
  assert.equal(nativeSelectionPath('Ubuntu', String.raw`\\wsl.localhost\Ubuntu\.config\projects`), '/.config/projects')
  for (const path of [
    String.raw`C:\work`, String.raw`\\server\Ubuntu\work`, String.raw`\\wsl.localhost\Ubuntu-old\work`,
    String.raw`\\wsl.localhost\Ubuntu\..\Debian\work`, String.raw`\\wsl.localhost\Ubuntu\.. \Debian\work`,
    String.raw`\\wsl.localhost\Ubuntu\link:stream`, String.raw`\\.\UNC\wsl.localhost\Ubuntu\work`,
    String.raw`\\wsl$\Ubuntu\../Debian`,
  ]) assert.throws(() => nativeSelectionPath('Ubuntu', path), { code: 'outside-distro' }, path)
})

test('native cancellation, invalid selection and concurrent requests never register a folder', async () => {
  let finish
  let opened
  const ready = new Promise(resolve => { opened = resolve })
  let attempts = 0
  const routes = createRoutes({
    localProof: proof,
    distributions: async () => [{ name: 'Ubuntu' }],
    nativePicker: () => {
      if (++attempts > 1) return String.raw`\\wsl.localhost\Debian\tmp`
      return new Promise(resolve => { finish = resolve; opened() })
    },
    select: () => assert.fail('an unconfirmed or foreign folder was selected'),
  })
  const run = () => serve(postNative(), routes['pick-native'])
  const first = run()
  await ready
  assert.equal((await run()).status, 409)
  finish(null)
  assert.deepEqual(await (await first).json(), { path: null, target: null })
  const bad = await run()
  assert.equal(bad.status, 422)
  assert.equal((await bad.json()).error, 'outside-distro')
})

test('aborting the native request releases the dialog slot', async () => {
  const controller = new AbortController()
  let opened
  const ready = new Promise(resolve => { opened = resolve })
  let attempts = 0
  const routes = createRoutes({
    localProof: proof,
    distributions: async () => [{ name: 'Ubuntu' }],
    nativePicker: async (_seed, signal) => {
      if (++attempts > 1) return null
      opened()
      return new Promise((resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), { once: true })
      })
    },
    select: () => assert.fail('an aborted request selected a folder'),
  })
  const pending = serve(postNative({ signal: controller.signal }), routes['pick-native'])
  await ready
  controller.abort()
  await pending
  const retry = await serve(postNative(), routes['pick-native'])
  assert.deepEqual(await retry.json(), { path: null, target: null })
})
