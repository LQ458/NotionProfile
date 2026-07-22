import SmartLink from '@/components/SmartLink'
import { homeCopy } from '@/lib/content/home-copy'
import { useGlobal } from '@/lib/global'
import {
  IconCompass,
  IconFileText,
  IconFolders,
  IconNotes,
  IconTag,
  IconTools
} from '@tabler/icons-react'
import CompactPostList from './CompactPostList'
import FeedLinks from './FeedLinks'
import HomeSection from './HomeSection'
import { PostGrid } from './PostCard'

const sectionLabels = {
  en: {
    articles: 'Articles and research',
    guides: 'Guides',
    latest: 'Last updated',
    notes: 'Notes',
    projects: 'Projects',
    relatedTags: 'Related tags',
    startHere: 'Start here'
  },
  zh: {
    articles: '文章与研究',
    guides: '指南',
    latest: '最近更新',
    notes: '笔记',
    projects: '项目',
    relatedTags: '相关标签',
    startHere: '从这里开始'
  }
}

export default function TopicHub({ category, siteInfo, topicHub }) {
  const { lang } = useGlobal()
  const isChinese = String(lang).toLowerCase().startsWith('zh')
  const labels = isChinese ? sectionLabels.zh : sectionLabels.en
  const copy = homeCopy(lang)
  const hub = topicHub || {}
  const articles = withoutPosts(hub.articles || [], hub.startHere || [])

  return (
    <div className='w-full pb-12'>
      <header className='mx-3 mb-4 mt-8 flex items-start gap-4 border-b border-gray-200 pb-7 dark:border-gray-800'>
        <span className='flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-700 text-white shadow-md'>
          <IconFolders aria-hidden='true' size={21} stroke={1.8} />
        </span>
        <div className='min-w-0'>
          <p className='text-sm font-semibold text-indigo-700 dark:text-indigo-300'>
            {copy.topics}
          </p>
          <h1 className='mt-1 break-words text-3xl font-semibold text-gray-950 dark:text-white'>
            {category}
          </h1>
          <div className='mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-gray-600 dark:text-gray-400'>
            {hub.lastUpdated && (
              <span>
                {labels.latest}: {formatDate(hub.lastUpdated, lang)}
              </span>
            )}
            <FeedLinks inline topic={category} />
          </div>
        </div>
      </header>

      <HubGridSection
        icon={IconCompass}
        title={labels.startHere}
        posts={hub.startHere}
        columns={2}
        siteInfo={siteInfo}
      />
      <HubGridSection
        icon={IconFileText}
        title={labels.guides}
        posts={hub.guides}
        siteInfo={siteInfo}
      />
      <HubGridSection
        icon={IconFileText}
        title={labels.articles}
        posts={articles}
        siteInfo={siteInfo}
      />
      {hub.notes?.length > 0 && (
        <HomeSection icon={IconNotes} title={labels.notes}>
          <CompactPostList posts={hub.notes} />
        </HomeSection>
      )}
      <HubGridSection
        icon={IconTools}
        title={labels.projects}
        posts={hub.projects}
        columns={2}
        siteInfo={siteInfo}
      />

      {hub.tags?.length > 0 && (
        <HomeSection icon={IconTag} title={labels.relatedTags}>
          <div className='flex flex-wrap gap-3'>
            {hub.tags.map(tag => {
              const name = typeof tag === 'string' ? tag : tag.name
              return (
                <SmartLink
                  key={name}
                  href={`/tag/${encodeURIComponent(name)}`}
                  className='inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm text-gray-700 shadow-sm hover:border-indigo-300 hover:text-indigo-700 dark:border-black dark:bg-hexo-black-gray dark:text-gray-300 dark:hover:border-indigo-700 dark:hover:text-indigo-300'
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

function HubGridSection({ columns, icon, posts, siteInfo, title }) {
  if (!posts?.length) return null
  return (
    <HomeSection icon={icon} title={title}>
      <PostGrid columns={columns} posts={posts} siteInfo={siteInfo} />
    </HomeSection>
  )
}

function withoutPosts(posts, excluded) {
  const excludedIds = new Set(
    excluded.map(post => post.id || post.href).filter(Boolean)
  )
  return posts.filter(post => !excludedIds.has(post.id || post.href))
}

function formatDate(value, lang) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(
    String(lang).toLowerCase().startsWith('zh') ? 'zh-CN' : 'en',
    { dateStyle: 'medium' }
  ).format(date)
}
