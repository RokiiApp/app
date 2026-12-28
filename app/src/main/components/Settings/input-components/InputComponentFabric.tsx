import StringInput from "./StringInput"
import NumberInput from "./NumberInput"
import BooleanInput from "./BooleanInput"
import { SelectInput } from "./SelectInput"
import { StoredSetting } from "@/stores/ExtensionSettingsStore"

type SettingValue = string | number | boolean

type InputFabricProps = {
    setting: StoredSetting<unknown>
    onChange: (value: SettingValue) => void
}

export function InputComponentFabric({ setting, onChange }: InputFabricProps) {
    const { value, options } = setting

    if (options && typeof value === "string") {
        const stringSetting: StoredSetting<string> = { ...setting, value }
        return <SelectInput
            setting={stringSetting}
            onChange={(nextValue) => onChange(nextValue)}
        />
    }

    if (typeof value === "string") {
        const stringSetting: StoredSetting<string> = { ...setting, value }
        return <StringInput
            setting={stringSetting}
            onChange={(nextValue) => onChange(nextValue)}
        />
    }

    if (typeof value === "number") {
        const numberSetting: StoredSetting<number> = { ...setting, value }
        return <NumberInput
            setting={numberSetting}
            onChange={(nextValue) => onChange(nextValue)}
        />
    }

    if (typeof value === "boolean") {
        const booleanSetting: StoredSetting<boolean> = { ...setting, value }
        return <BooleanInput
            setting={booleanSetting}
            onChange={(nextValue) => onChange(nextValue)}
        />
    }

    return null
}
