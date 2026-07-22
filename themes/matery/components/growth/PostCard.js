import LazyImage from '@/components/LazyImage'
import NotionIcon from '@/components/NotionIcon'
import SmartLink from '@/components/SmartLink'
import { siteConfig } from '@/lib/config'
import { IconCalendar, IconFolder } from '@tabler/icons-react'

export default function PostCard({ post, siteInfo }) {
  if (!post) return null
  const cover = post.pageCoverThumbnail || post.pageCover || siteInfo?.pageCover
  const date = post.publishDay || post.date?.start_date || post.lastEditedDay

  return (
    <article className='group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-md transition duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-black dark:bg-hexo-black-gray'>
      {cover ? (
        <SmartLink
          href={post.href}
          className='relative block aspect-[16/9] overflow-hidden bg-gray-200 dark:bg-gray-900'
        >
          <LazyImage
            src={cover}
            alt={post.title || ''}
            className='h-full w-full object-cover transition duration-500 group-hover:scale-105 group-hover:brightness-75'
          />
          <span className='absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-b from-transparent to-black opacity-80' />
          <h3 className='absolute inset-x-0 bottom-0 z-10 p-5 text-xl font-semibold leading-7 text-white shadow-text'>
            {siteConfig('POST_TITLE_ICON') && (
              <NotionIcon icon={post.pageIcon} />
            )}
            {post.title}
          </h3>
        </SmartLink>
      ) : (
        <h3 className='px-5 pt-5 text-xl font-semibold leading-7 text-gray-950 dark:text-white'>
          <SmartLink href={post.href} className='hover:text-indigo-700 dark:hover:text-indigo-300'>
            {post.title}
          </SmartLink>
        </h3>
      )}

      <div className='flex flex-1 flex-col p-5'>
        {post.summary && (
          <p className='line-clamp-3 text-sm leading-6 text-gray-600 dark:text-gray-400'>
            {post.summary}
          </p>
        )}
        <div className='mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-5 text-xs text-gray-500 dark:text-gray-400'>
          {date && (
            <span className='inline-flex items-center gap-1'>
              <IconCalendar aria-hidden='true' size={14} stroke={1.7} />
              {date}
            </span>
          )}
          {post.category && (
            <SmartLink
              href={`/category/${encodeURIComponent(post.category)}`}
              className='inline-flex items-center gap-1 hover:text-indigo-700 dark:hover:text-indigo-300'
            >
              <IconFolder aria-hidden='true' size={14} stroke={1.7} />
              {post.category}
            </SmartLink>
          )}
        </div>
      </div>
    </article>
  )
}

export function PostGrid({ columns = 3, posts = [], siteInfo }) {
  if (!posts.length) return null
  const gridColumns =
    columns === 2
      ? 'md:grid-cols-2'
      : 'md:grid-cols-2 xl:grid-cols-3'

  return (
    <div className={`grid gap-5 ${gridColumns}`}>
      {posts.map(post => (
        <PostCard key={post.id || post.href} post={post} siteInfo={siteInfo} />
      ))}
    </div>
  )
}
