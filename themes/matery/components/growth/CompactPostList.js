import SmartLink from '@/components/SmartLink'
import {
  IconArrowUpRight,
  IconCalendar,
  IconFolder
} from '@tabler/icons-react'

export default function CompactPostList({ posts = [] }) {
  if (!posts.length) return null

  return (
    <div className='grid gap-4 md:grid-cols-2'>
      {posts.map(post => (
        <article
          key={post.id || post.href}
          className='min-w-0 rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 hover:shadow-md dark:border-black dark:bg-hexo-black-gray dark:hover:border-indigo-700'
        >
          <SmartLink
            href={post.href}
            className='group/link flex items-start justify-between gap-3 font-semibold leading-6 text-gray-950 hover:text-indigo-700 dark:text-white dark:hover:text-indigo-300'
          >
            <span className='min-w-0 break-words'>{post.title}</span>
            <IconArrowUpRight
              aria-hidden='true'
              className='mt-1 shrink-0 opacity-50 transition group-hover/link:opacity-100'
              size={16}
              stroke={1.8}
            />
          </SmartLink>
          {post.summary && (
            <p className='mt-2 line-clamp-2 text-sm leading-6 text-gray-600 dark:text-gray-400'>
              {post.summary}
            </p>
          )}
          <div className='mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-gray-500'>
            {(post.publishDay || post.lastEditedDay) && (
              <span className='inline-flex items-center gap-1'>
                <IconCalendar aria-hidden='true' size={14} stroke={1.7} />
                {post.publishDay || post.lastEditedDay}
              </span>
            )}
            {post.category && (
              <span className='inline-flex items-center gap-1'>
                <IconFolder aria-hidden='true' size={14} stroke={1.7} />
                {post.category}
              </span>
            )}
          </div>
        </article>
      ))}
    </div>
  )
}

export function InlinePostList({ posts = [] }) {
  if (!posts.length) return null

  return (
    <div className='divide-y divide-gray-200 border-y border-gray-200 dark:divide-gray-800 dark:border-gray-800'>
      {posts.map(post => (
        <SmartLink
          key={post.id || post.href}
          href={post.href}
          className='group/link flex items-start justify-between gap-4 py-4 text-gray-950 hover:text-indigo-700 dark:text-white dark:hover:text-indigo-300'
        >
          <span className='min-w-0'>
            <span className='block font-semibold'>{post.title}</span>
            {post.summary && (
              <span className='mt-1 block text-sm leading-6 text-gray-600 dark:text-gray-400'>
                {post.summary}
              </span>
            )}
          </span>
          <IconArrowUpRight
            aria-hidden='true'
            className='mt-1 shrink-0 opacity-50 transition group-hover/link:opacity-100'
            size={17}
            stroke={1.8}
          />
        </SmartLink>
      ))}
    </div>
  )
}
