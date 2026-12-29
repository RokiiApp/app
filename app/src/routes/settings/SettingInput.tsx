import type { PropsWithChildren } from 'react'
import { Checkbox } from '@/main/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/main/components/ui/select'
import type { StoredSetting } from '@/stores/ExtensionSettingsStore'

export const fieldClassName = 'w-full h-10 text-base px-3 text-[var(--foreground-color)] bg-[var(--control-background)] rounded-md border border-[var(--control-border)] outline-none focus:ring-2 focus:ring-[var(--ring)]'

export const TitleLayout = ({ setting: { id, label, description }, children }: PropsWithChildren<{ setting: StoredSetting }>) => (
  <div>
    <label
      htmlFor={id}
      className="text-input block mb-2 text-base font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
    >
      {label}
    </label>
    {children}
    {description && <p className="mt-1 text-sm text-input-autocomplete">{description}</p>}
  </div>
)

/** The input matching the type of the value of a setting */
export const SettingInput = ({ setting, onChange }: {
  setting: StoredSetting
  onChange: (value: string | number | boolean) => void
}) => {
  const { id, label, description, options, value } = setting

  if (typeof value === 'boolean') {
    return (
      <div className="items-top flex space-x-2">
        <Checkbox id={id} onCheckedChange={onChange} checked={value} />

        <div className="grid gap-1.5 leading-none">
          <label
            htmlFor={id}
            className="text-input text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
          >
            {label}
          </label>
          {description && <p className="text-sm text-input-autocomplete">{description}</p>}
        </div>
      </div>
    )
  }

  if (options && typeof value === 'string') {
    return (
      <TitleLayout setting={setting}>
        <Select onValueChange={onChange} defaultValue={value}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Theme" />
          </SelectTrigger>
          <SelectContent>
            {options.map(option => (
              <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </TitleLayout>
    )
  }

  if (typeof value !== 'string' && typeof value !== 'number') return null

  return (
    <TitleLayout setting={setting}>
      <input
        id={id}
        type={typeof value === 'number' ? 'number' : 'text'}
        value={value}
        onChange={e => onChange(typeof value === 'number' ? +e.target.value : e.target.value)}
        className={fieldClassName}
      />
    </TitleLayout>
  )
}
