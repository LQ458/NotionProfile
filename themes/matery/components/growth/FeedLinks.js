import { IconCode, IconMail, IconRss } from '@tabler/icons-react'

const feeds = [
  { href: '/rss/feed.xml', icon: IconRss, label: 'RSS' },
  { href: '/rss/atom.xml', icon: IconMail, label: 'Atom' },
  { href: '/rss/feed.json', icon: IconCode, label: 'JSON Feed' }
]

export default function FeedLinks({ inline = false, topic }) {
  const entries = topic
    ? [
        feeds[0],
        {
          href: `/rss/category/${encodeURIComponent(topic)}/feed.xml`,
          icon: IconRss,
          label: topic
        }
      ]
    : feeds

  if (inline) {
    return (
      <div className='flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium'>
        {entries.map(({ href, icon: Icon, label }) => (
          <a
            key={href}
            href={href}
            className='inline-flex items-center gap-2 text-indigo-700 hover:text-orange-600 dark:text-indigo-300 dark:hover:text-orange-300'
          >
            <Icon aria-hidden='true' size={17} stroke={1.8} />
            {label}
          </a>
        ))}
      </div>
    )
  }

  return (
    <div className='grid gap-4 sm:grid-cols-3'>
      {entries.map(({ href, icon: Icon, label }) => (
        <a
          key={href}
          href={href}
          className='group/feed flex min-h-20 items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 font-medium text-gray-900 shadow-sm transition hover:-translate-y-1 hover:border-indigo-300 hover:text-indigo-700 hover:shadow-md dark:border-black dark:bg-hexo-black-gray dark:text-white dark:hover:border-indigo-700 dark:hover:text-indigo-300'
        >
          <span className='flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-700 text-white'>
            <Icon aria-hidden='true' size={18} stroke={1.8} />
          </span>
          {label}
        </a>
      ))}
    </div>
  )
}
