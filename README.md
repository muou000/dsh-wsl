# @muou000/dsh-wsl

WSL workspace picker, WSL-aware user terminals, UNC path repair and Windows filesystem publication support for DeepSeek Harness.

The package registers WSL Host routes on Windows and contributes the WSL provider to `@muou000/dsh-workspace-chooser`.

## Release

```sh
npm ci
npm run build:client
npm run check
npm publish --access public
```

Publishing uses the repository `NPM_TOKEN` secret and a matching `v*` tag.
