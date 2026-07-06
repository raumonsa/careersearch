import { Sequelize } from 'sequelize'

const sequelize = process.env.DATABASE_URL
  ? new Sequelize(process.env.DATABASE_URL, {
      dialect: 'postgres',
      logging: false,
      pool: { max: 5, min: 0, idle: 10000 },
      dialectOptions: { ssl: { require: true, rejectUnauthorized: false } }
    })
  : new Sequelize(process.env.DB_NAME, process.env.DB_USER, process.env.DB_PASSWORD, {
      dialect: 'postgres',
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT) || 5432,
      logging: false,
      pool: { max: 5, min: 0, idle: 10000 },
      dialectOptions: { ssl: { require: true, rejectUnauthorized: false } }
    })

export { sequelize }
