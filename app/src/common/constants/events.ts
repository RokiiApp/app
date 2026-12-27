export const CHANNELS = {
  ClearInput: 'clear-input',
  ShowTerm: 'show-term',
  FocusInput: 'focus-input',
  FocusPreview: 'focus-preview',
  ExtensionsChanged: 'extensions-changed',
  ShowToast: 'show-toast'
} as const

export type FocusableChannel = typeof CHANNELS.FocusInput | typeof CHANNELS.FocusPreview

export interface ChannelInterfaces {
  [CHANNELS.ClearInput]: undefined
  [CHANNELS.ShowTerm]: string
  [CHANNELS.FocusInput]: undefined
  [CHANNELS.FocusPreview]: undefined
  [CHANNELS.ShowToast]: import('@rokii/api').ToastInput
}

export type ChannelInterfacesWithoutNeccesaryArgs = {
  [K in keyof ChannelInterfaces]: ChannelInterfaces[K] extends undefined ? K : never;
}[keyof ChannelInterfaces]

export type ChannelInterfacesWithNeccesaryArgs = {
  [K in keyof ChannelInterfaces]: ChannelInterfaces[K] extends undefined ? never : K;
}[keyof ChannelInterfaces]

