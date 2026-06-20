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
  id_area_carrera: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true
  },
  nombre_area: {
    type: DataTypes.STRING(256),
    allowNull: false
  }

}, {
  schema: 'cs',
  freezeTableName: true,
  timestamps: false // Desactiva createdAt y updatedAt
})

const Maestra_Carreras = sequelize.define('maestra_carreras', {
  id_maestra_carrera: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true
  },
  id_carrera: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  nombre_carrera: {
    type: DataTypes.STRING(256),
    allowNull: false
  },
  id_area_carrera: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: Area_Carrera,
      key: 'id_area_carrera'
    }
  },
  id_institucion: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  nombre_institucion: {
    type: DataTypes.STRING(256),
    allowNull: true
  },
  id_tipo_institucion: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  region_sede_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  region_sede: {
    type: DataTypes.STRING(256),
    allowNull: false
  },
  comuna_sede: {
    type: DataTypes.STRING(256),
    allowNull: false
  }
}, {
  schema: 'cs',
  freezeTableName: true,
  timestamps: false // Desactiva createdAt y updatedAt
})

Area_Carrera.hasMany(Maestra_Carreras, { foreignKey: 'id_area_carrera' })
Maestra_Carreras.belongsTo(Area_Carrera, {
  foreignKey: { name: 'id_area_carrera', allowNull: false }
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
    references: {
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
    references: {
      model: Location,
      key: 'id_region'
    }
  },
  segunda_region_reco: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  tercera_region_reco: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  user_rol: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  plan_rol: {
    type: DataTypes.STRING(20),
    allowNull: true,
    defaultValue: 'free'
  },
  reco_usadas: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: 0
  },
  reco_creditos_extra: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: 0
  },
  reco_limite: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: 3
  },
  plan_renovacion: {
    type: DataTypes.DATE,
    allowNull: true
  },
  mp_subscription_id: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  chat_mensajes_usados: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: 0
  },
  chat_limite: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: 3
  },
  createdAt: {
    type: DataTypes.DATE,
    allowNull: false
  },
  updatedAt: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  schema: 'cs',
  freezeTableName: true,
  timestamps: false // Desactiva createdAt y updatedAt
})

Location.hasMany(Users, { foreignKey: 'id_ciudad', sourceKey: 'id_ciudad' })
Users.belongsTo(Location, { foreignKey: 'id_ciudad', targetKey: 'id_ciudad' })

const PuntajesUsuario = sequelize.define('usuarios_puntaje', {
  id_usuario: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true,
    references: {
      model: Users,
      key: 'id_usuario'
    }
  },
  nem: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  ranking: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  lenguaje: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  matematica1: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  matematica2: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  ciencias: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  historia: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  createdAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  updatedAt: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  schema: 'cs',
  freezeTableName: true,
  timestamps: false // Desactiva createdAt y updatedAt
})

const Area_Interes = sequelize.define('usuario_carrera_interes', {
  id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    primaryKey: true,
    autoIncrement: true
  },
  id_usuario: {
    type: DataTypes.INTEGER,
    allowNull: true,
    primaryKey: false,
    references: {
      model: Users,
      key: 'id_usuario'
    }
  },
  id_carrera: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: Maestra_Carreras,
      key: 'id_carrera'
    }
  },
  id_area_carrera: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: Area_Carrera,
      key: 'id_area_carrera'
    }
  },
  createdAt: {
    type: DataTypes.DATE,
    allowNull: false
  },
  updatedAt: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  schema: 'cs',
  freezeTableName: true,
  timestamps: false // Desactiva createdAt y updatedAt
})

Area_Interes.belongsTo(Maestra_Carreras, {
  foreignKey: 'id_carrera',
  targetKey: 'id_carrera'
})

Area_Interes.belongsTo(Area_Carrera, {
  foreignKey: 'id_area_carrera',
  targetKey: 'id_area_carrera'
})

const Info_Instituciones = sequelize.define('info_instituciones', {
  id_institucion: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true
  },
  nombre_institucion: {
    type: DataTypes.STRING(256),
    allowNull: false
  },
  id_tipo_institucion: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  url_logo: {
    type: DataTypes.STRING(256),
    allowNull: false
  },
  url_portada: {
    type: DataTypes.STRING(256),
    allowNull: false
  },
  url_web: {
    type: DataTypes.STRING(256),
    allowNull: false
  }
}, {
  schema: 'cs',
  freezeTableName: true
})

