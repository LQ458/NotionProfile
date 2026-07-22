import SmartLink from '@/components/SmartLink'
import { useGlobal } from '@/lib/global'
import CONFIG from '../config'
import { siteConfig } from '@/lib/config'

/**
 * 展示文章推荐
 */
const RecommendPosts = ({ recommendPosts }) => {
  const { locale } = useGlobal()
  if (
    !siteConfig('SIMPLE_ARTICLE_RECOMMEND_POSTS', null, CONFIG) ||
    !recommendPosts ||
    recommendPosts.length < 1
  ) {
    return <></>
  }

  return (
    <section className='my-8 border-t border-gray-200 pt-6 dark:border-gray-800 dark:text-gray-300'>
      <h2 className='mb-4 text-lg font-semibold'>
        {locale.COMMON.RELATE_POSTS}
      </h2>
      <ul className='divide-y divide-gray-200 text-sm dark:divide-gray-800'>
        {recommendPosts.map(post => (
          <li className='py-3' key={post.id}>
            <SmartLink
              href={post.href || `/${post.slug}`}
              className='cursor-pointer hover:text-red-500'
            >
              {post.title}
            </SmartLink>
          </li>
        ))}
      </ul>
    </section>
  )
}
export default RecommendPosts
