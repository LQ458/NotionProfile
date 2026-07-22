import ContentRows from './ContentRows'
import HomeSection from './HomeSection'
import { homeCopy } from './copy'

export default function LatestNotes({ lang, posts }) {
  if (!posts?.length) return null
  const copy = homeCopy(lang)
  return (
    <HomeSection
      id='notes'
      title={copy.notes}
      description={copy.notesDescription}
      href='/notes'
      linkLabel={copy.allNotes}
    >
      <ContentRows compact posts={posts} />
    </HomeSection>
  )
}
