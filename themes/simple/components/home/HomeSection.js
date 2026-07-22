import SmartLink from '@/components/SmartLink'
import { IconArrowRight } from '@tabler/icons-react'

export default function HomeSection({
  children,
  description,
  href,
  id,
  linkLabel,
  title
}) {
  return (
    <section
      id={id}
      className='border-t border-gray-200 py-10 dark:border-gray-800'
    >
      <header className='mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between'>
        <div className='max-w-2xl'>
          <h2 className='text-xl font-semibold text-gray-950 dark:text-white'>
            {title}
          </h2>
          {description && (
            <p className='mt-2 leading-7 text-gray-600 dark:text-gray-400'>
              {description}
            </p>
          )}
        </div>
        {href && linkLabel && (
          <SmartLink
            href={href}
            className='inline-flex shrink-0 items-center gap-1 text-sm font-medium text-blue-700 hover:text-red-500 dark:text-blue-300'
          >
            {linkLabel}
            <IconArrowRight aria-hidden='true' size={16} stroke={1.8} />
          </SmartLink>
        )}
      </header>
      {children}
    </section>
  )
}
