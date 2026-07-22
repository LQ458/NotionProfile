import { useGlobal } from '@/lib/global'
import { IconNotes, IconTools } from '@tabler/icons-react'
import { useRouter } from 'next/router'
import CompactPostList from './CompactPostList'
import { PostGrid } from './PostCard'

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

export default function ContentCollection({ kind, posts = [], siteInfo }) {
  const router = useRouter()
  const { lang } = useGlobal()
  const labels = String(lang).toLowerCase().startsWith('zh') ? text.zh : text.en
  const category = stringQuery(router.query.category)
  const tag = stringQuery(router.query.tag)
  const categories = unique(posts.map(post => post.category).filter(Boolean))
  const tags = unique(posts.flatMap(post => normalizeTags(post.tags)))
  const filtered = posts.filter(post => {
    if (category && post.category !== category) return false
    if (tag && !normalizeTags(post.tags).includes(tag)) return false
    return true
  })
  const isNotes = kind === 'notes'
  const Icon = isNotes ? IconNotes : IconTools

  const setFilter = (name, value) => {
    const query = { ...router.query }
    if (value) query[name] = value
    else delete query[name]
    router.push({ pathname: router.pathname, query }, undefined, {
      shallow: true
    })
  }

  return (
    <div className='w-full px-3 pb-14 pt-8'>
      <header className='mb-8 flex items-start gap-4 border-b border-gray-200 pb-6 dark:border-gray-800'>
        <span className='flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-700 text-white shadow-md'>
          <Icon aria-hidden='true' size={21} stroke={1.8} />
        </span>
        <div>
          <h1 className='text-3xl font-semibold text-gray-950 dark:text-white'>
            {isNotes ? labels.notesTitle : labels.projectsTitle}
          </h1>
          <p className='mt-2 max-w-2xl leading-7 text-gray-600 dark:text-gray-400'>
            {isNotes ? labels.notesDescription : labels.projectsDescription}
          </p>
        </div>
      </header>

      {(categories.length > 1 || tags.length > 1) && (
        <div className='mb-8 flex flex-wrap gap-3'>
          {categories.length > 1 && (
            <FilterSelect
              label={labels.allCategories}
              options={categories}
              value={category}
              onChange={value => setFilter('category', value)}
            />
          )}
          {tags.length > 1 && (
            <FilterSelect
              label={labels.allTags}
              options={tags}
              value={tag}
              onChange={value => setFilter('tag', value)}
            />
          )}
        </div>
      )}

      {filtered.length ? (
        isNotes ? (
          <CompactPostList posts={filtered} />
        ) : (
          <PostGrid columns={2} posts={filtered} siteInfo={siteInfo} />
        )
      ) : (
        <div className='rounded-xl border border-gray-200 bg-white px-6 py-10 text-center text-gray-500 shadow-sm dark:border-black dark:bg-hexo-black-gray dark:text-gray-400'>
          {labels.empty}
        </div>
      )}
    </div>
  )
}

function FilterSelect({ label, onChange, options, value }) {
  return (
    <label className='text-sm text-gray-600 dark:text-gray-400'>
      <span className='sr-only'>{label}</span>
      <select
        aria-label={label}
        value={value}
        onChange={event => onChange(event.target.value)}
        className='min-w-44 rounded-lg border border-gray-200 bg-white px-3 py-2 text-gray-800 shadow-sm outline-none focus:border-indigo-500 dark:border-black dark:bg-hexo-black-gray dark:text-gray-200'
      >
        <option value=''>{label}</option>
        {options.map(item => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>
    </label>
  )
}

function normalizeTags(tags) {
  return (Array.isArray(tags) ? tags : tags ? [tags] : [])
    .map(tag => (typeof tag === 'string' ? tag : tag?.name))
    .filter(Boolean)
}

function unique(values) {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b))
}

function stringQuery(value) {
  return typeof value === 'string' ? value : ''
}
