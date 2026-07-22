import SmartLink from '@/components/SmartLink'
import { siteConfig } from '@/lib/config'
import { homeCopy } from '@/lib/content/home-copy'
import { useGlobal } from '@/lib/global'
import {
  IconArrowDown,
  IconBrandGithub,
  IconBrandLinkedin,
  IconCompass,
  IconFileText,
  IconFolders,
  IconNotes,
  IconRss,
  IconTools,
  IconUser
} from '@tabler/icons-react'
import CompactPostList from './CompactPostList'
import FeedLinks from './FeedLinks'
import HomeSection from './HomeSection'
import { PostGrid } from './PostCard'
import TopicGrid from './TopicGrid'

export default function HomePage({ home, siteInfo }) {
  const { lang } = useGlobal()
  const copy = homeCopy(lang)
  const data = home || {}
  const featured = data.featured || []
  const articles = withoutPosts(data.articles || [], featured).slice(0, 6)
  const aboutHref = data.aboutPage?.href || '/about'
  const github = siteConfig('CONTACT_GITHUB')
  const linkedin = siteConfig('CONTACT_LINKEDIN')

  return (
    <div className='w-full pb-12'>
      <section className='w-full px-3 pb-8 pt-6'>
        <div className='border-l-4 border-indigo-700 pl-5'>
          <p className='text-sm font-semibold text-indigo-700 dark:text-indigo-300'>
            {copy.heroKicker}
          </p>
          <h1 className='mt-2 text-3xl font-semibold leading-tight text-gray-950 dark:text-white'>
            {siteInfo?.title || siteConfig('TITLE')}
          </h1>
          <p className='mt-3 max-w-3xl text-lg leading-8 text-gray-700 dark:text-gray-300'>
            {copy.heroStatement}
          </p>
          {siteInfo?.description && (
            <p className='mt-2 max-w-2xl text-sm leading-6 text-gray-600 dark:text-gray-400'>
              {siteInfo.description}
            </p>
          )}
          <div className='mt-5 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium'>
            {featured.length > 0 && (
              <SmartLink
                href='#start-here'
                className='inline-flex items-center gap-1 text-indigo-700 hover:text-orange-600 dark:text-indigo-300 dark:hover:text-orange-300'
              >
                {copy.featured}
                <IconArrowDown aria-hidden='true' size={17} stroke={1.8} />
              </SmartLink>
            )}
            <a
              href='/rss/feed.xml'
              className='inline-flex items-center gap-2 text-gray-700 hover:text-orange-600 dark:text-gray-300 dark:hover:text-orange-300'
            >
              <IconRss aria-hidden='true' size={17} stroke={1.8} />
              RSS
            </a>
          </div>
        </div>
      </section>

      {featured.length > 0 && (
        <HomeSection
          id='start-here'
          icon={IconCompass}
          title={copy.featured}
          description={copy.featuredDescription}
        >
          <PostGrid columns={2} posts={featured} siteInfo={siteInfo} />
        </HomeSection>
      )}

      {data.topics?.length > 0 && (
        <HomeSection
          id='topics'
          icon={IconFolders}
          title={copy.topics}
          description={copy.topicsDescription}
          href='/category'
          linkLabel={copy.topics}
        >
          <TopicGrid lang={lang} topics={data.topics} />
        </HomeSection>
      )}

      {articles.length > 0 && (
        <HomeSection
          id='articles'
          icon={IconFileText}
          title={copy.articles}
          description={copy.articlesDescription}
          href='/archive'
          linkLabel={copy.allArticles}
        >
          <PostGrid posts={articles} siteInfo={siteInfo} />
        </HomeSection>
      )}

      {data.notes?.length > 0 && (
        <HomeSection
          id='notes'
          icon={IconNotes}
          title={copy.notes}
          description={copy.notesDescription}
          href='/notes'
          linkLabel={copy.allNotes}
        >
          <CompactPostList posts={data.notes} />
        </HomeSection>
      )}

      {data.projects?.length > 0 && (
        <HomeSection
          id='projects'
          icon={IconTools}
          title={copy.projects}
          description={copy.projectsDescription}
          href='/projects'
          linkLabel={copy.allProjects}
        >
          <PostGrid columns={2} posts={data.projects} siteInfo={siteInfo} />
        </HomeSection>
      )}

      <HomeSection
        id='subscribe'
        icon={IconRss}
        title={copy.subscribe}
        description={copy.subscribeDescription}
      >
        <FeedLinks />
      </HomeSection>

      <HomeSection
        id='about'
        icon={IconUser}
        title={copy.about}
        description={
          data.aboutPage?.summary || siteConfig('BIO') || copy.aboutDescription
        }
        href={aboutHref}
        linkLabel={copy.about}
      >
        <div className='flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium'>
          <SmartLink
            href={aboutHref}
            className='inline-flex items-center gap-2 text-gray-700 hover:text-indigo-700 dark:text-gray-300 dark:hover:text-indigo-300'
          >
            <IconUser aria-hidden='true' size={18} stroke={1.8} />
            {copy.about}
          </SmartLink>
          {github && (
            <a
              href={github}
              target='_blank'
              rel='noreferrer'
              className='inline-flex items-center gap-2 text-gray-700 hover:text-indigo-700 dark:text-gray-300 dark:hover:text-indigo-300'
            >
              <IconBrandGithub aria-hidden='true' size={18} stroke={1.8} />
              GitHub
            </a>
          )}
          {linkedin && (
            <a
              href={linkedin}
              target='_blank'
              rel='noreferrer'
              className='inline-flex items-center gap-2 text-gray-700 hover:text-indigo-700 dark:text-gray-300 dark:hover:text-indigo-300'
            >
              <IconBrandLinkedin aria-hidden='true' size={18} stroke={1.8} />
              LinkedIn
            </a>
          )}
        </div>
      </HomeSection>
    </div>
  )
}

function withoutPosts(posts, excluded) {
  const excludedIds = new Set(
    excluded.map(post => post.id || post.href).filter(Boolean)
  )
  return posts.filter(post => !excludedIds.has(post.id || post.href))
}
