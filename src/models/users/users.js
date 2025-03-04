import { DataTypes } from 'sequelize'
import { sequelize } from '../../util/database.js'

const Users = sequelize.define('users', {
  id_code: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true
  },
  ds_names: {
    type: DataTypes.STRING(200),
    allowNull: false
  },
  ds_lastNames: {
    type: DataTypes.STRING(200)
  },
  nm_rut: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  ds_digit: {
    type: DataTypes.STRING(1),
    allowNull: false
  },
  ds_username: {
    type: DataTypes.STRING(200),
    allowNull: false
  },
  ds_password: {
    type: DataTypes.STRING(200),
    allowNull: false
  },
  ds_email: {
    type: DataTypes.STRING(200),
    allowNull: false
  },
  id_usertype: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  is_active: {
    type: DataTypes.BOOLEAN
  },
  ds_attributes: {
    type: DataTypes.STRING(2000),
    allowNull: false
  }
}, {
  schema: 'garden',
  freezeTableName: true
})

const Roles = sequelize.define('roles', {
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
  createdAt: {
    type: DataTypes.DATE,
    allowNull: false
  }
}, {
  schema: 'garden',
  freezeTableName: true
})

const UserRoles = sequelize.define('user_roles', {
  id_code: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true
  },
  is_active: {
    type: DataTypes.BOOLEAN
  }
}, {
  schema: 'garden',
  freezeTableName: true
})

Users.hasMany(UserRoles, { foreignKey: 'id_user' })
UserRoles.belongsTo(Users, {
  foreignKey: { name: 'id_user', allowNull: false }
})

Roles.hasMany(UserRoles, { foreignKey: 'id_role' })
UserRoles.belongsTo(Roles, {
  foreignKey: { name: 'id_role', allowNull: false }
})

const UnapUsers = sequelize.define('unap_users', {
  id_user: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  last_name: {
    type: DataTypes.STRING(255)
  },
  gender: {
    type: DataTypes.STRING(30)
  },
  birthdate: {
    type: DataTypes.DATE
  },
  email: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  phone_number: {
    type: DataTypes.STRING(15)
  },
  password: {
    type: DataTypes.STRING(10)
  },
  registration_date: {
    type: DataTypes.DATE
  },
  update_info: {
    type: DataTypes.DATE
  },
  last_login: {
    type: DataTypes.DATE
  }
}, {
  schema: 'dbo',
  freezeTableName: true
})

const UnapCities = sequelize.define('unap_cities', {
  id_city: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true
  },
  city_name: {
    type: DataTypes.STRING(255)
  },
  ent_superior: {
    type: DataTypes.INTEGER
  },
  id_region: {
    type: DataTypes.INTEGER
  }
}, {
  schema: 'dbo',
  freezeTableName: true
})

UnapCities.hasMany(UnapUsers, { foreignKey: 'id_city' })
UnapUsers.belongsTo(UnapCities, {
  foreignKey: { name: 'id_city', allowNull: false }
})

export {
  Users,
  Roles,
  UserRoles,
  UnapUsers,
  UnapCities
}
