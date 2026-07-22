import SmartLink from '@/components/SmartLink'
import { IconArrowRight, IconFolder } from '@tabler/icons-react'

export default function TopicGrid({ lang, topics = [] }) {
  if (!topics.length) return null
  const isChinese = String(lang).toLowerCase().startsWith('zh')

  return (
    <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
      {topics.map(topic => {
        const name = topic.category || topic.name
        const count = topic.count ?? topic.posts?.length ?? 0
        return (
          <SmartLink
            key={name}
            href={`/category/${encodeURIComponent(name)}`}
            className='group/topic flex min-h-28 items-start justify-between gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-indigo-300 hover:shadow-md dark:border-black dark:bg-hexo-black-gray dark:hover:border-indigo-700'
          >
            <span className='min-w-0'>
              <span className='flex items-center gap-2 font-semibold text-gray-950 dark:text-white'>
                <span className='flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'>
                  <IconFolder aria-hidden='true' size={16} stroke={1.8} />
                </span>
                <span className='break-words'>{name}</span>
              </span>
              <span className='mt-3 block text-sm text-gray-500 dark:text-gray-400'>
                {count} {isChinese ? '篇内容' : count === 1 ? 'post' : 'posts'}
              </span>
            </span>
            <IconArrowRight
              aria-hidden='true'
              className='mt-2 shrink-0 opacity-40 transition group-hover/topic:translate-x-1 group-hover/topic:opacity-100'
              size={17}
              stroke={1.8}
            />
          </SmartLink>
        )
      })}
    </div>
  )
}
