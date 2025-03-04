import { DataTypes } from 'sequelize'
import { sequelize } from '../../util/database.js'

const Modules = sequelize.define('modules', {
  id_code: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true
  },
  ds_name: {
    type: DataTypes.STRING(200),
    allowNull: false
  },
  id_user_creator: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  id_user_modifier: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  is_active: {
    type: DataTypes.BOOLEAN
  }
}, {
  schema: 'garden',
  freezeTableName: true
})

const Features = sequelize.define('features', {
  id_code: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true
  },
  ds_name: {
    type: DataTypes.STRING(200),
    allowNull: false
  },
  is_active: {
    type: DataTypes.BOOLEAN
  },
  id_user_creator: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  id_user_modifier: {
    type: DataTypes.INTEGER,
    allowNull: false
  }
}, {
  schema: 'garden',
  freezeTableName: true
})

const Permission = sequelize.define('permission', {
  id_code: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true
  },
  ds_permissions: {
    type: DataTypes.STRING(20),
    allowNull: false
  },
  ds_url: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  id_user_creator: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  id_user_modifier: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  is_active: {
    type: DataTypes.BOOLEAN
  }
}, {
  schema: 'garden',
  freezeTableName: true
})

Features.belongsTo(Modules, {
  foreignKey: { name: 'id_module', allowNull: false }
})

Permission.belongsTo(Features, {
  foreignKey: { name: 'id_feature', allowNull: false }
})

export {
  Features,
  Permission,
  Modules
}
