import SmartLink from '@/components/SmartLink'
import { siteConfig } from '@/lib/config'
import {
  IconBrandGithub,
  IconBrandLinkedin,
  IconUser
} from '@tabler/icons-react'
import HomeSection from './HomeSection'
import { homeCopy } from './copy'

export default function AboutPreview({ aboutPage, lang }) {
  const copy = homeCopy(lang)
  const github = siteConfig('CONTACT_GITHUB')
  const linkedin = siteConfig('CONTACT_LINKEDIN')
  const aboutHref = aboutPage?.href || '/about'

  return (
    <HomeSection
      id='about'
      title={copy.about}
      description={
        aboutPage?.summary || siteConfig('BIO') || copy.aboutDescription
      }
      href={aboutHref}
      linkLabel={copy.about}
    >
      <div className='flex flex-wrap gap-x-6 gap-y-3 text-sm'>
        <SmartLink
          href={aboutHref}
          className='inline-flex items-center gap-2 text-gray-700 hover:text-red-500 dark:text-gray-300'
        >
          <IconUser aria-hidden='true' size={18} stroke={1.8} />
          {copy.about}
        </SmartLink>
        {github && (
          <a
            href={github}
            target='_blank'
            rel='noreferrer'
            className='inline-flex items-center gap-2 text-gray-700 hover:text-red-500 dark:text-gray-300'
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
            className='inline-flex items-center gap-2 text-gray-700 hover:text-red-500 dark:text-gray-300'
          >
            <IconBrandLinkedin aria-hidden='true' size={18} stroke={1.8} />
            LinkedIn
          </a>
        )}
      </div>
    </HomeSection>
  )
}
