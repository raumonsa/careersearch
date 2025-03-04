import HttpStatusCode from '../../util/http-status-code.js'
import { errorHandler } from '../../util/error-handler.js'
import { sequelize } from '../../util/database.js'

const healthcheck = async (req, res, next) => {
  try {
    const result = await sequelize.transaction(async t => {
      const sql = 'SELECT 1'

      const row = await sequelize.query(sql,
        {
          type: sequelize.QueryTypes.INSERT,
          replacements: {},
          transaction: t
        })
      return row
    })
    res.status(HttpStatusCode.OK).json({
      message: 'Fetched successfully.',
      results: result[0]
    })
  } catch (error) {
    errorHandler(error, req, res, next)
  }
}

export {
  healthcheck
}
