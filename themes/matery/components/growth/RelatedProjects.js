import { useGlobal } from '@/lib/global'
import { IconTools } from '@tabler/icons-react'
import { InlinePostList } from './CompactPostList'

export default function RelatedProjects({ projects }) {
  const { lang } = useGlobal()
  if (!projects?.length) return null
  const title = String(lang).toLowerCase().startsWith('zh')
    ? '相关项目'
    : 'Related projects'

  return (
    <section className='my-8'>
      <h2 className='mb-4 flex items-center gap-2 text-lg font-semibold text-gray-950 dark:text-white'>
        <IconTools aria-hidden='true' size={19} stroke={1.8} />
        {title}
      </h2>
      <InlinePostList posts={projects} />
    </section>
  )
}
