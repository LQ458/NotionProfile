import { useGlobal } from '@/lib/global'
import { IconRss } from '@tabler/icons-react'
import FeedLinks from './FeedLinks'

export default function ArticleFollow({ topic }) {
  const { lang } = useGlobal()
  const isChinese = String(lang).toLowerCase().startsWith('zh')

  return (
    <section className='my-8 border-y border-gray-200 py-6 dark:border-gray-800'>
      <h2 className='flex items-center gap-2 text-lg font-semibold text-gray-950 dark:text-white'>
        <IconRss aria-hidden='true' size={19} stroke={1.8} />
        {isChinese ? '继续关注' : 'Follow updates'}
      </h2>
      <p className='mb-4 mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400'>
        {isChinese
          ? '通过开放 Feed 获取新文章、研究和重要更新。'
          : 'Use open feeds for new articles, research, and important updates.'}
      </p>
      <FeedLinks inline topic={topic} />
    </section>
  )
}
