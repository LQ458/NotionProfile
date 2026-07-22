import { useGlobal } from '@/lib/global'
import { IconRss } from '@tabler/icons-react'

export default function SubscribeCTA({ topic }) {
  const { lang } = useGlobal()
  const isChinese = String(lang).toLowerCase().startsWith('zh')
  const title = isChinese ? '继续关注' : 'Follow updates'
  const description = isChinese
    ? '通过 RSS 获取新文章、研究和重要更新。'
    : 'Use RSS for new articles, research, and important updates.'

  return (
    <section className='my-8 border-y border-gray-200 py-6 dark:border-gray-800'>
      <h2 className='text-lg font-semibold text-gray-950 dark:text-white'>
        {title}
      </h2>
      <p className='mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400'>
        {description}
      </p>
      <div className='mt-4 flex flex-wrap gap-5 text-sm font-medium'>
        <a
          href='/rss/feed.xml'
          className='inline-flex items-center gap-1 text-blue-700 hover:text-red-500 dark:text-blue-300'
        >
          <IconRss aria-hidden='true' size={16} stroke={1.8} />
          RSS
        </a>
        {topic && (
          <a
            href={`/rss/category/${encodeURIComponent(topic)}/feed.xml`}
            className='inline-flex items-center gap-1 text-blue-700 hover:text-red-500 dark:text-blue-300'
          >
            <IconRss aria-hidden='true' size={16} stroke={1.8} />
            {topic}
          </a>
        )}
      </div>
    </section>
  )
}
