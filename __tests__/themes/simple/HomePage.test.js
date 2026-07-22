import HomePage from '@/themes/simple/components/home/HomePage'
import { render, screen } from '@testing-library/react'

jest.mock('@/lib/global', () => ({
  useGlobal: () => ({ lang: 'en-US' })
}))

jest.mock('@/lib/config', () => ({
  siteConfig: key => (key === 'AUTHOR' ? 'Leo Qin' : '')
}))

jest.mock('@/components/SmartLink', () => ({
  __esModule: true,
  default: ({ children, href, ...props }) => (
    <a href={href} {...props}>
      {children}
    </a>
  )
}))

describe('simple HomePage', () => {
  test('omits empty editorial sections and their dead Start Here anchor', () => {
    render(<HomePage home={{}} siteInfo={{ description: 'Technical work.' }} />)

    expect(
      screen.getByRole('heading', { level: 1, name: 'Leo Qin' })
    ).toBeInTheDocument()
    expect(screen.queryByText('Start here')).not.toBeInTheDocument()
    expect(screen.queryByText('Topic hubs')).not.toBeInTheDocument()
    expect(screen.queryByText('Latest articles')).not.toBeInTheDocument()
    expect(screen.queryByText('Latest notes')).not.toBeInTheDocument()
    expect(screen.queryByText('Projects and tools')).not.toBeInTheDocument()
  })

  test('renders populated sections with stable post and topic links', () => {
    const article = {
      id: 'article-1',
      title: 'Alignment systems note',
      href: '/article/alignment-systems',
      contentType: 'Article',
      category: 'AI Safety'
    }
    render(
      <HomePage
        home={{
          featured: [article],
          topics: [{ category: 'AI Safety', count: 1 }],
          articles: [article]
        }}
        siteInfo={{}}
      />
    )

    expect(screen.getAllByText('Start here')).toHaveLength(2)
    expect(screen.getByText('1 post')).toBeInTheDocument()
    expect(
      screen
        .getAllByRole('link', { name: /Alignment systems note/ })
        .every(
          link => link.getAttribute('href') === '/article/alignment-systems'
        )
    ).toBe(true)
    expect(screen.getByRole('link', { name: /AI Safety/ })).toHaveAttribute(
      'href',
      '/category/AI%20Safety'
    )
  })
})
