# WSL integration

The Host, picker, icon and tests in `@muou000/dsh-wsl` are adapted from `dsh-wsl-folder` 1.1.1 by LyuYuxin. This directory retains the Host and the upstream MIT copyright and permission notice. [Pinned upstream source](https://github.com/LyuYuxin/dsh-wsl-folder/tree/ada27a1921a17646197c408c8564d00e1c4e4276) · [License](./LICENSE)

## Changes for DSH 0.2.2-rc.5

- The standalone plugin registers with `@muou000/dsh-workspace-chooser` after an affirmative Host probe. Desktop opens a Windows dialog rooted at the selected distribution. Web and legacy chooser clients browse Linux directories in the app.
- The existing `api/dsh-ssh/wsl` route prefix and folder storage location are preserved for compatibility. `remote: true` permits authenticated owners to browse remotely; the native dialog still requires a local Desktop request. The capability probe performs no WSL operation.
- The WSL origin of a selected Windows drive folder is stored in `wsl-folders.json` under `DSH_SSH_DATA_DIR` (by default `~/.dsh-ssh`). The latest selection for a folder provides its distro for future user terminals. Its descendants inherit that selection. Custom `[automount] root` is supported. Disabling automount in the distro's configuration keeps those paths in the distro.
- `terminal: true` adapts the current DSH `TerminalController.userLaunch` result. Windows supplies the PTY working directory. The `wsl.exe -d <distro> --cd <Linux path>` argument vector places the user shell in the selected directory. Agent terminals keep the execution profile and sandbox policy chosen by DSH.
- `write: true` adapts the local provider's publication primitives for WSL share destinations in text and binary writes, edit, patch and move operations. The sandbox subclass still checks each target. New-file publication uses exclusive copy, so another observer may briefly see partial contents. Existing files use rename. Regular Windows volumes retain native publication.
- `paths: true` repairs an incomplete WSL UNC spelling at the DSH local provider's `resolve` and `lstat` methods when the operation's working directory belongs to that distribution. Components that call Node's filesystem directly receive Node's standard behavior. Unloading the Host feature releases its registrations and method adaptations.

## Regression coverage

Run `npm test` from the repository. Tests use injected services and mocked filesystem calls. They do not start WSL, open the Windows dialog, launch a terminal or change your saved workspace origins.
