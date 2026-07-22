import { useGlobal } from '@/lib/global'
import ContentRows from './home/ContentRows'

export default function RelatedProjects({ projects }) {
  const { lang } = useGlobal()
  if (!projects?.length) return null
  const title = String(lang).toLowerCase().startsWith('zh')
    ? '相关项目'
    : 'Related projects'

  return (
    <section className='my-8 border-t border-gray-200 pt-6 dark:border-gray-800'>
      <h2 className='mb-4 text-lg font-semibold text-gray-950 dark:text-white'>
        {title}
      </h2>
      <ContentRows compact posts={projects} />
    </section>
  )
}
