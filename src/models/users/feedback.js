import Sequelize, { DATE } from 'sequelize'
import { sequelize } from '../../util/database.js'

const { DataTypes } = Sequelize

const Categorias = sequelize.define('categorias_califica_app', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true
  },
  categoría: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  descripcion: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
 
}, {
  schema: 'cs',
  timestamps: false,
  freezeTableName: true
})
const calificacion = sequelize.define('usuarios_califica_app', {
  id_usuario: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true
  },
  usabilidad: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  problema_encontrado: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  comentarios: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  fecha_calificacion: {
    type: DATE,
    allowNull: true
  },
  rating_stars: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  recomienda_app: {
    type: DataTypes.STRING(255),
    allowNull: true
  }
 
}, {
  schema: 'cs',
  timestamps: false,
  freezeTableName: true
})

const Metricas = sequelize.define('metricas_info_instituciones', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true
  },
  card_description: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  views: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  last_view:{
    type: DATE,
    allowNull: true
  }
}, {
  schema: 'cs',
  timestamps: false,
  freezeTableName: true
})

export { Categorias, calificacion, Metricas }
