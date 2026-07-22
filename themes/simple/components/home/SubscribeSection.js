import { IconCode, IconMail, IconRss } from '@tabler/icons-react'
import HomeSection from './HomeSection'
import { homeCopy } from './copy'

export default function SubscribeSection({ lang }) {
  const copy = homeCopy(lang)
  return (
    <HomeSection
      id='subscribe'
      title={copy.subscribe}
      description={copy.subscribeDescription}
    >
      <div className='flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium'>
        <a
          href='/rss/feed.xml'
          className='inline-flex items-center gap-2 text-blue-700 hover:text-red-500 dark:text-blue-300'
        >
          <IconRss aria-hidden='true' size={18} stroke={1.8} />
          {copy.rss}
        </a>
        <a
          href='/rss/atom.xml'
          className='inline-flex items-center gap-2 text-blue-700 hover:text-red-500 dark:text-blue-300'
        >
          <IconMail aria-hidden='true' size={18} stroke={1.8} />
          {copy.atom}
        </a>
        <a
          href='/rss/feed.json'
          className='inline-flex items-center gap-2 text-blue-700 hover:text-red-500 dark:text-blue-300'
        >
          <IconCode aria-hidden='true' size={18} stroke={1.8} />
          JSON Feed
        </a>
      </div>
    </HomeSection>
  )
}
