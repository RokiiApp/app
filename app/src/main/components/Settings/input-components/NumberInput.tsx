import { InputComponent } from "./InputComponent";
import { TitleLayout } from "./TitleLayout";

const NumberInput: InputComponent<number> = ({ setting, onChange }) => {
    const { id, value, label, description } = setting
    return (
        <TitleLayout id={id} title={label} description={description}>
            <input
                id={id}
                type="number"
                value={value}
                onChange={(e) => onChange(+e.target.value)}
                className="w-full h-10 text-base px-3 text-[var(--foreground-color)] bg-[var(--control-background)] rounded-md border border-[var(--control-border)] outline-none focus:ring-2 focus:ring-[var(--ring)]"
            />
        </TitleLayout>
    )
}

export default NumberInput
