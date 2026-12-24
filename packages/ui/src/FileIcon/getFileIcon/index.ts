import { invoke } from '@tauri-apps/api/core'
import memoize from 'just-memoize'

/**
 * Get system icon for file
 * @param filePath File path
 */

const getFileIcon = async (filePath: string) => {
  const nativeIcon = await invoke<string>('get_file_icon', { filePath })
  return nativeIcon
}

export default memoize(getFileIcon)
