import { create } from 'zustand'

/** `percent` is null while the size of the download is unknown */
export type InstallProgress =
  | { step: 'downloading', percent: number | null }
  | { step: 'installing' }

type InstallProgressState = {
  /** The plugins being installed or updated, by name */
  progress: Record<string, InstallProgress | undefined>
}

export const useInstallProgress = create<InstallProgressState>(() => ({ progress: {} }))

export const setInstallProgress = (name: string, value: InstallProgress | undefined) =>
  useInstallProgress.setState(({ progress }) => ({ progress: { ...progress, [name]: value } }))

export const formatInstallProgress = (progress: InstallProgress) => {
  if (progress.step === 'installing') return 'Installing…'
  return progress.percent === null ? 'Downloading…' : `Downloading… ${progress.percent}%`
}
