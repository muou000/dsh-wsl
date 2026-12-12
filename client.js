window.__ModuleLoader__.load({
  id: '@muou000/dsh-wsl',
  factory(require) { return (function createWslClient(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'dshSshWsl'
    const ROUTE = 'api/dsh-ssh/wsl'
    const DISTRO_KEY = 'dsh-ssh.wsl.distro'

    const zh = {
      wsl: 'WSL 文件夹',
      wslDesc: '在已安装的 WSL 发行版中选择文件夹',
      wslTitle: '选择 WSL 目录',
      distro: '发行版',
      chooseDistro: '选择 WSL 发行版',
      nativeHint: '选择发行版后，在 Windows 文件夹对话框中选择项目。',
      defaultDistro: '默认',
      wslVersion: 'WSL {version}',
      nativeOpening: '正在等待 {distro} 的 Windows 文件夹对话框…',
      'error.outside-distro': '请选择此发行版中的文件夹。',
      'error.picker-busy': '已有 WSL 文件夹对话框打开。',
      'error.invalid-selection': '未收到有效的文件夹路径。请重试。',
      'error.native-picker-failed': '无法打开 Windows 文件夹对话框。请重试。',
      'error.forbidden': '当前连接无法打开 Windows 文件夹对话框。',
      retry: '重试',
      go: '前往',
      selectFolder: '选择此文件夹',
      inlineBrowseHint: '点文件夹进入下一级，或打开当前目录。',
      pathBreadcrumbs: '目录路径',
      editPath: '编辑路径',
      back: '返回',
      showHidden: '显示隐藏文件夹',
      hiddenOnly: '此目录仅有隐藏文件夹',
      'error.bad-path': '请输入有效的 Linux 路径',
      'error.bad-distro': '发行版不可用，请重新选择',
      loading: '加载中…',
      empty: '没有子文件夹',
      truncated: '文件夹过多，仅显示前 {count} 个。',
      noDistro: '没有找到 WSL 发行版。请先在 Windows 中安装 WSL。',
      cancel: '取消',
      close: '关闭',
      open: '打开',
      adding: '正在添加…',
      browseHint: '点文件夹进入下一级，点铅笔可直接输入路径，选好后点「打开」。',
      'error.not-found': '目录不存在',
      'error.denied': '没有权限读取这个目录',
      'error.unreadable': '无法读取这个目录',
      'error.wsl-failed': '调用 wsl.exe 失败',
      'error.unsupported': 'Host 不是 Windows，无法使用 WSL',
      'error.network': '无法连接到插件的 Host 路由',
      'error.generic': '出错了',
    }
    const en = {
      wsl: 'WSL folder',
      wslDesc: 'Choose a folder in an installed WSL distribution',
      wslTitle: 'Select WSL directory',
      distro: 'Distribution',
      chooseDistro: 'Choose a WSL distribution',
      nativeHint: 'Choose a distribution, then select a project folder in the Windows dialog.',
      defaultDistro: 'Default',
      wslVersion: 'WSL {version}',
      nativeOpening: 'Waiting for the Windows folder dialog for {distro}…',
      'error.outside-distro': 'Choose a folder within this distribution.',
      'error.picker-busy': 'A WSL folder dialog is already open.',
      'error.invalid-selection': 'No valid folder path was returned. Try again.',
      'error.native-picker-failed': 'Could not open the Windows folder dialog. Try again.',
      'error.forbidden': 'This connection cannot open the Windows folder dialog.',
      retry: 'Retry',
      go: 'Go',
      selectFolder: 'Select this folder',
      inlineBrowseHint: 'Open a subfolder to browse, or select the current folder.',
      pathBreadcrumbs: 'Folder path',
      editPath: 'Edit path',
      back: 'Back',
      showHidden: 'Show hidden folders',
      hiddenOnly: 'Only hidden folders are present',
      'error.bad-path': 'Enter a valid Linux path',
      'error.bad-distro': 'Distribution unavailable. Choose another distribution',
      loading: 'Loading…',
      empty: 'No subfolders',
      truncated: 'Too many folders; only the first {count} are shown.',
      noDistro: 'No WSL distribution found. Install WSL on Windows first.',
      cancel: 'Cancel',
      close: 'Close',
      open: 'Open',
      adding: 'Adding…',
      browseHint: 'Click a folder to enter it, or the pencil to type a path, then click Open.',
      'error.not-found': 'The directory does not exist',
      'error.denied': 'Permission denied',
      'error.unreadable': 'The directory cannot be read',
      'error.wsl-failed': 'wsl.exe failed',
      'error.unsupported': 'The Host is not Windows; WSL is unavailable',
      'error.network': 'Cannot reach the plugin\'s Host routes',
      'error.generic': 'Something went wrong',
    }

    // Copied from DSH's Modal / Button / Menu primitives and its directory browser dialog.
    const CSS = `
.dwf-root{pointer-events:auto;position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:max(24px,var(--dsh-frame-overlay-top,24px)) 24px}
.dwf-mask{position:absolute;inset:var(--dsh-frame-chrome-top,0px) 0 0;backdrop-filter:var(--dsw-mask-blur)}
.dwf-mask:after{content:"";position:absolute;inset:0;background:var(--dsw-alias-bg-mask-1);animation:dwf-enter var(--ds-transition-duration,.2s) var(--ds-ease-in-out,ease-in-out)}
.dwf-dialog{box-sizing:border-box;position:relative;z-index:1;display:flex;flex-direction:column;gap:0;width:min(380px,100%);padding:0;overflow:hidden;border:0;border-radius:var(--dsw-radius-panel);background:var(--dsw-alias-bg-layer-2);box-shadow:var(--dsw-elevation-prominent);animation:dwf-enter var(--ds-transition-duration,.2s) var(--ds-ease-in-out,ease-in-out)}
.dwf-dialog:focus{outline:none}
@keyframes dwf-enter{0%{opacity:0}to{opacity:1}}
@media(prefers-reduced-motion:reduce){.dwf-mask:after,.dwf-dialog{animation:none}}
.dwf-title{flex:1;min-width:0;margin:0;font-size:16px;line-height:24px;font-weight:510;color:var(--dsw-alias-label-primary)}
.dwf-iconbtn{flex:none;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:none;border-radius:var(--dsw-radius-sm);background:transparent;cursor:pointer;color:var(--dsw-alias-label-secondary)}
.dwf-iconbtn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}
.dwf-iconbtn:disabled{opacity:.4;cursor:not-allowed}
.dwf-iconbtn:focus-visible,.dwf-item:focus-visible,.dwf-row:focus-visible,.dwf-crumb:focus-visible,.dwf-btn:focus-visible,.dwf-select:focus-visible,.dwf-editzone:focus-visible,.dwf-pathinput:focus-visible,.dwf-toggle:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}
.dwf-item{display:flex;align-items:center;gap:10px;width:100%;min-height:34px;padding:8px;border:none;border-radius:var(--dsw-radius-md);background:transparent;cursor:pointer;font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary);text-align:left}
.dwf-item:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}
.dwf-item:disabled{opacity:.4;cursor:not-allowed}
.dwf-item-icon{display:inline-flex;flex:none;width:20px;height:20px;align-items:center;justify-content:center;color:var(--dsw-alias-menu-icon,var(--dsw-alias-label-secondary))}
.dwf-item-title{font-size:14px;line-height:22px;font-weight:500}
.dwf-hint{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.dwf-error{padding:4px 8px;font-size:12px;line-height:18px;color:var(--dsw-alias-state-error-primary);word-break:break-word}
.dwf-browser{width:min(680px,100%);height:min(500px,100dvh - 32px);--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2)}
.dwf-bhead{border-bottom:.5px solid var(--dsw-alias-border-l3);display:flex;flex-direction:column;flex:none;gap:8px;padding:16px 14px 8px 24px}
.dwf-titlerow{display:flex;align-items:center;gap:8px;min-height:28px}
.dwf-titlerow .dwf-iconbtn{margin-left:-8px}
.dwf-select{box-sizing:border-box;height:28px;max-width:220px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-primary);font-size:12px;line-height:18px;cursor:pointer;outline:none}
.dwf-select option{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.dwf-crumbbar{box-sizing:border-box;border-radius:var(--dsw-radius-sm);border:1px solid transparent;display:flex;align-items:center;gap:4px;min-height:24px;margin-left:-9px;padding:0 8px}
.dwf-crumbbar:has(.dwf-editzone:enabled:hover),.dwf-crumbbar:has(.dwf-editzone:focus-visible),.dwf-crumbbar:has(.dwf-pathinput){border-color:var(--dsw-alias-border-l2)}
.dwf-trail{scrollbar-width:none;flex:0 1 auto;display:flex;align-items:center;gap:4px;min-width:0;overflow-x:auto}
.dwf-crumbseat{flex:none;display:inline-flex;align-items:center;gap:4px;min-width:0}
.dwf-crumb{text-overflow:ellipsis;white-space:nowrap;max-width:160px;color:var(--dsw-alias-label-tertiary);cursor:pointer;background:none;border:none;padding:0;font-size:13px;font-weight:500;line-height:20px;overflow:hidden}
.dwf-crumb:hover{color:var(--dsw-alias-label-primary)}
.dwf-crumb-last{color:var(--dsw-alias-label-primary)}
.dwf-chev{color:var(--dsw-alias-label-tertiary);flex:none}
.dwf-editzone{cursor:text;background:none;border:none;outline:none;flex:1 0 34px;display:flex;justify-content:flex-end;align-items:center;min-width:34px;height:22px;padding:0;color:var(--dsw-alias-label-tertiary)}
.dwf-editzone:enabled:hover,.dwf-editzone:focus-visible{color:var(--dsw-alias-label-primary)}
.dwf-editzone:disabled{cursor:default;color:var(--dsw-alias-label-caption)}
.dwf-pathinput{box-sizing:border-box;flex:1 1 0;min-width:0;height:22px;padding:0;border:none;outline:none;background:none;color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px}
.dwf-content{display:flex;flex-direction:column;flex:1 1 0;min-height:0;padding:16px 16px 16px 24px;position:relative}
.dwf-column{display:flex;flex-direction:column;flex:1 1 0;gap:2px;min-height:0;padding-right:8px;overflow-y:auto}
.dwf-row{border-radius:var(--dsw-radius-sm);text-align:left;cursor:pointer;background:none;border:none;flex:none;display:flex;align-items:center;gap:4px;width:100%;height:28px;padding:4px}
.dwf-row:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dwf-row:disabled{cursor:default}
.dwf-row-icon{color:var(--dsw-alias-label-secondary);flex:none}
.dwf-row-name{text-overflow:ellipsis;white-space:nowrap;min-width:0;flex:1 1 0;color:var(--dsw-alias-label-primary);font-size:13px;font-weight:500;line-height:20px;overflow:hidden}
.dwf-row-hidden .dwf-row-name{color:var(--dsw-alias-label-secondary)}
.dwf-status{padding:4px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.dwf-content .dwf-error{padding:4px}
.dwf-float{position:absolute;bottom:8px;right:16px;padding:2px 8px;background:var(--dsw-alias-bg-layer-2);font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.dwf-foot{border-top:.5px solid var(--dsw-alias-border-l3);flex:none;display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:16px 24px}
.dwf-toggle{display:inline-flex;align-items:center;gap:4px;padding:0;border:none;background:none;cursor:pointer;white-space:nowrap;color:var(--dsw-alias-label-secondary);font-size:13px;font-weight:500;line-height:20px}
.dwf-toggle:hover{color:var(--dsw-alias-label-primary)}
.dwf-toggle[aria-pressed=true]{color:var(--dsw-alias-label-primary)}
.dwf-gap{flex:1 1 0}
.dwf-unc{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.dwf-btn{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:4px;height:36px;min-width:72px;padding:0 14px;border:none;border-radius:var(--dsw-radius-md);cursor:pointer;font-size:14px;line-height:22px;color:var(--dsw-alias-label-primary);background:transparent}
.dwf-btn:disabled{cursor:not-allowed;opacity:.4}
.dwf-btn-primary{background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground)}
.dwf-btn-primary:hover:not(:disabled){background:var(--dsw-alias-button-primary-hover)}
.dwf-btn-outline{border:.5px solid var(--dsw-alias-border-l3)}
.dwf-btn-outline:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}
.dwf-inline{display:flex;flex-direction:column;gap:12px;min-width:0;color:var(--dsw-alias-label-primary);font:inherit}
.dwf-inline .dwf-select{max-width:100%;min-height:36px;align-self:flex-start;padding:0 10px;font:inherit;font-size:13px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1)}
.dwf-inline .dwf-crumbbar{margin-left:0;min-height:36px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1)}
.dwf-inline .dwf-content{padding:0;gap:4px}
.dwf-inline .dwf-column{flex:0 1 auto;max-height:clamp(120px,34dvh,300px);padding:4px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1)}
.dwf-inline .dwf-column:empty{display:none}
.dwf-inline .dwf-row{height:34px;padding:4px 8px;gap:8px}
.dwf-inline .dwf-float{bottom:0;right:0}
.dwf-inline .dwf-foot{border:0;padding:0}
.dwf-inline .dwf-unc{flex:none}
.dwf-inline .dwf-btn{min-width:0;min-height:36px;height:auto;padding:5px 12px}
.dwf-inline .dwf-retry{align-self:flex-start}
.dwf-native-list{display:grid;gap:6px;list-style:none;margin:0;padding:0}
.dwf-native-row{min-height:50px;gap:12px;padding:7px 12px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);font-family:inherit}
.dwf-native-row[aria-disabled=true]{cursor:default}
.dwf-native-row[aria-disabled=true]:hover{background:var(--dsw-alias-bg-layer-1)}
.dwf-native-icon{width:32px;height:32px;border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-interactive-bg-hover)}
.dwf-native-copy{min-width:0;flex:1;display:flex;align-items:baseline;flex-wrap:wrap;column-gap:8px}
.dwf-native-name{min-width:0;flex:1 1 150px;overflow-wrap:anywhere}
.dwf-native-meta{flex:none;white-space:nowrap;color:var(--dsw-alias-label-secondary);font-size:12px}
@media(max-width:420px){.dwf-native-row{gap:8px;padding:6px 8px}.dwf-native-meta{font-size:11px}}
`

    // ── glyphs (original artwork, 16px grid, currentColor) ─────────────────────────
    const svg = (size, ...children) => h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true }, ...children)
    const stroke = { stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round', strokeLinejoin: 'round' }
    const IconFolder = (size = 16) => svg(size, h('path', { d: 'M2 4.5A1.5 1.5 0 0 1 3.5 3h2.8l1.4 1.5h4.8A1.5 1.5 0 0 1 14 6v5.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 11.5z', ...stroke }))
    const IconTerminal = (size = 16) => svg(size, h('rect', { x: 1.75, y: 2.75, width: 12.5, height: 10.5, rx: 2, ...stroke }), h('path', { d: 'M4.5 6.5 6.5 8l-2 1.5M8.5 10h3', ...stroke }))
    const IconChevron = (size = 14) => svg(size, h('path', { d: 'm6 4 4 4-4 4', ...stroke }))
    const IconBack = (size = 16) => svg(size, h('path', { d: 'm10 4-4 4 4 4', ...stroke }))
    const IconClose = (size = 16) => svg(size, h('path', { d: 'm4 4 8 8M12 4l-8 8', ...stroke }))
    const IconEdit = (size = 14) => svg(size, h('path', { d: 'M10.5 3.2 12.8 5.5 6 12.3 3.3 12.7 3.7 10z', ...stroke }))
    const IconCheck = (size = 14) => svg(size, h('path', { d: 'm3.5 8.5 3 3 6-7', ...stroke }))

    // ── small helpers ──────────────────────────────────────────────────────────────
    function readJson(key, fallback) {
      try {
        const raw = globalThis.localStorage?.getItem(key)
        return raw ? JSON.parse(raw) : fallback
      } catch { return fallback }
    }
    function writeJson(key, value) {
      try { globalThis.localStorage?.setItem(key, JSON.stringify(value)) } catch { /* storage unavailable */ }
    }
    async function getJson(route, params, signal) {
      const query = new URLSearchParams(params || {}).toString()
      return requestJson(`${ROUTE}/${route}${query ? `?${query}` : ''}`, { headers: { accept: 'application/json' }, signal })
    }

    function postJson(route, body, signal, headers) {
      return requestJson(`${ROUTE}/${route}`, {
        method: 'POST',
        headers: { accept: 'application/json', 'content-type': 'application/json', ...headers },
        body: JSON.stringify(body), signal,
      })
    }

    async function requestJson(url, init) {
      let response
      try {
        const transport = globalThis.__DSH_TRANSPORT__
        response = await (transport?.fetch ? transport.fetch(url, init) : globalThis.fetch(url, init))
      } catch (error) {
        if (error && error.name === 'AbortError') throw error
        throw Object.assign(new Error(String((error && error.message) || error)), { code: 'network' })
      }
      let body = null
      try { body = await response.json() } catch { /* not JSON */ }
      if (body === null || (!response.ok && !body.error)) throw Object.assign(new Error(`HTTP ${response.status}`), { code: 'network' })
      if (body.error) throw Object.assign(new Error(body.message || body.error), { code: body.error })
      return body
    }

    // Page-lifetime caches: reopening the dialog or stepping back lands instantly, and every
    // cached view is revalidated in the background.
    const cache = { distros: null, lists: new Map() }
    const listKey = (distro, path) => `${distro}\u0000${path}`
    function fetchDistros(signal) {
      return getJson('distros', {}, signal).then((r) => { signal?.throwIfAborted(); cache.distros = Array.isArray(r.distros) ? r.distros : []; return cache.distros })
    }
    function fetchHome(distro, signal) {
      return getJson('home', { distro }, signal).then(r => r.home || '/')
    }
    function fetchList(distro, path, signal) {
      return getJson('list', { distro, path }, signal).then(result => {
        signal.throwIfAborted()
        const key = listKey(distro, result.path)
        cache.lists.delete(key)
        cache.lists.set(key, result)
        // Each folder may contain 2,000 rows. Keep only the last 16 visits.
        if (cache.lists.size > 16) cache.lists.delete(cache.lists.keys().next().value)
        return result
      })
    }
    function preferredDistro(list) {
      const remembered = readJson(DISTRO_KEY, '')
      return (list.find((d) => d.name === remembered) || list.find((d) => d.default) || list[0])?.name ?? ''
    }
    function describeError(t, error) {
      if (!error) return ''
      const key = `error.${error.code || 'generic'}`
      const label = t(key)
      const head = label === key ? t('error.generic') : label
      return error.message && error.message !== head && error.message !== error.code ? `${head}: ${error.message}` : head
    }

    /** Escape closes; Tab stays inside the dialog. */
    function useDialogKeys(ref, onEscape) {
      return (event) => {
        if (event.key === 'Escape') { event.stopPropagation(); event.preventDefault(); onEscape(); return }
        if (event.key !== 'Tab' || ref.current === null) return
        const focusables = [...ref.current.querySelectorAll('button:not(:disabled),select:not(:disabled),input:not(:disabled),[tabindex="0"]')]
        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        const active = ref.current.ownerDocument.activeElement
        if (event.shiftKey && (active === first || active === ref.current)) { event.preventDefault(); last.focus() }
        else if (!event.shiftKey && active === last) { event.preventDefault(); first.focus() }
      }
    }

    function Frame({ className, label, onDismiss, children, cardRef, onKeyDown }) {
      return h('div', { className: 'dwf-root' },
        h('div', { className: 'dwf-mask', onMouseDown: onDismiss }),
        h('div', {
          ref: cardRef, className: `dwf-dialog ${className || ''}`, role: 'dialog', 'aria-modal': true,
          'aria-label': label, tabIndex: -1, onKeyDown,
        }, children))
    }

    function useWslPick(props) {
      const owner = React.useRef(props)
      owner.current = props
      const pending = React.useRef(null)
      const [opening, setOpening] = React.useState(null)
      const [pickError, setPickError] = React.useState(null)
      React.useEffect(() => () => {
        if (pending.current) {
          pending.current.abort()
          owner.current.onBusyChange?.(false)
        }
      }, [])

      async function pick(distro, { path, row }) {
        if (owner.current.busy || pending.current) return
        const controller = new AbortController()
        pending.current = controller
        owner.current.onBusyChange?.(true)
        setOpening(distro)
        setPickError(null)
        let adopted = false
        try {
          const result = row
            ? await postJson('pick-native', { distro }, controller.signal, { 'x-dsh-wsl-desktop': '1' })
            : await postJson('pick', { distro, path }, controller.signal)
          if (controller.signal.aborted || (row && result?.target === null)) return
          if (typeof result?.target !== 'string' || !result.target || (row && (typeof result.path !== 'string' || !result.path.startsWith('/')))) {
            throw Object.assign(new Error(), { code: 'invalid-selection' })
          }
          writeJson(DISTRO_KEY, distro)
          owner.current.onPicked(result.target)
          adopted = true
        } catch (error) {
          if (!controller.signal.aborted) setPickError(error)
        } finally {
          pending.current = null
          if (!controller.signal.aborted) {
            setOpening(null)
            owner.current.onBusyChange?.(false)
            if (!adopted && row?.isConnected && row.ownerDocument.activeElement === row.ownerDocument.body) row.focus()
          }
        }
      }
      return { pick, opening, pickError, clearError: () => setPickError(null) }
    }

    function WslProvider(props) {
      const { t, inline, onBack, onCancel } = props
      const { pick, opening, pickError, clearError } = useWslPick(props)
      const picking = opening !== null
      const busy = props.busy || picking
      return h(React.Fragment, null, h('style', null, CSS), h(WslBrowser, {
        t, busy, inline, picking, onBack, onCancel: () => { if (!busy) onCancel() },
        onNavigate: clearError, pickError: describeError(t, pickError), onPick: (distro, path) => pick(distro, { path }),
      }))
    }

    function NativeWslProvider(props) {
      const { t } = props
      const { pick, opening, pickError, clearError } = useWslPick(props)
      const [distros, setDistros] = React.useState(cache.distros)
      const [revision, setRevision] = React.useState(0)
      const [loadError, setLoadError] = React.useState(null)

      React.useEffect(() => {
        const controller = new AbortController()
        setLoadError(null)
        fetchDistros(controller.signal).then(setDistros, error => {
          if (!controller.signal.aborted) setLoadError(error)
        })
        return () => controller.abort()
      }, [revision])

      const busy = opening !== null || props.busy
      return h('div', { className: 'dwf-inline' },
        h('style', null, CSS),
        distros?.length ? h('p', { className: 'dwf-hint' }, t('nativeHint')) : null,
        loadError ? h('div', { className: 'dwf-error', role: 'alert' }, describeError(t, loadError)) : null,
        pickError ? h('div', { className: 'dwf-error', role: 'alert' }, describeError(t, pickError)) : null,
        opening ? h('div', { className: 'dwf-status', role: 'status' }, t('nativeOpening', { distro: opening })) : null,
        distros === null && !loadError ? h('div', { className: 'dwf-status', role: 'status' }, t('loading')) : null,
        distros?.length === 0 && !loadError ? h('div', { className: 'dwf-status' }, t('noDistro')) : null,
        loadError || distros?.length === 0 ? h('button', {
          type: 'button', className: 'dwf-btn dwf-btn-outline dwf-retry', disabled: busy,
          onClick: () => { clearError(); setDistros(null); setRevision(value => value + 1) },
        }, t('retry')) : null,
        distros?.length ? h('ul', { className: 'dwf-native-list' }, distros.map(distro =>
          h('li', { key: distro.name }, h('button', {
            type: 'button', className: 'dwf-item dwf-native-row', 'aria-disabled': Boolean(busy),
            title: distro.name, onClick: event => pick(distro.name, { row: event.currentTarget }),
          },
          h('span', { className: 'dwf-item-icon dwf-native-icon' }, IconTerminal(16)),
          h('span', { className: 'dwf-native-copy' },
            h('span', { className: 'dwf-item-title dwf-native-name' }, distro.name),
            distro.default ? h('span', { className: 'dwf-native-meta' }, t('defaultDistro')) : null,
            distro.version > 0 ? h('span', { className: 'dwf-native-meta' }, t('wslVersion', { version: distro.version })) : null),
          h('span', { className: 'dwf-chev' }, IconChevron()))))) : null)
    }

    // A previous successful listing may stay visible while its replacement is pending or fails.
    // Only confirmed rows can be adopted. Keeping drafts active across blur avoids a stale click.
    function selectionToOpen({ listing, distro, busy, loading, error, editing }) {
      return listing && listing.distro === distro && !busy && !loading && !error && editing === null
        ? listing : null
    }

    function WslBrowser({ t, busy, picking, pickError, onBack, onCancel, onNavigate, onPick, inline }) {
      const cardRef = React.useRef(null)
      const listRef = React.useRef(null)
      const editButton = React.useRef(null)
      const pathInput = React.useRef(null)
      const restorePathFocus = React.useRef(false)
      const retry = React.useRef(null)
      const [distros, setDistros] = React.useState(cache.distros)
      const [distro, setDistro] = React.useState('')
      const [listing, setListing] = React.useState(null)
      const [loading, setLoading] = React.useState(false)
      const [error, setError] = React.useState(null)
      const [showHidden, setShowHidden] = React.useState(false)
      const [editing, setEditing] = React.useState(null) // draft path while the path editor is open
      const inflight = React.useRef(null)

      React.useEffect(() => {
        if (editing !== null || loading || !restorePathFocus.current) return
        restorePathFocus.current = false
        editButton.current?.focus()
      }, [editing, loading])

      const closePathEditor = () => {
        restorePathFocus.current = true
        setEditing(null)
      }

      const begin = (retryAction) => {
        inflight.current?.abort()
        const controller = new AbortController()
        inflight.current = controller
        retry.current = retryAction
        setLoading(true)
        setError(null)
        onNavigate?.()
        return controller
      }
      const settle = (controller, reason) => {
        if (controller.signal.aborted) return
        setLoading(false)
        if (reason !== undefined) setError(reason)
      }

      const navigate = (name, target, fromEditor = false) => {
        if (!name) return
        if (!fromEditor) setEditing(null)
        const cached = !fromEditor && cache.lists.get(listKey(name, target))
        if (cached) { setListing(cached); listRef.current?.scrollTo?.(0, 0) }
        const controller = begin(() => navigate(name, target))
        fetchList(name, target, controller.signal).then((result) => {
          if (controller.signal.aborted) return
          if (fromEditor) closePathEditor()
          setListing(result)
          if (!cached) listRef.current?.scrollTo?.(0, 0)
          settle(controller)
        }, reason => {
          settle(controller, reason)
          if (fromEditor && !controller.signal.aborted) pathInput.current?.focus()
        })
      }
      const goHome = (name) => {
        const controller = begin()
        fetchHome(name, controller.signal).then((home) => {
          if (!controller.signal.aborted) navigate(name, home)
        }, () => { if (!controller.signal.aborted) navigate(name, '/') })
      }

      const loadDistros = () => {
        const controller = begin(loadDistros)
        fetchDistros(controller.signal).then((list) => {
          if (controller.signal.aborted) return
          setDistros(list)
          if (!list.length) {
            setDistro('')
            setListing(null)
          }
          if (inline || !list.length) { settle(controller); return }
          const initial = preferredDistro(list)
          setDistro(initial)
          goHome(initial)
        }, (reason) => {
          if (controller.signal.aborted) return
          setDistros((current) => current ?? [])
          settle(controller, reason)
        })
      }

      React.useEffect(() => {
        if (!inline) cardRef.current?.focus()
        loadDistros()
        return () => inflight.current?.abort()
      }, [])

      const changeDistro = (name) => {
        setDistro(name)
        setListing(null)
        setEditing(null)
        goHome(name)
      }

      const current = listing?.distro === distro ? listing : null
      const entries = current ? current.entries.filter(entry => showHidden || !entry.hidden) : []
      const selected = selectionToOpen({ listing, distro, busy, loading, error, editing })
      const segments = current === null ? [] : current.path.split('/').filter(Boolean)

      const cancelPath = () => {
        closePathEditor()
        if (!loading && !error) return
        // Revalidate the last visible directory before allowing it to be picked again.
        if (current) navigate(distro, current.path)
        else goHome(distro)
      }

      const submitPath = () => {
        const target = (editing ?? '').trim()
        if (target && !loading) navigate(distro, target.startsWith('/') ? target : `/${target}`, true)
      }

      let body
      if (distros === null || (loading && current === null)) body = h('div', { className: 'dwf-status', role: 'status' }, t('loading'))
      else if (distros.length === 0 && !error) body = h('div', { className: 'dwf-status' }, t('noDistro'))
      else if (current === null) body = null
      else if (entries.length === 0) body = h('div', { className: 'dwf-status', role: 'status' }, t(current.entries.length ? 'hiddenOnly' : 'empty'))
      else {
        body = entries.map((entry) => h('button', {
          key: entry.path, type: 'button', disabled: busy, title: entry.name,
          className: `dwf-row${entry.hidden ? ' dwf-row-hidden' : ''}`,
          onClick: () => navigate(distro, entry.path),
        },
        h('span', { className: 'dwf-row-icon' }, IconFolder(16)),
        h('span', { className: 'dwf-row-name' }, entry.name),
        h('span', { className: 'dwf-chev' }, IconChevron(14))))
      }

      const crumbEntries = [{ name: '/', path: '/' }, ...segments.map((name, i) => ({ name, path: `/${segments.slice(0, i + 1).join('/')}` }))]
      const crumbs = current === null ? null : h(inline ? 'nav' : 'div', { className: 'dwf-trail', 'aria-label': inline ? t('pathBreadcrumbs') : undefined },
        crumbEntries.map((crumb, i) => h('span', { key: crumb.path, className: 'dwf-crumbseat' },
          i ? h('span', { className: 'dwf-chev' }, IconChevron(12)) : null,
          h('button', { type: 'button', className: `dwf-crumb${i === crumbEntries.length - 1 ? ' dwf-crumb-last' : ''}`,
            'aria-current': inline && i === crumbEntries.length - 1 ? 'location' : undefined,
            onClick: () => navigate(distro, crumb.path), disabled: busy }, crumb.name))))

      const onKeyDown = useDialogKeys(cardRef, editing !== null ? cancelPath : onCancel)

      const distroSelect = h('select', {
        className: 'dwf-select', value: distro, 'aria-label': t('distro'), title: t('distro'),
        disabled: busy || !distros?.length || (inline && !distro && loading),
        onChange: (event) => changeDistro(event.target.value),
      }, inline && h('option', { value: '', disabled: true }, t('chooseDistro')),
      (distros || []).map((d) => h('option', { key: d.name, value: d.name }, d.name)))

      const pathControl = editing !== null
        ? h('form', { className: 'dwf-crumbbar', onSubmit: event => { event.preventDefault(); if (!busy) submitPath() } },
          h('input', {
            ref: pathInput, readOnly: loading, 'aria-invalid': Boolean(error),
            className: 'dwf-pathinput', value: editing, spellCheck: false, autoFocus: true, 'aria-label': t('editPath'),
            onChange: event => setEditing(event.target.value),
            onKeyDown: event => {
              if (inline && event.key === 'Escape') {
                event.preventDefault()
                event.stopPropagation()
                cancelPath()
              }
            },
          }),
          inline ? h('button', { type: 'submit', className: 'dwf-btn dwf-btn-outline', disabled: busy || loading || !editing.trim() }, t('go')) : null,
          inline ? h('button', { type: 'button', className: 'dwf-btn', onClick: cancelPath }, t('cancel')) : null)
        : h('div', { className: 'dwf-crumbbar' },
          crumbs,
          h('button', {
            ref: editButton, type: 'button', className: 'dwf-editzone', 'aria-label': t('editPath'), title: t('editPath'),
            disabled: busy || loading || !distro,
            onClick: () => setEditing(current === null || current.path === '/' ? '/' : `${current.path}/`),
          }, IconEdit(14)))

      const results = h('div', { className: 'dwf-content' },
        error ? h('div', { className: 'dwf-error', role: 'alert' }, describeError(t, error)) : null,
        pickError ? h('div', { className: 'dwf-error', role: 'alert' }, pickError) : null,
        !loading && editing === null && distros !== null && (error || !distros.length) ? h('button', {
          type: 'button', className: 'dwf-btn dwf-btn-outline dwf-retry', onClick: error ? retry.current ?? loadDistros : loadDistros, disabled: busy,
        }, t('retry')) : null,
        h('div', { ref: listRef, className: 'dwf-column', 'aria-busy': loading }, body),
        current && current.truncated ? h('div', { className: 'dwf-status' }, t('truncated', { count: current.entries.length })) : null,
        loading && current !== null ? h('div', { className: 'dwf-float', role: 'status' }, t('loading')) : null)

      const actions = h('div', { className: 'dwf-foot' },
        h('button', {
          type: 'button', className: 'dwf-toggle', 'aria-pressed': showHidden,
          onClick: () => setShowHidden((value) => !value),
        }, showHidden ? IconCheck(14) : null, t('showHidden')),
        h('span', { className: 'dwf-gap' }),
        !inline && current ? h('span', { className: 'dwf-unc', title: current.target }, busy ? t('adding') : current.target) : null,
        !inline && h('button', { type: 'button', className: 'dwf-btn dwf-btn-outline', onClick: onCancel, disabled: busy }, t('cancel')),
        h('button', {
          type: 'button', className: 'dwf-btn dwf-btn-primary', disabled: !selected,
          onClick: () => selected && onPick(selected.distro, selected.path),
        }, t(inline ? 'selectFolder' : 'open')))

      if (inline) return h('div', { className: 'dwf-inline' },
        distros?.length ? distroSelect : null,
        current ? h('p', { className: 'dwf-hint' }, t('inlineBrowseHint')) : null,
        distro ? pathControl : null,
        results,
        h('span', { className: 'dwf-unc', role: 'status', title: current?.path }, current?.path ?? ''),
        picking ? h('div', { className: 'dwf-status', role: 'status' }, t('adding')) : null,
        distro ? actions : null)

      return h(Frame, { className: 'dwf-browser', cardRef, label: t('wslTitle'), onDismiss: onCancel, onKeyDown },
        h('div', { className: 'dwf-bhead' },
          h('div', { className: 'dwf-titlerow' },
            h('button', { type: 'button', className: 'dwf-iconbtn', 'aria-label': t('back'), title: t('back'), onClick: onBack, disabled: busy }, IconBack()),
            h('h2', { className: 'dwf-title' }, t('wslTitle')),
            distroSelect,
            h('button', { type: 'button', className: 'dwf-iconbtn', 'aria-label': t('close'), title: t('close'), onClick: onCancel, disabled: busy }, IconClose())),
          pathControl,
          h('p', { className: 'dwf-hint' }, t('browseHint'))),
        results, actions)
    }

    return {
      selectionToOpen,
      inject: ['locale', 'remoteAccess', 'workspaceChooser'],
      apply(ctx) {
        const chooser = ctx.workspaceChooser
        const tf = ctx.locale.bind(NS)
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'WSL chooser dictionaries')
        const render = props => h(WslProvider, { ...props, t: tf })
        render.selfFramed = true
        const renderInline = props => typeof globalThis.__DSH_DIRECTORY_PICKER__?.pick === 'function'
          ? h(NativeWslProvider, { ...props, t: tf })
          : h(WslProvider, { ...props, t: tf, inline: true })

        ctx.remoteAccess.whenAccess('directoryPicker/pick', () => {
          let registration
          let probe
          let disposed = false
          const clear = () => {
            probe?.abort()
            probe = undefined
            registration?.()
            registration = undefined
            cache.distros = null
            cache.lists.clear()
          }

          // The Host may be Linux or refuse this Peer. Its own folder picker is
          // independent of the WSL routes, so only the WSL capability matters here.
          const recheck = async () => {
            if (disposed || registration || probe) return
            const controller = new AbortController()
            probe = controller
            try {
              const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(5000)])
              const result = await getJson('capabilities', {}, signal).catch(() => null)
              if (signal.aborted || result?.wsl !== true) return
              registration = chooser.register({
                id: 'wsl', label: () => tf('wsl'), description: tf('wslDesc'), icon: '▣',
                order: 10, render, renderInline, selfFramed: true,
              })
            } catch (error) {
              ctx.logger('dsh-wsl').warn('Could not register the WSL workspace provider', error)
            } finally {
              if (probe === controller) probe = undefined
            }
          }
          const reset = ctx.on('connection/reset', () => { clear(); return recheck() })
          if (typeof window !== 'undefined') window.addEventListener('focus', recheck)
          void recheck()
          return () => {
            disposed = true
            reset()
            if (typeof window !== 'undefined') window.removeEventListener('focus', recheck)
            clear()
          }
        })
      },
    }
})(require) },
})
