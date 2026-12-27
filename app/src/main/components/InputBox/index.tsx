import { memo } from 'react'
import { Autocomplete } from './Autocomplete'
import { SearchBar } from './SearchBar'
import { BackButton } from '../BackButton'
import { useRokiiNavigation } from '@/main/context/NavigationContext'

const InputBox = ({ keepTerm = false }: { keepTerm?: boolean }) => {
  const navigation = useRokiiNavigation()
  const isRoot = navigation.stack.length === 1

  return (
    <div className='flex items-center gap-2 h-full'>
      {!isRoot && <BackButton />}

      <div className="relative z-[2] flex h-10 min-w-0 flex-1 items-center">
        <Autocomplete />
        <SearchBar keepTerm={keepTerm} />
      </div>

    </div>
  )
}

const memoizedInputBox = memo(InputBox)

export { memoizedInputBox as InputBox }
