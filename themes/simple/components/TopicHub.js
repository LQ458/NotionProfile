import SmartLink from '@/components/SmartLink'
import { useGlobal } from '@/lib/global'
import { IconRss, IconTag } from '@tabler/icons-react'
import ContentRows from './home/ContentRows'
import HomeSection from './home/HomeSection'
import { homeCopy } from './home/copy'

const sectionLabels = {
  en: {
    articles: 'Articles and research',
    guides: 'Guides',
    latest: 'Last updated',
    notes: 'Notes',
    projects: 'Projects',
    startHere: 'Start here'
  },
  zh: {
    articles: '文章与研究',
    guides: '指南',
    latest: '最近更新',
    notes: '笔记',
    projects: '项目',
    startHere: '从这里开始'
  }
}

export default function TopicHub({ category, topicHub }) {
  const { lang } = useGlobal()
  const isChinese = String(lang).toLowerCase().startsWith('zh')
  const labels = isChinese ? sectionLabels.zh : sectionLabels.en
  const copy = homeCopy(lang)
  const hub = topicHub || {}

  return (
    <div className='w-full pb-12 md:pr-8'>
      <header className='pb-10'>
        <p className='text-xs font-semibold uppercase text-gray-500 dark:text-gray-400'>
          {copy.topics}
        </p>
        <h1 className='mt-3 text-3xl font-semibold text-gray-950 dark:text-white'>
          {category}
        </h1>
        <div className='mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-600 dark:text-gray-400'>
          {hub.lastUpdated && (
            <span>
              {labels.latest}: {formatDate(hub.lastUpdated, lang)}
            </span>
          )}
          <a
            href={`/rss/category/${encodeURIComponent(category)}/feed.xml`}
            className='inline-flex items-center gap-1 font-medium text-blue-700 hover:text-red-500 dark:text-blue-300'
          >
            <IconRss aria-hidden='true' size={16} stroke={1.8} />
            RSS
          </a>
        </div>
      </header>

      <HubSection title={labels.startHere} posts={hub.startHere} />
      <HubSection title={labels.guides} posts={hub.guides} />
      <HubSection title={labels.articles} posts={hub.articles} />
      <HubSection title={labels.notes} posts={hub.notes} compact />
      <HubSection title={labels.projects} posts={hub.projects} />

      {hub.tags?.length > 0 && (
        <HomeSection title={isChinese ? '相关标签' : 'Related tags'}>
          <div className='flex flex-wrap gap-3'>
            {hub.tags.map(tag => {
              const name = typeof tag === 'string' ? tag : tag.name
              return (
                <SmartLink
                  key={name}
                  href={`/tag/${encodeURIComponent(name)}`}
                  className='inline-flex items-center gap-1 text-sm text-gray-700 hover:text-red-500 dark:text-gray-300'
                >
                  <IconTag aria-hidden='true' size={15} stroke={1.7} />
                  {name}
                </SmartLink>
              )
            })}
          </div>
        </HomeSection>
      )}
    </div>
  )
}

function formatDate(value, lang) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(
    String(lang).toLowerCase().startsWith('zh') ? 'zh-CN' : 'en',
    { dateStyle: 'medium' }
  ).format(date)
}

function HubSection({ compact = false, posts, title }) {
  if (!posts?.length) return null
  return (
    <HomeSection title={title}>
      <ContentRows compact={compact} posts={posts} />
    </HomeSection>
  )
}
