// Story IDs are base64url. Stories entered by hand can also carry "=" padding.
const ARTICLE_ID = /^[A-Za-z0-9_-]+={0,2}$/

function isArticleId(value) {
  return typeof value === 'string' && value.length <= 2048 && ARTICLE_ID.test(value)
}

module.exports = { isArticleId }
