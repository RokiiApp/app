import { StoredSetting } from "@/stores/ExtensionSettingsStore"

export type InputComponentProps<T = unknown> = {
    setting: StoredSetting<T>
    onChange: (value: T) => void
}

export type InputComponent<T = unknown> = React.FC<InputComponentProps<T>>
