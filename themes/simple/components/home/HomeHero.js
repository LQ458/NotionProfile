import SmartLink from '@/components/SmartLink'
import { siteConfig } from '@/lib/config'
import { IconArrowDown, IconRss } from '@tabler/icons-react'
import { homeCopy } from './copy'

export default function HomeHero({ hasFeatured, lang, siteInfo }) {
  const copy = homeCopy(lang)

  return (
    <section className='pb-12 md:pr-8'>
      <p className='text-xs font-semibold uppercase text-gray-500 dark:text-gray-400'>
        {copy.heroKicker}
      </p>
      <h1 className='mt-3 max-w-3xl text-3xl font-semibold leading-tight text-gray-950 dark:text-white md:text-4xl'>
        {siteConfig('AUTHOR')}
      </h1>
      <p className='mt-4 max-w-3xl text-lg leading-8 text-gray-700 dark:text-gray-300'>
        {copy.heroStatement}
      </p>
      {siteInfo?.description && (
        <p className='mt-3 max-w-2xl leading-7 text-gray-600 dark:text-gray-400'>
          {siteInfo.description}
        </p>
      )}
      <div className='mt-6 flex flex-wrap items-center gap-5 text-sm font-medium'>
        {hasFeatured && (
          <SmartLink
            href='#start-here'
            className='inline-flex items-center gap-1 text-blue-700 hover:text-red-500 dark:text-blue-300'
          >
            {copy.featured}
            <IconArrowDown aria-hidden='true' size={16} stroke={1.8} />
          </SmartLink>
        )}
        <a
          href='/rss/feed.xml'
          className='inline-flex items-center gap-1 text-gray-700 hover:text-red-500 dark:text-gray-300'
        >
          <IconRss aria-hidden='true' size={16} stroke={1.8} />
          {copy.rss}
        </a>
      </div>
    </section>
  )
}
