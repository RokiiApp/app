import { SmartIcon } from '@rokii/ui'
import type { Result } from '@/entities/result/Result'
import { useNavigation } from '@rokii/api'

interface ResultProps {
    isSelected: boolean
    result: Result
}

function ResultItem({ isSelected, result }: ResultProps) {
    const { icon, title, subtitle, extension } = result
    const navigation = useNavigation()

    return (
        <div
            className={
                `flex gap-3 justify-between items-center
                w-full min-h-12 rounded-lg cursor-pointer px-2 py-1.5 hover:bg-result-background-hover mb-1
                ${isSelected ? "bg-result-background-selected" : "bg-result-background"}`
            }
            onClick={(e) => {result.onSelect(e, navigation)}}
        >

            <div className="min-w-0 flex-1 flex items-center gap-2">
                {icon && <SmartIcon path={icon} className="h-9 w-9 shrink-0 object-contain" />}
                <div className="min-w-0 flex-1 flex items-baseline gap-2">
                    {title &&
                        <span className={`${isSelected ? "text-result-title-selected" : "text-result-title"} text-sm font-medium shrink-0 max-w-[65%] truncate`}>
                            {title}
                        </span>
                    }
                    {subtitle &&
                        <span className={`${isSelected ? "text-result-subtitle-selected" : "text-result-subtitle"} min-w-0 truncate text-xs font-normal`}>
                            {subtitle}
                        </span>}
                </div>
            </div>

            <div aria-label='extension-name' className='shrink-0 text-xs text-input opacity-80'>
                {extension}
            </div>
        </div>
    )
}

export default ResultItem
