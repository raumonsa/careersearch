import { Sequelize } from 'sequelize'

const sequelize = new Sequelize(process.env.DB_NAME, process.env.DB_USER,
  process.env.DB_PASSWORD, {
    dialect: 'mssql',
    host: process.env.DB_HOST,
    logging: false,
    pool: {
      max: 5,
      min: 0,
      idle: 10000
    },
    dialectOptions: {
      encrypt: true
    }
  })

export { sequelize }
