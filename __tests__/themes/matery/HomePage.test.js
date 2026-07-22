import HomePage from '@/themes/matery/components/growth/HomePage'
import { render, screen } from '@testing-library/react'

jest.mock('@/lib/global', () => ({
  useGlobal: () => ({ lang: 'en-US' })
}))

jest.mock('@/lib/config', () => ({
  siteConfig: key =>
    ({
      BIO: 'AI safety and systems engineering.',
      CONTACT_GITHUB: 'https://github.com/example',
      CONTACT_LINKEDIN: 'https://linkedin.com/in/example',
      POST_TITLE_ICON: false,
      TITLE: "Leo Qin's Blog"
    })[key] || ''
}))

jest.mock('@/components/SmartLink', () => ({
  __esModule: true,
  default: ({ children, href, ...props }) => (
    <a href={href} {...props}>
      {children}
    </a>
  )
}))

jest.mock('@/components/LazyImage', () => ({
  __esModule: true,
  default: ({ alt, src, ...props }) => (
    <span aria-label={alt} data-src={src} role='img' {...props} />
  )
}))

describe('matery growth HomePage', () => {
  test('keeps the Matery identity section while omitting empty collections', () => {
    render(
      <HomePage
        home={{}}
        siteInfo={{ title: "Leo Qin's Blog", description: 'Technical work.' }}
      />
    )

    expect(
      screen.getByRole('heading', { level: 1, name: "Leo Qin's Blog" })
    ).toBeInTheDocument()
    expect(screen.queryByText('Start here')).not.toBeInTheDocument()
    expect(screen.queryByText('Topic hubs')).not.toBeInTheDocument()
    expect(screen.queryByText('Latest articles')).not.toBeInTheDocument()
    expect(screen.getByText('Follow updates')).toBeInTheDocument()
    expect(screen.getAllByText('About').length).toBeGreaterThan(0)
  })

  test('renders Matery sections and removes Start Here duplicates from latest', () => {
    const featured = post('featured', 'Alignment systems note')
    const latest = post('latest', 'Tool safety checklist')
    const note = post('note', 'Eval harness observation')
    const project = post('project', 'Skill testing system')

    render(
      <HomePage
        home={{
          featured: [featured],
          topics: [{ category: 'AI Safety', count: 2 }],
          articles: [featured, latest],
          notes: [note],
          projects: [project]
        }}
        siteInfo={{ title: "Leo Qin's Blog", pageCover: '/fallback.jpg' }}
      />
    )

    expect(screen.getAllByText('Start here')).toHaveLength(2)
    expect(screen.getByText('Latest articles')).toBeInTheDocument()
    expect(screen.getAllByText('Alignment systems note')).toHaveLength(1)
    expect(screen.getAllByText('Tool safety checklist')).toHaveLength(1)
    expect(screen.getByText('Latest notes')).toBeInTheDocument()
    expect(screen.getByText('Projects and tools')).toBeInTheDocument()
    expect(
      screen
        .getAllByRole('link', { name: /AI Safety/ })
        .some(link => link.getAttribute('href') === '/category/AI%20Safety')
    ).toBe(true)
  })
})

function post(id, title) {
  return {
    id,
    title,
    href: `/article/${id}`,
    summary: `${title} summary`,
    category: 'AI Safety',
    publishDay: '2026-07-22',
    pageCoverThumbnail: `/${id}.jpg`
  }
}
