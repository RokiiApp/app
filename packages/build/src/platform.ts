import os from 'node:os'
import path from 'node:path'

export function getAppDataPath(
  env = process.env,
  homedir = os.homedir()
): string {
  return env.XDG_DATA_HOME ?? path.join(homedir, '.local', 'share')
}
