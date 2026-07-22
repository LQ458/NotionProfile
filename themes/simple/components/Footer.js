import { BeiAnGongAn } from '@/components/BeiAnGongAn'
import DarkModeButton from '@/components/DarkModeButton'
import SmartLink from '@/components/SmartLink'
import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'

/**
 * 页脚
 * @param {*} props
 * @returns
 */
export default function Footer(props) {
  const { lang } = useGlobal()
  const isChinese = String(lang).toLowerCase().startsWith('zh')
  const labels = isChinese
    ? { archive: '归档', notes: '笔记', projects: '项目', topics: '主题' }
    : {
        archive: 'Archive',
        notes: 'Notes',
        projects: 'Projects',
        topics: 'Topics'
      }
  const d = new Date()
  const currentYear = d.getFullYear()
  const since = siteConfig('SINCE')
  const copyrightDate =
    parseInt(since) < currentYear ? since + '-' + currentYear : currentYear

  return (
    <footer className='relative w-full bg-black px-6 border-t'>
      <DarkModeButton className='text-center pt-4' />

      <div className='text-yellow-300 container mx-auto max-w-4xl py-6 md:flex flex-wrap md:flex-no-wrap md:justify-between items-center text-sm'>
        <div className='text-center'>
          &copy;{`${copyrightDate}`} {siteConfig('AUTHOR')}. All rights
          reserved.
        </div>
        <div className='md:p-0 text-center md:text-right text-xs'>
          {/* 右侧链接 */}
          {/* <a href="#" className="text-black no-underline hover:underline">Privacy Policy</a> */}
          {siteConfig('BEI_AN') && (
            <a
              href={siteConfig('BEI_AN_LINK')}
              className='no-underline hover:underline ml-4'
            >
              {siteConfig('BEI_AN')}
            </a>
          )}
          <BeiAnGongAn />
          <span className='no-underline ml-4'>
            Powered by
            <a
              href='https://github.com/tangly1024/NotionNext'
              className=' hover:underline'
            >
              NotionNext {siteConfig('VERSION')}
            </a>
          </span>
        </div>
      </div>
      <nav
        aria-label='Content'
        className='mx-auto flex max-w-4xl flex-wrap justify-center gap-x-5 gap-y-2 pb-6 text-xs text-gray-300'
      >
        <SmartLink href='/archive' className='hover:text-white'>
          {labels.archive}
        </SmartLink>
        <SmartLink href='/category' className='hover:text-white'>
          {labels.topics}
        </SmartLink>
        <SmartLink href='/notes' className='hover:text-white'>
          {labels.notes}
        </SmartLink>
        <SmartLink href='/projects' className='hover:text-white'>
          {labels.projects}
        </SmartLink>
        <a href='/rss/feed.xml' className='hover:text-white'>
          RSS
        </a>
      </nav>
    </footer>
  )
}
