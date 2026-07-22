import { useGlobal } from '@/lib/global'
import { useRouter } from 'next/router'
import ContentRows from './home/ContentRows'

const text = {
  en: {
    allCategories: 'All categories',
    allTags: 'All tags',
    empty: 'No published entries in this section yet.',
    notesDescription:
      'Short technical findings, source notes, and implementation details.',
    notesTitle: 'Notes',
    projectsDescription:
      'Tools and systems, with their problems, approaches, and current status.',
    projectsTitle: 'Projects'
  },
  zh: {
    allCategories: '全部分类',
    allTags: '全部标签',
    empty: '这个分区暂时没有已发布内容。',
    notesDescription: '短篇技术发现、资料笔记与实现细节。',
    notesTitle: '笔记',
    projectsDescription: '工具与系统，以及它们解决的问题、实现方式和当前状态。',
    projectsTitle: '项目'
  }
}

export default function ContentCollection({ kind, posts = [] }) {
  const router = useRouter()
  const { lang } = useGlobal()
  const labels = String(lang).toLowerCase().startsWith('zh') ? text.zh : text.en
  const category = stringQuery(router.query.category)
  const tag = stringQuery(router.query.tag)
  const categories = unique(posts.map(post => post.category).filter(Boolean))
  const tags = unique(posts.flatMap(post => post.tags || []))
  const filtered = posts.filter(post => {
    if (category && post.category !== category) return false
    if (tag && !(post.tags || []).includes(tag)) return false
    return true
  })
  const isNotes = kind === 'notes'

  const setFilter = (name, value) => {
    const query = { ...router.query }
    if (value) query[name] = value
    else delete query[name]
    router.push({ pathname: router.pathname, query }, undefined, {
      shallow: true
    })
  }

  return (
    <div className='w-full pb-12 md:pr-8'>
      <header className='pb-8'>
        <h1 className='text-3xl font-semibold text-gray-950 dark:text-white'>
          {isNotes ? labels.notesTitle : labels.projectsTitle}
        </h1>
        <p className='mt-3 max-w-2xl leading-7 text-gray-600 dark:text-gray-400'>
          {isNotes ? labels.notesDescription : labels.projectsDescription}
        </p>
      </header>

      {(categories.length > 1 || tags.length > 1) && (
        <div className='mb-8 flex flex-wrap gap-3 border-y border-gray-200 py-4 dark:border-gray-800'>
          {categories.length > 1 && (
            <label className='text-sm text-gray-600 dark:text-gray-400'>
              <span className='sr-only'>{labels.allCategories}</span>
              <select
                value={category}
                onChange={event => setFilter('category', event.target.value)}
                className='min-w-44 rounded border border-gray-300 bg-white px-3 py-2 text-gray-800 dark:border-gray-700 dark:bg-black dark:text-gray-200'
              >
                <option value=''>{labels.allCategories}</option>
                {categories.map(item => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
          )}
          {tags.length > 1 && (
            <label className='text-sm text-gray-600 dark:text-gray-400'>
              <span className='sr-only'>{labels.allTags}</span>
              <select
                value={tag}
                onChange={event => setFilter('tag', event.target.value)}
                className='min-w-44 rounded border border-gray-300 bg-white px-3 py-2 text-gray-800 dark:border-gray-700 dark:bg-black dark:text-gray-200'
              >
                <option value=''>{labels.allTags}</option>
                {tags.map(item => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}

      {filtered.length ? (
        <ContentRows compact={isNotes} posts={filtered} />
      ) : (
        <p className='border-y border-gray-200 py-8 text-gray-500 dark:border-gray-800 dark:text-gray-400'>
          {labels.empty}
        </p>
      )}
    </div>
  )
}

function unique(values) {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b))
}

function stringQuery(value) {
  return typeof value === 'string' ? value : ''
}
