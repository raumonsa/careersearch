import Sequelize from 'sequelize'
import { sequelize } from '../../util/database.js'

const { DataTypes } = Sequelize

const NemScores = sequelize.define('puntajes_nem', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true
  },
  Grupo: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  NEM: {
    type: DataTypes.FLOAT,
    allowNull: false
  },
  Puntaje: {
    type: DataTypes.INTEGER,
    allowNull: false
  }
}, {
  schema: 'cs',
  timestamps: false,
  freezeTableName: true
})

export { NemScores }
