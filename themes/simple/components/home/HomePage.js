import { useGlobal } from '@/lib/global'
import AboutPreview from './AboutPreview'
import HomeHero from './HomeHero'
import LatestArticles from './LatestArticles'
import LatestNotes from './LatestNotes'
import ProjectShowcase from './ProjectShowcase'
import StartHere from './StartHere'
import SubscribeSection from './SubscribeSection'
import TopicHubs from './TopicHubs'

export default function HomePage({ home, siteInfo }) {
  const { lang } = useGlobal()
  const data = home || {}

  return (
    <div className='w-full pb-12 md:pr-8'>
      <HomeHero
        lang={lang}
        siteInfo={siteInfo}
        hasFeatured={Boolean(data.featured?.length)}
      />
      <StartHere lang={lang} posts={data.featured} />
      <TopicHubs lang={lang} topics={data.topics} />
      <LatestArticles lang={lang} posts={data.articles} />
      <LatestNotes lang={lang} posts={data.notes} />
      <ProjectShowcase lang={lang} posts={data.projects} />
      <SubscribeSection lang={lang} />
      <AboutPreview lang={lang} aboutPage={data.aboutPage} />
    </div>
  )
}
