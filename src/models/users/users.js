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

const Area_Carrera = sequelize.define('areas_carreras', {
  id_area_carrera:{
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true
  },
  nombre_area: {
    type: DataTypes.STRING(256),
    allowNull: false
  },

}, {
  schema: 'cs',
  freezeTableName: true,
  timestamps: false // Desactiva createdAt y updatedAt
})

const Maestra_Carreras = sequelize.define('maestra_carreras', {
  id_carrera: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true
  },
  nombre_carrera: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  id_area_carrera: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references:{
      model: Area_Carrera,
      key: 'id_area_carrera'
    }
  },
  id_institucion: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  id_institucion: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  id_tipo_institucion: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  region_sede: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  comuna_sede: {
    type: DataTypes.STRING(100),
    allowNull: false,
  }
}, {
  schema: 'cs',
  freezeTableName: true,
  timestamps: false // Desactiva createdAt y updatedAt
})

Area_Carrera.hasMany(Maestra_Carreras, { foreignKey: "id_area_carrera"});
Maestra_Carreras.belongsTo(Area_Carrera, {
  foreignKey: { name: 'id_area_carrera', allowNull: false } 
});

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

const PuntajesUsuario = sequelize.define('usuarios_puntaje', {
  id_usuario:{
    type: DataTypes.INTEGER,
    autoIncrement:true,
    allowNull: false,
    primaryKey: true,
    references:{
      model: Users,
      key: 'id_usuario'
    }
  },
  nem: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  ranking: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  lenguaje: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  matematica1: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  matematica2: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  ciencias: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  historia: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
}, {
  schema: 'cs',
  freezeTableName: true,
  timestamps: false // Desactiva createdAt y updatedAt
}) 

const Area_Interes = sequelize.define('usuario_carrera_interes', {
  id_usuario:{
    type: DataTypes.INTEGER,
    allowNull: false,
    primaryKey: true,
    references:{
      model: Users,
      key: 'id_usuario'
    }
  },
  id_carrera:{
    type: DataTypes.INTEGER,
    allowNull: false,
    references:{
      model: Maestra_Carreras,
      key: 'id_carrera'
    }
  },
  id_area_carrera:{
    type: DataTypes.INTEGER,
    allowNull: false,
    references:{
      model: Area_Carrera,
      key: 'id_area_carrera'
    }
  },
}, {
  schema: 'cs',
  freezeTableName: true,
  timestamps: false // Desactiva createdAt y updatedAt
})

Area_Interes.belongsTo(Maestra_Carreras, { 
  foreignKey: 'id_carrera', 
  targetKey: 'id_carrera' 
});

Area_Interes.belongsTo(Area_Carrera, { 
  foreignKey: 'id_area_carrera', 
  targetKey: 'id_area_carrera' 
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
    type: DataTypes.BOOLEAN,
    allowNull: true
  }
}, {
  schema: 'cs',
  freezeTableName: true,
  timestamps: false // Desactiva createdAt y updatedAt
})

const Segunda_Alternativa = sequelize.define('segunda_alternativa_acad', {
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
  segunda_alternativa: {
    type: DataTypes.BOOLEAN,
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

export {
  Users,
  Roles,
  UserRoles,
  Password,
  Location,
  WhatToStudy,
  Area_Carrera,
  Maestra_Carreras,
  Area_Interes,
  Segunda_Alternativa,
  PuntajesUsuario
}
