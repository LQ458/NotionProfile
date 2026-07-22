const CONTENT_TYPES = Object.freeze([
  'Article',
  'Guide',
  'Note',
  'Postmortem',
  'Research',
  'Project',
  'Changelog',
  'Opinion'
])

const CONTENT_TYPE_ALIASES = Object.freeze({
  til: 'Note'
})

const CONTENT_DEFAULTS = Object.freeze({
  postContentType: 'Article',
  notificationPolicy: 'Off',
  notificationVersion: 0,
  updateType: 'Minor'
})

module.exports = {
  CONTENT_TYPES,
  CONTENT_TYPE_ALIASES,
  CONTENT_DEFAULTS,
  FEATURED_TAGS: Object.freeze(['Recommend', '推荐']),
  EVERGREEN_REVIEW_DAYS: 180
}
