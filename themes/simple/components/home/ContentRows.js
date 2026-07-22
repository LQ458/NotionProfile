import SmartLink from '@/components/SmartLink'
import { IconArrowUpRight, IconCalendar, IconFolder } from '@tabler/icons-react'

function ContentMeta({ post }) {
  return (
    <div className='mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-gray-500'>
      {post.contentType && <span>{post.contentType}</span>}
      {post.category && (
        <span className='inline-flex items-center gap-1'>
          <IconFolder aria-hidden='true' size={14} stroke={1.7} />
          {post.category}
        </span>
      )}
      {(post.publishDay || post.lastEditedDay) && (
        <span className='inline-flex items-center gap-1'>
          <IconCalendar aria-hidden='true' size={14} stroke={1.7} />
          {post.publishDay || post.lastEditedDay}
        </span>
      )}
    </div>
  )
}

export default function ContentRows({ compact = false, posts = [] }) {
  if (!posts.length) return null

  return (
    <div className='divide-y divide-gray-200 border-y border-gray-200 dark:divide-gray-800 dark:border-gray-800'>
      {posts.map(post => (
        <article
          key={post.id || post.href}
          className={`grid gap-2 py-5 ${compact ? '' : 'md:grid-cols-[minmax(0,1fr)_minmax(12rem,0.55fr)] md:gap-8'}`}
        >
          <div className='min-w-0'>
            <SmartLink
              href={post.href}
              className='group inline-flex max-w-full items-start gap-1 font-semibold text-gray-950 hover:text-red-500 dark:text-white'
            >
              <span>{post.title}</span>
              <IconArrowUpRight
                aria-hidden='true'
                className='mt-1 shrink-0 opacity-45 transition-opacity group-hover:opacity-100'
                size={15}
                stroke={1.8}
              />
            </SmartLink>
            <ContentMeta post={post} />
          </div>
          {!compact && post.summary && (
            <p className='text-sm leading-6 text-gray-600 dark:text-gray-400'>
              {post.summary}
            </p>
          )}
        </article>
      ))}
    </div>
  )
}
