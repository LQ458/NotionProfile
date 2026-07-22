export function homeCopy(lang = 'en-US') {
  const isChinese = String(lang).toLowerCase().startsWith('zh')
  if (isChinese) {
    return {
      about: '关于我',
      aboutDescription: '正在关注的技术方向、项目与代表文章。',
      allArticles: '查看归档',
      allNotes: '全部笔记',
      allProjects: '全部项目',
      articles: '最新文章',
      articlesDescription: '完整论证、实践指南与研究记录。',
      atom: 'Atom',
      featured: '从这里开始',
      featuredDescription: '理解本站主题与写作方向的代表内容。',
      heroKicker: '个人技术知识库',
      heroStatement: 'AI 安全、系统工程，以及经得起实践检验的工具。',
      notes: '最新笔记',
      notesDescription: '短小、具体、仍在生长的技术发现。',
      projects: '项目与工具',
      projectsDescription: '从问题、实现到实际使用的工作记录。',
      read: '阅读',
      rss: 'RSS',
      subscribe: '订阅更新',
      subscribeDescription: '通过开放 Feed 跟进新文章、研究与笔记。',
      topics: '主题导航',
      topicsDescription: '按长期关注的问题进入，而不是只按发布日期浏览。'
    }
  }

  return {
    about: 'About',
    aboutDescription:
      'Current technical direction, projects, and selected work.',
    allArticles: 'Open archive',
    allNotes: 'All notes',
    allProjects: 'All projects',
    articles: 'Latest articles',
    articlesDescription:
      'Developed arguments, practical guides, and research notes.',
    atom: 'Atom',
    featured: 'Start here',
    featuredDescription:
      'A short path into the main questions and work on this site.',
    heroKicker: 'Personal technical knowledge base',
    heroStatement:
      'AI safety, systems engineering, and tools tested against reality.',
    notes: 'Latest notes',
    notesDescription:
      'Short, concrete technical findings that are still developing.',
    projects: 'Projects and tools',
    projectsDescription:
      'Work traced from the problem through implementation and use.',
    read: 'Read',
    rss: 'RSS',
    subscribe: 'Follow updates',
    subscribeDescription:
      'Track new articles, research, and notes through open feeds.',
    topics: 'Topic hubs',
    topicsDescription:
      'Browse by durable questions instead of publication date alone.'
  }
}
