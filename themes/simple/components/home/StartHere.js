import ContentRows from './ContentRows'
import HomeSection from './HomeSection'
import { homeCopy } from './copy'

export default function StartHere({ lang, posts }) {
  if (!posts?.length) return null
  const copy = homeCopy(lang)
  return (
    <HomeSection
      id='start-here'
      title={copy.featured}
      description={copy.featuredDescription}
    >
      <ContentRows posts={posts} />
    </HomeSection>
  )
}
