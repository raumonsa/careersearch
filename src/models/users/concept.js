import { DataTypes } from 'sequelize'
import { sequelize } from '../../util/database.js'
import { Roles, Users } from './users.js'
import { Permission } from './feature.js'

const Concepts = sequelize.define('concepts', {
  id_code: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true
  },
  ds_name: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  is_active: {
    type: DataTypes.BOOLEAN
  }
}, {
  schema: 'garden',
  freezeTableName: true
})

const RoleConceptPermisions = sequelize.define('role_concept_permissions', {
  id_code: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true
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

Concepts.hasMany(RoleConceptPermisions, { foreignKey: 'id_concept' })
RoleConceptPermisions.belongsTo(Concepts, {
  foreignKey: { name: 'id_concept', allowNull: false }
})

Roles.hasMany(RoleConceptPermisions, { foreignKey: 'id_role' })
RoleConceptPermisions.belongsTo(Roles, {
  foreignKey: { name: 'id_role', allowNull: false }
})

Permission.hasMany(RoleConceptPermisions, { foreignKey: 'id_reference' })
RoleConceptPermisions.belongsTo(Permission, {
  foreignKey: { name: 'id_reference', allowNull: false }
})

const UsersConcepts = sequelize.define('users_concepts', {
  id_code: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true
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

Concepts.hasMany(UsersConcepts, { foreignKey: 'id_concept' })
UsersConcepts.belongsTo(Concepts, {
  foreignKey: { name: 'id_concept', allowNull: false }
})

Users.hasMany(UsersConcepts, { foreignKey: 'id_user' })
UsersConcepts.belongsTo(Users, {
  foreignKey: { name: 'id_user', allowNull: false }
})

export {
  Concepts,
  RoleConceptPermisions,
  UsersConcepts
}