const Info_Carreras = sequelize.define('info_carreras', {
  id_info_carrera: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true
  },
  id_carrera: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  id_institucion: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: Info_Instituciones,
      key: 'id_institucion'
    }
  },
  id_tipo_institucion: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  nombre_institucion: {
    type: DataTypes.STRING(256),
    allowNull: false
  },
  carrera_acreditada: {
    type: DataTypes.STRING(256),
    allowNull: false
  },
  institucion_acreditada: {
    type: DataTypes.STRING(256),
    allowNull: false
  },
  valor_matricula: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  valor_arancel: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  duracion_carrera_semestres: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  nivel_global: {
    type: DataTypes.STRING(256),
    allowNull: false
  },
  modalidad: {
    type: DataTypes.STRING(256),
    allowNull: true
  },
  jornada: {
    type: DataTypes.STRING(256),
    allowNull: true
  },
  comuna_sede: {
    type: DataTypes.STRING(256),
    allowNull: true
  },
  region_sede: {
    type: DataTypes.STRING(256),
    allowNull: true
  },
  region_sede_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  req_nem: {
    type: DataTypes.FLOAT,
    allowNull: true
  },
  req_ranking: {
    type: DataTypes.FLOAT,
    allowNull: true
  },
  req_lenguaje: {
    type: DataTypes.FLOAT,
    allowNull: true
  },
  req_matematica1: {
    type: DataTypes.FLOAT,
    allowNull: true
  },
  req_matematica2: {
    type: DataTypes.FLOAT,
    allowNull: true
  },
  req_ciencias: {
    type: DataTypes.FLOAT,
    allowNull: true
  },
  req_historia: {
    type: DataTypes.FLOAT,
    allowNull: true
  },
  vac_1er: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  vac_2do: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  pond_min_postulacion: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  primer_matriculado: {
    type: DataTypes.FLOAT,
    allowNull: true
  },
  ultimo_matriculado: {
    type: DataTypes.FLOAT,
    allowNull: true
  },
  anio_data: {
    type: DataTypes.INTEGER,
    allowNull: true
  }
}, {
  schema: 'cs',
  freezeTableName: true,
  timestamps: false // Desactiva createdAt y updatedAt
})

Maestra_Carreras.hasMany(Info_Carreras, { foreignKey: 'id_carrera', sourceKey: 'id_carrera', as: 'info' })
Info_Carreras.belongsTo(Maestra_Carreras, { foreignKey: 'id_carrera', targetKey: 'id_carrera', as: 'maestra' })

Info_Instituciones.hasMany(Info_Carreras, {
  foreignKey: 'id_institucion'
})
Info_Carreras.belongsTo(Info_Instituciones, {
  foreignKey: 'id_institucion'
})

const Simulaciones = sequelize.define('carreras_simulacion', {
  id_simulacion: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true
  },
  id_usuario: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  id_carrera: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: Info_Carreras,
      key: 'id_carrera'
    }
  },
  region_sede_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  fecha_simulacion: {
    type: DataTypes.DATE,
    allowNull: false
  },
  id_institucion: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  nombre_carrera: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  puntaje: {
    type: DataTypes.INTEGER,
    allowNull: false
  }
}, {
  schema: 'cs',
  freezeTableName: true,
  timestamps: false // Desactiva createdAt y updatedAt
})
Maestra_Carreras.hasMany(Simulaciones, {
  foreignKey: 'id_carrera'
})
Simulaciones.belongsTo(Maestra_Carreras, {
  foreignKey: 'id_carrera'
})

const InteresPersonal = sequelize.define('maestra_interes_personal', {

  id_interes_personal: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    allowNull: true
  },
  nombre_interes: {
    type: DataTypes.STRING(256),
    allowNull: false
  }
}, {
  schema: 'cs',
  freezeTableName: true,
  timestamps: false // Desactiva createdAt y updatedAt
})

const InteresAcademico = sequelize.define('maestra_interes_academico', {

  id_interes_academico: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    allowNull: true
  },
  nombre_interes: {
    type: DataTypes.STRING(256),
    allowNull: false
  }
}, {
  schema: 'cs',
  freezeTableName: true,
  timestamps: false // Desactiva createdAt y updatedAt
})

const InteresesUsuario = sequelize.define('usuarios_intereses', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true
  },
  id_usuario: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: Users,
      key: 'id_usuario'
    }
  },
  ip_1: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  ip_2: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  ip_3: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  ip_4: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  ia_1: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  ia_2: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  ia_3: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  ia_4: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  createdAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  updatedAt: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  schema: 'cs',
  freezeTableName: true,
  timestamps: false // Desactiva createdAt y updatedAt
})

