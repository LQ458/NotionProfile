import ContentRows from './ContentRows'
import HomeSection from './HomeSection'
import { homeCopy } from './copy'

export default function LatestArticles({ lang, posts }) {
  if (!posts?.length) return null
  const copy = homeCopy(lang)
  return (
    <HomeSection
      id='articles'
      title={copy.articles}
      description={copy.articlesDescription}
      href='/archive'
      linkLabel={copy.allArticles}
    >
      <ContentRows posts={posts.slice(0, 6)} />
    </HomeSection>
  )
}
