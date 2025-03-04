import { Op, Sequelize } from 'sequelize'

export const parseQueryFilter = (query, where, keys, alterKey) => {
  query = JSON.parse(query)

  Object.entries(query).forEach(entry => {
    const [key, value] = entry
    if (keys[key]) {
      if (value instanceof Array) {
        if (alterKey) {
          where += value.length > 0 ? ` AND ${alterKey + '.' + keys[key]} IN (${value.join(',')})` : ''
        } else {
          where += value.length > 0 ? ` AND ${key + '.' + keys[key]} IN (${value.join(',')})` : ''
        }
      } else if (typeof value === 'string') {
        if (alterKey) {
          where += value ? ` AND ${alterKey + '.' + keys[key]} = '${value}'` : ''
        } else {
          where += value ? ` AND ${key + '.' + keys[key]} = '${value}'` : ''
        }
      } else {
        if (alterKey) {
          where += value ? ` AND ${alterKey + '.' + keys[key]} = ${value}` : ''
        } else {
          where += value ? ` AND ${key + '.' + keys[key]} = ${value}` : ''
        }
      }
    }
  })

  return where
}

const queryWithDateRange = (value) => {
  // check if between is an array and has 2 elements
  if (Array.isArray(value)) {
    // try to convert both elements to dates
    const startDate = new Date(value[0])
    const endDate = new Date(value[1] ? value[1] : value[0])
    // if both elements are valid dates
    if (!isNaN(startDate.getTime()) && !isNaN(endDate.getTime())) {
      // add timestamps at the start and end of the day
      startDate.setHours(0, 0, 0, 0)
      endDate.setHours(23, 59, 59, 999)
      // construct the query
      return [startDate, endDate]
    } else {
      return value
    }
  }
  // if the input is not valid, return null
  return null
}

export const parseQueryFilterSequelize = (query, where, keys) => {
  query = JSON.parse(query)

  Object.entries(query).forEach(entry => {
    const [key, value] = entry
    if (keys[key]) {
      if (value instanceof Array) {
        if (value.length > 0) {
          where[keys[key]] = {
            [Op.in]: value
          }
        }
      } else if (value instanceof Object) {
        if (value.between) {
          where[keys[key]] = {
            [Op.between]: queryWithDateRange(value.between)
          }
        }
      } else {
        where[keys[key]] = {
          [Op.eq]: value
        }
      }
    }
  })
  return where
}

export const querySorts = (sort) => {
  const finalSort = []

  sort.forEach(item => {
    const sortSplit = item.split(',')

    if (sortSplit.length === 1) {
      finalSort.push(Sequelize.literal(sortSplit[0]))
    } else {
      finalSort.push(sortSplit)
    }
  })

  return finalSort
}
