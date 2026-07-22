import SmartLink from '@/components/SmartLink'
import { IconArrowRight, IconFolder } from '@tabler/icons-react'
import HomeSection from './HomeSection'
import { homeCopy } from './copy'

export default function TopicHubs({ lang, topics }) {
  if (!topics?.length) return null
  const copy = homeCopy(lang)
  const isChinese = String(lang).toLowerCase().startsWith('zh')

  return (
    <HomeSection
      id='topics'
      title={copy.topics}
      description={copy.topicsDescription}
      href='/category'
      linkLabel={copy.topics}
    >
      <div className='grid gap-3 sm:grid-cols-2'>
        {topics.map(topic => {
          const count = topic.count ?? topic.posts?.length ?? 0
          return (
            <SmartLink
              key={topic.category || topic.name}
              href={`/category/${encodeURIComponent(topic.category || topic.name)}`}
              className='group flex min-h-24 items-start justify-between gap-5 rounded-md border border-gray-200 p-4 transition-colors hover:border-gray-400 dark:border-gray-800 dark:hover:border-gray-600'
            >
              <div>
                <div className='flex items-center gap-2 font-semibold text-gray-950 dark:text-white'>
                  <IconFolder aria-hidden='true' size={17} stroke={1.7} />
                  {topic.category || topic.name}
                </div>
                <p className='mt-2 text-sm text-gray-500 dark:text-gray-400'>
                  {count}{' '}
                  {isChinese ? '篇内容' : count === 1 ? 'post' : 'posts'}
                </p>
              </div>
              <IconArrowRight
                aria-hidden='true'
                className='mt-1 shrink-0 opacity-40 transition-all group-hover:translate-x-0.5 group-hover:opacity-100'
                size={17}
                stroke={1.8}
              />
            </SmartLink>
          )
        })}
      </div>
    </HomeSection>
  )
}