Users.hasMany(InteresesUsuario, {
  foreignKey: 'id_usuario'
})
InteresesUsuario.belongsTo(Users, {
  foreignKey: 'id_usuario'
})
InteresesUsuario.hasMany(InteresPersonal, {
  foreignKey: 'id_interes_personal'
})
InteresesUsuario.hasMany(InteresAcademico, {
  foreignKey: 'id_interes_academico'
})

const WhatToStudy = sequelize.define('sabes_que_estudiar', {
  id_usuario: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true,
    references: {
      model: Users,
      key: 'id_usuario'
    }
  },
  sabes_estudiar: {
    type: DataTypes.BOOLEAN,
    allowNull: true
  },
  createdAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  updatedAt: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  schema: 'cs',
  freezeTableName: true,
  timestamps: false // Desactiva createdAt y updatedAt
})

const Segunda_Alternativa = sequelize.define('segunda_alternativa_acad', {
  id_usuario: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true,
    references: {
      model: Users,
      key: 'id_usuario'
    }
  },
  segunda_alternativa: {
    type: DataTypes.BOOLEAN,
    allowNull: true
  },
  createdAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  updatedAt: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  schema: 'cs',
  freezeTableName: true,
  timestamps: false // Desactiva createdAt y updatedAt
})

const Password = sequelize.define('usuarios_pii_data', {
  id_usuario: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true,
    references: {
      model: Users,
      key: 'id_usuario'
    }
  },
  pass: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  pass2: {
    type: DataTypes.INTEGER,
    allowNull: false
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

const PuntajesHistoricos = sequelize.define('evo_ptje_corte_universidades', {
  id_carrera: {
    type: DataTypes.INTEGER,
    allowNull: true,
    primaryKey: true
  },
  id_institucion: {
    type: DataTypes.INTEGER,
    allowNull: true,
    primaryKey: true
  },
  carrera: {
    type: DataTypes.STRING(255),
    allowNull: false

  },
  Universidad: {
    type: DataTypes.STRING(255),
    allowNull: false

  },
  comuna_sede: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  corte_2021: {
    type: DataTypes.FLOAT,
    allowNull: true
  },
  corte_2022: {
    type: DataTypes.FLOAT,
    allowNull: true
  },
  corte_2023: {
    type: DataTypes.FLOAT,
    allowNull: true
  },
  corte_2024: {
    type: DataTypes.FLOAT,
    allowNull: true
  },
  corte_2025: {
    type: DataTypes.FLOAT,
    allowNull: true
  },
  prediccion: {
    type: DataTypes.FLOAT,
    allowNull: true
  }
}, {
  schema: 'cs',
  freezeTableName: true,
  timestamps: false
})

const News = sequelize.define('noticias', {
  id_noticia: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true
  },
  titulo: {
    type: DataTypes.STRING(100)
  },
  cuerpo: {
    type: DataTypes.STRING(255)
  },
  url_imagen: {
    type: DataTypes.STRING(255)
  },
  autor: {
    type: DataTypes.STRING(100)
  },
  fecha_publicacion: {
    type: DataTypes.DATE,
    allowNull: false
  }
}, {
  schema: 'cs',
  freezeTableName: true,
  timestamps: false // Desactiva createdAt y updatedAt
}
)

const Becas = sequelize.define('info_becas', {
  ID: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true
  },
  nombre_beca: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  tipo_beca: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  aplica_en: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  otorgada_por: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  dirigido_a: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  descripcion: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
}, {
  schema: 'cs',
  freezeTableName: true,
  timestamps: false // Desactiva createdAt y updatedAt
})

const Segmentacion = sequelize.define('maestra_segmentacion', {
  ID: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    allowNull: false,
    primaryKey: true
  },
  Categoría: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  Descripcion: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
}, {
  schema: 'cs',
  freezeTableName: true,
  timestamps: false // Desactiva createdAt y updatedAt
}
)

const UsuariosNoSaben = sequelize.define('usuarios_no_saben', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  id_usuario: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  edad: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  nivel_academico: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  hab_blandas_1: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  hab_blandas_2: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  hab_blandas_3: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  forma_aprendizaje: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  tipo_educacion: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  uso_herramientas: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  otra_region: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  sector_interes: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  createdAt: {
    type: DataTypes.DATE,
    allowNull: true
  }

}, {
  schema: 'cs',
  freezeTableName: true,
  timestamps: false // Desactiva createdAt y updatedAt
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
  PuntajesUsuario,
  Info_Instituciones,
  Info_Carreras,
  Simulaciones,
  InteresesUsuario,
  InteresPersonal,
  InteresAcademico,
  PuntajesHistoricos,
  News,
  Becas,
  Segmentacion,
  UsuariosNoSaben
}
