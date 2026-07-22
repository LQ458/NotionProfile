import LazyImage from '@/components/LazyImage'
import SmartLink from '@/components/SmartLink'
import { IconArrowUpRight } from '@tabler/icons-react'
import HomeSection from './HomeSection'
import { homeCopy } from './copy'

export default function ProjectShowcase({ lang, posts }) {
  if (!posts?.length) return null
  const copy = homeCopy(lang)

  return (
    <HomeSection
      id='projects'
      title={copy.projects}
      description={copy.projectsDescription}
      href='/projects'
      linkLabel={copy.allProjects}
    >
      <div className='grid gap-5 sm:grid-cols-2'>
        {posts.map(post => (
          <article
            key={post.id || post.href}
            className='overflow-hidden rounded-md border border-gray-200 dark:border-gray-800'
          >
            {post.pageCoverThumbnail && (
              <SmartLink
                href={post.href}
                className='block aspect-[16/7] overflow-hidden'
              >
                <LazyImage
                  src={post.pageCoverThumbnail}
                  alt=''
                  className='h-full w-full object-cover transition-transform duration-300 hover:scale-[1.02]'
                />
              </SmartLink>
            )}
            <div className='p-4'>
              <SmartLink
                href={post.href}
                className='group inline-flex items-start gap-1 font-semibold text-gray-950 hover:text-red-500 dark:text-white'
              >
                {post.title}
                <IconArrowUpRight
                  aria-hidden='true'
                  className='mt-1 shrink-0 opacity-45 group-hover:opacity-100'
                  size={15}
                  stroke={1.8}
                />
              </SmartLink>
              {post.summary && (
                <p className='mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400'>
                  {post.summary}
                </p>
              )}
            </div>
          </article>
        ))}
      </div>
    </HomeSection>
  )
}
