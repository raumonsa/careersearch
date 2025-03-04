const ITEMS_PER_PAGE = 20
const DEFAULT_PAGE = 1

const parseRequestQuery = (req) => {
  return {
    page: parseInt(req.query.page) || DEFAULT_PAGE,
    perPage: req.query.per_page ? parseInt(req.query.per_page) : ITEMS_PER_PAGE,
    search: req.query.search || '',
    sort: req.query.sort || '',
    filter: req.query.filters || '',
    userId: req.userId
  }
}

export default parseRequestQuery
