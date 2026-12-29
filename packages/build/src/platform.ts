import os from 'node:os'
import path from 'node:path'

export function getAppDataPath(
  platform = process.platform,
  env = process.env,
  homedir = os.homedir()
): string {
  if (platform === 'win32') {
    return env.APPDATA ?? path.join(homedir, 'AppData', 'Roaming')
  }

  if (platform === 'darwin') {
    return path.join(homedir, 'Library', 'Application Support')
  }

  if (platform === 'linux') {
    return env.XDG_DATA_HOME ?? path.join(homedir, '.local', 'share')
  }
  
  throw new Error(`Unsupported platform for Rokii development mode: ${platform}`)
}
