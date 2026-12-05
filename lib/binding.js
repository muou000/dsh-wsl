import { homedir } from 'node:os'
import path from 'node:path'

export function dataDirectory() {
  const dir = process.env.DSH_SSH_DATA_DIR ?? path.join(homedir(), '.dsh-ssh')
  if (!path.isAbsolute(dir)) throw new Error('DSH_SSH_DATA_DIR must be an absolute path')
  return path.resolve(dir)
}
