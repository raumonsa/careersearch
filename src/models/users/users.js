import { DataTypes } from 'sequelize'
import { sequelize } from '../../util/database.js'

const Location = sequelize.define('zona_geografica', {
  id_ciudad: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true
  },
  nombre_ciudad: {
    type: DataTypes.STRING(255)
  },
  id_region: {
    type: DataTypes.INTEGER
  },
  nombre_region: {
    type: DataTypes.STRING(255)
  }
}, {
  schema: 'cs',
  freezeTableName: true
})

const Users = sequelize.define('usuarios_registrados', {
  id_usuario: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true
  },
  nombre: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  apellido: {
    type: DataTypes.STRING(100)
  },
  email: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  telefono: {
    type: DataTypes.STRING(16),
    allowNull: false
  },
  fecha_nacimiento: {
    type: DataTypes.STRING(16),
    allowNull: false
  },
  genero: {
    type: DataTypes.STRING(24),
    allowNull: false
  },
  id_ciudad: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references:{
      model: Location,
      key: 'id_ciudad'
    }
  },
  id_region_preferencia: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  id_tipo_institucion: {
    type: DataTypes.INTEGER,
    allowNull: true

  },
  id_region: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references:{
      model: Location,
      key: 'id_region'
    }
  }
}, {
  schema: 'cs',
  freezeTableName: true,
  timestamps: false // Desactiva createdAt y updatedAt
})

Location.hasMany(Users, { foreignKey: 'id_ciudad', sourceKey: 'id_ciudad'
});
Users.belongsTo(Location, {foreignKey: 'id_ciudad',  targetKey: 'id_ciudad'   
});

const WhatToStudy = sequelize.define('sabes_que_estudiar', {
  id_usuario:{
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true,
    references:{
      model: Users,
      key: 'id_usuario'
    }
  },
  sabes_estudiar:{
    type: DataTypes.INTEGER,
    allowNull: true
  }
}, {
  schema: 'cs',
  freezeTableName: true,
  timestamps: false // Desactiva createdAt y updatedAt
})

const Password = sequelize.define('usuarios_pii_data', {
  id_usuario:{
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true,
    references:{
      model: Users,
      key: 'id_usuario'
    }
  },
  pass: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  pass2: {
    type: DataTypes.INTEGER,
    allowNull: false,
  }
}, {
  schema: 'cs',
  freezeTableName: true,
  timestamps: false 

})

Users.hasOne(Password, { foreignKey: 'id_usuario' })
Password.belongsTo(Users, {
  foreignKey: { name: 'id_usuario', allowNull: false }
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
  schema: 'main',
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
  schema: 'main',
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


export {
  Users,
  Roles,
  UserRoles,
  UnapUsers,
  Password,
  Location,
  WhatToStudy
}
