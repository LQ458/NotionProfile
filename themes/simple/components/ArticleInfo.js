import NotionIcon from '@/components/NotionIcon'
import SmartLink from '@/components/SmartLink'
import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import {
  IconCalendar,
  IconCategory,
  IconCode,
  IconRefresh,
  IconUser
} from '@tabler/icons-react'
import CONFIG from '../config'

const labels = {
  en: {
    category: 'Category',
    lastVerified: 'Verified',
    published: 'Published',
    series: 'Series',
    updated: 'Updated',
    versions: 'Versions'
  },
  zh: {
    category: '分类',
    lastVerified: '复测',
    published: '发布',
    series: '系列',
    updated: '更新',
    versions: '版本'
  }
}

export default function ArticleInfo({ post }) {
  const { lang } = useGlobal()
  const text = String(lang).toLowerCase().startsWith('zh')
    ? labels.zh
    : labels.en

  return (
    <header className='mt-2 border-b border-gray-200 pb-8 text-gray-600 dark:border-gray-800 dark:text-gray-400'>
      <h1 className='blog-item-title mb-4 text-2xl font-semibold leading-tight text-gray-950 no-underline dark:text-white md:text-3xl'>
        {siteConfig('POST_TITLE_ICON') && <NotionIcon icon={post?.pageIcon} />}
        {post?.title}
      </h1>

      {post?.summary && (
        <p className='max-w-3xl text-base leading-7 text-gray-700 dark:text-gray-300'>
          {post.summary}
        </p>
      )}

      {post?.type !== 'Page' && (
        <div className='mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm'>
          <a
            href={siteConfig('SIMPLE_AUTHOR_LINK', null, CONFIG)}
            className='inline-flex items-center gap-1 hover:text-red-500'
          >
            <IconUser aria-hidden='true' size={15} stroke={1.7} />
            {siteConfig('AUTHOR')}
          </a>
          <Meta
            icon={IconCalendar}
            label={text.published}
            value={post?.publishDay}
          />
          <Meta
            icon={IconRefresh}
            label={text.updated}
            value={post?.lastEditedDay}
          />
          <Meta
            icon={IconRefresh}
            label={text.lastVerified}
            value={formatValue(post?.lastVerified, lang, true)}
          />
          <Meta
            icon={IconCode}
            label={text.versions}
            value={formatValue(post?.techVersions, lang)}
          />
          {post?.category && (
            <SmartLink
              href={`/category/${encodeURIComponent(post.category)}`}
              className='inline-flex items-center gap-1 hover:text-red-500'
            >
              <IconCategory aria-hidden='true' size={15} stroke={1.7} />
              {text.category}: {post.category}
            </SmartLink>
          )}
          {post?.series && (
            <span>
              {text.series}: {post.series}
            </span>
          )}
          {post?.contentType && <span>{post.contentType}</span>}
          {post?.updateType && post.updateType !== 'Minor' && (
            <span>{post.updateType}</span>
          )}
        </div>
      )}

      {post?.type !== 'Page' && post?.tags?.length > 0 && (
        <div className='mt-4 flex flex-wrap gap-x-3 gap-y-1 text-sm'>
          {post.tags.map(tag => (
            <SmartLink
              key={tag}
              href={`/tag/${encodeURIComponent(tag)}`}
              className='hover:text-red-500'
            >
              #{tag}
            </SmartLink>
          ))}
        </div>
      )}
    </header>
  )
}

function formatValue(value, lang, isDate = false) {
  if (!value) return ''
  if (Array.isArray(value)) return value.join(', ')
  if (!isDate) return value

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(
    String(lang).toLowerCase().startsWith('zh') ? 'zh-CN' : 'en',
    { dateStyle: 'medium' }
  ).format(date)
}

function Meta({ icon: Icon, label, value }) {
  if (!value) return null
  return (
    <span className='inline-flex items-center gap-1'>
      <Icon aria-hidden='true' size={15} stroke={1.7} />
      {label}: {value}
    </span>
  )
}
