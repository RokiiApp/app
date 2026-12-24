import { getHotkey } from "@/main/utils/getHotkey"
import { InputComponent } from "./InputComponent"
import { TitleLayout } from "./TitleLayout"
import { useEffect, useState } from "react"
import { WindowManager, ShortcutStatus } from "@/services/WindowManager"

const Hotkey: InputComponent<string> = ({ setting, onChange }) => {
  const { id, value, description, label } = setting
  const [status, setStatus] = useState<ShortcutStatus>(WindowManager.getShortcutStatus())

  useEffect(() => {
    return WindowManager.subscribeShortcutStatus(setStatus)
  }, [])

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    const newHotkey = getHotkey(event)
    if (!newHotkey) return
    onChange(newHotkey)
  }

  return (
    <TitleLayout id={id} title={label} description={description}>
      <input
        type="text"
        readOnly id={id} value={value} onKeyDown={onKeyDown}
        className={`
          w-full h-10 text-base px-3 text-[var(--foreground-color)]
          bg-[var(--control-background)] rounded-md border border-[var(--control-border)]
          outline-none focus:ring-2 focus:ring-[var(--ring)]
        `}
      />
      <p className="mt-1 text-xs text-[var(--text-muted)]" role="status">
        {status.message}
      </p>
    </TitleLayout>
  )
}

export default Hotkey
