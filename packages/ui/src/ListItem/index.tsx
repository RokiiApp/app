import type { HTMLAttributes, ReactNode } from 'react'
import { SmartIcon } from '../SmartIcon'
import styles from './styles.module.css'

export interface ListItemProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  isSelected?: boolean
  icon?: ReactNode
  title?: ReactNode
  subtitle?: ReactNode
  extension?: ReactNode
  tagName?: 'div' | 'button'
}

export const ListItem = ({
  isSelected = false,
  icon,
  title,
  subtitle,
  extension,
  className,
  tagName = 'div',
  ...props
}: ListItemProps) => {
  const itemClassName = [
    styles.item,
    isSelected ? styles.selected : '',
    tagName === 'button' ? styles.button : '',
    className
  ].filter(Boolean).join(' ')

  const content = (
    <>
    <div className={styles.content}>
      {typeof icon === 'string' && icon
        ? <SmartIcon path={icon} className={styles.icon} />
        : icon
      }
      {(title || subtitle) && (
        <div className={styles.text}>
          {title && (
            <span className={[
              styles.title,
              isSelected ? styles.titleSelected : ''
            ].filter(Boolean).join(' ')}>
              {title}
            </span>
          )}
          {subtitle && (
            <span className={[
              styles.subtitle,
              isSelected ? styles.subtitleSelected : ''
            ].filter(Boolean).join(' ')}>
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>

    {extension && (
      <div aria-label="extension-name" className={styles.extension}>
        {extension}
      </div>
    )}
    </>
  )

  return tagName === 'button'
    ? <button type="button" {...props} className={itemClassName}>{content}</button>
    : <div {...props} className={itemClassName}>{content}</div>
}
