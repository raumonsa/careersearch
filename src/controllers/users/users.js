import {
  Users, UserRoles, Roles, UnapUsers, Location, Password, WhatToStudy
} from '../../models/users/users.js'
import {
  Features, Modules, Permission
} from '../../models/users/feature.js'
import {
  Concepts, RoleConceptPermisions, UsersConcepts
} from '../../models/users/concept.js'
import HttpStatusCode from '../../util/http-status-code.js'
import { errorHandler } from '../../util/error-handler.js'
import jwt from 'jsonwebtoken'
import { sequelize } from '../../util/database.js'
// import { Op, Sequelize } from 'sequelize'
// const moment = require('moment')
import moment from 'moment'
import bcrypt from 'bcryptjs';

const dict = { á: 'a', Á: 'A', é: 'e', É: 'E', ó: 'o', Ó: 'O', í: 'i', Í: 'I', ñ: 'n', Ñ: 'N', ü: 'u' }
const JwtSecret = 'UnappKey2024'

const ITEMS_PER_PAGE = 20
const DEFAULT_PAGE = 1

const getUsers = async (req, res, next) => {
  const page = parseInt(req.query.page) || DEFAULT_PAGE
  const perPage = req.query.per_page ? parseInt(req.query.per_page) : ITEMS_PER_PAGE

  try {
    const include = [
      {
        model: UserRoles,
        required: false,
        where: {
          is_active: 1
        },
        attributes: ['id_user'],
        include: [
          {
            model: Roles,
            attributes: ['ds_name'],
            include: [
              {
                model: RoleConceptPermisions,
                required: false,
                distinct: true,
                attributes: ['id_reference'],
                where: {
                  is_active: 1
                },
                include: [
                  {
                    model: Permission,
                    attributes: ['id_code', 'ds_permissions', 'ds_url'],
                    include: [
                      {
                        model: Features,
                        attributes: ['id_code', 'ds_name']
                      }
                    ]
                  },
                  {
                    model: Concepts,
                    attributes: ['id_code'],
                    where: {
                      // id_code: 2,
                      is_active: 1
                    }
                  }
                ]
              }
            ]
          }
        ]
      }
    ]
    const { count, rows } = await Users.findAndCountAll(
      {
        include,
        distinct: true,
        limit: perPage,
        offset: (page - 1) * perPage
      })

    res.status(HttpStatusCode.OK).json({
      message: 'Fetched Users successfully.',
      results: rows,
      next: (perPage * page < count && perPage > 0) ? page + 1 : null,
      previous: page > 1 ? page - 1 : null,
      count
    })
  } catch (error) {
    errorHandler(error, req, res, next)
  }
}

const getUserFirstStage = async (req, res, next) => {
  const {email} = req.params

  try {
    const user = await Users.findOne({
        where: {email: email},
        attributes: ["id_usuario", "nombre", "apellido", "email", "telefono", "fecha_nacimiento", "genero" ]
      })

    if(!user){
      return res.status(HttpStatusCode.NOT_FOUND).json({
        message: 'Usuario no encontrado',
        success: false
  
      })
    }
    const pass = await Password.findOne({
      where: {id_usuario: user.id_usuario},
      attributes: ["pass", "pass2"]
    })

    res.status(HttpStatusCode.OK).json({
      message: 'Fetched User successfully.',
      data: {user, pass}
  })
  } catch (error) {
      errorHandler(error, req, res, next)
  }
}

const getPasswords = async (req, res, next) => {
  const page = parseInt(req.query.page) || DEFAULT_PAGE
  const perPage = req.query.per_page ? parseInt(req.query.per_page) : ITEMS_PER_PAGE

  try {

    const include = [
      {
        model: Users,
        attributes: ['id_usuario']
      }
    ]
    const { count, rows } = await Password.findAndCountAll(
      {
        include,
        distinct: true,
        limit: perPage,
        offset: (page - 1) * perPage
      })

    res.status(HttpStatusCode.OK).json({
      message: 'Fetched Passwords successfully.',
      results: rows,
      next: (perPage * page < count && perPage > 0) ? page + 1 : null,
      previous: page > 1 ? page - 1 : null,
      count
    })
  } catch (error) {
    errorHandler(error, req, res, next)
  }
}

const getLocations = async(req, res, next) => {
  const page = parseInt(req.query.page) || DEFAULT_PAGE
  const perPage = req.query.per_page ? parseInt(req.query.per_page) : ITEMS_PER_PAGE

  try {


    const { count, rows } = await Location.findAndCountAll(
      {
        distinct: true,
        limit: perPage,
        offset: (page - 1) * perPage
      })

    res.status(HttpStatusCode.OK).json({
      message: 'Fetched Locations successfully.',
      results: rows,
      next: (perPage * page < count && perPage > 0) ? page + 1 : null,
      previous: page > 1 ? page - 1 : null,
      count
    })
  } catch (error) {
    errorHandler(error, req, res, next)
  }
}

const createUser = async (req, res, next) => {
  const { nombre, apellido, email, telefono, fecha_nacimiento, genero, pass, pass2 } = req.body;
  try {
    // //Encriptar contraseñas
    // const hashedPassword = await bcrypt.hash(pass, 10);
    // const hashedPassword2 = await bcrypt.hash(pass2, 10);

    if(!nombre || !apellido || !email || !telefono || !fecha_nacimiento || !genero  || !pass || !pass2){
      return res.status(HttpStatusCode.NOT_FOUND).json({
        message: 'Todos los datos son obligatorios',
        success: false
      })
    } if (pass !== pass2) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        message: 'Las contraseñas no coinciden',
        success: false
      });
    }
      // Crear el usuario
        const nuevoUsuario = await Users.create({
          nombre,
          apellido,
          email,
          telefono,
          fecha_nacimiento,
          genero,
        });
        // Crear la contraseña asociada al usuario
        await Password.create({
          id_usuario: nuevoUsuario.id_usuario,
          pass: pass,
          pass2: pass2
        });

        res.status(HttpStatusCode.OK).json(
          { mensaje: 'Cuenta creada exitosamente', 
            usuario: nuevoUsuario 
          });
    }catch (error) {
      errorHandler(error, req, res, next)
  }
}

const addLocation = async (req, res, next) => {
  const { email } = req.params;
  const {nombre_ciudad} = req.body;

  try{
    if(!nombre_ciudad){
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        message: 'El Campo nombre_ciudad es obligatorio',
        success: false
    })
  }
  const user = await Users.findOne({
     where: { email: email } });

    if (!user) {
      return res.status(HttpStatusCode.NOT_FOUND).json({ 
        success: false,
        message: "Usuario no encontrado" 
      });
    }

     const ciudad = await Location.findOne({
     where: { nombre_ciudad },
    });

    if (!ciudad) {
      return res.status(HttpStatusCode.NOT_FOUND).json({
        message: 'La ciudad no está registrada',
        success: false
      });
    }

    await user.update({
      id_ciudad: ciudad.id_ciudad,
      id_region: ciudad.id_region
    })

    res.status(HttpStatusCode.OK).json({ 
      success: true,
      message: "Usuario actualizado",
      data: user 
    });

  }catch (error){
    errorHandler(error, req, res, next)

  }
}

const whatToStudy = async (req, res, next) => {
  
  const { email } = req.params;
  const {sabes_estudiar} = req.body;

  try {
    
    const user= await Users.findOne({
      where: {email: email}
    })

    if(!user){
      return res.status(HttpStatusCode.NOT_FOUND).json({
        message: 'Usuario no encontrado',
        success: false
    })
    }
    const whatToStudy= await WhatToStudy.findOne({
      where: {id_usuario: user.id_usuario}
    })
    if(!whatToStudy){
      await WhatToStudy.create({
        id_usuario: user.id_usuario,
        sabes_estudiar: sabes_estudiar
      });

      res.status(HttpStatusCode.OK).json({ 
        success: true,
        message: "Usuario sabe que estudiar creado",
      });
    } 
    

  } catch (error) {
    errorHandler(error, req, res, next)
    
  }
}

const whatToStudyUpdate = async ( req, res, next) => {
  const { email } = req.params;
  const {sabes_estudiar} = req.body;

  try {
    
    const user= await Users.findOne({
      where: {email: email}
    })

    if(!user){
      return res.status(HttpStatusCode.NOT_FOUND).json({
        message: 'Usuario no encontrado',
        success: false
    })
    }
    const whatToStudy= await WhatToStudy.findOne({
      where: {id_usuario: user.id_usuario}
    })
    if(!whatToStudy){
      return res.status(HttpStatusCode.NOT_FOUND).json({
        message: 'No encontrado',
        success: false
    })
    } 

    await whatToStudy.update({
      sabes_estudiar: sabes_estudiar,
    })

    res.status(HttpStatusCode.OK).json({ 
      success: true,
      message: "Usuario sabe que estudiar actualizado",
      data: whatToStudy 
    });

  } catch (error) {
    errorHandler(error, req, res, next)
  }
}

const getUnappUsers = async (req, res, next) => {
  const page = parseInt(req.query.page) || DEFAULT_PAGE
  const perPage = req.query.per_page ? parseInt(req.query.per_page) : ITEMS_PER_PAGE

  try {
    const include = [
      {
        model: UnapCities,
        required: true,
        attributes: ['id_city', 'city_name']
      }
    ]
    const { count, rows } = await UnapUsers.findAndCountAll(
      {
        distinct: true,
        limit: perPage,
        include,
        attributes: ['id_user', 'name', 'last_name', 'gender', 'birthdate', 'email', 'phone_number', 'password', 'registration_date', 'update_info', 'last_login'],
        offset: (page - 1) * perPage
      })

    res.status(HttpStatusCode.OK).json({
      message: 'Fetched UnapUsers successfully.',
      results: rows,
      next: (perPage * page < count && perPage > 0) ? page + 1 : null,
      previous: page > 1 ? page - 1 : null,
      count
    })
  } catch (error) {
    errorHandler(error, req, res, next)
  }
}

const getUserRoles = async (req, res, next) => {
  const page = parseInt(req.query.page) || DEFAULT_PAGE
  const perPage = req.query.per_page ? parseInt(req.query.per_page) : ITEMS_PER_PAGE

  try {
    // let count = await sequelize.query('SELECT count(DISTINCT([id_code])) AS [count] FROM garden.users', { type: sequelize.QueryTypes.SELECT, plain: false })
    // const rows = await sequelize.query('SELECT * FROM garden.users', { type: sequelize.QueryTypes.SELECT, plain: false })
    // count = count[0].count
    const include = [
      {
        model: Users,
        attributes: ['id_usuario']
      },
      {
        model: Roles,
        attributes: ['id_code', 'ds_name']
      }
    ]
    const { count, rows } = await UserRoles.findAndCountAll(
      {
        include,
        distinct: true,
        limit: perPage,
        offset: (page - 1) * perPage
      })

    res.status(HttpStatusCode.OK).json({
      message: 'Fetched User Roles successfully.',
      results: rows,
      next: (perPage * page < count && perPage > 0) ? page + 1 : null,
      previous: page > 1 ? page - 1 : null,
      count
    })
  } catch (error) {
    errorHandler(error, req, res, next)
  }
}

const getRoles = async (req, res, next) => {
  // const page = parseInt(req.query.page) || DEFAULT_PAGE
  // const perPage = req.query.per_page ? parseInt(req.query.per_page) : ITEMS_PER_PAGE

  try {
    const include = [
      {
        model: UserRoles,
        attributes: ['id_code']
      }
    ]
    const { count, rows } = await Roles.findAndCountAll(
      {
        attributes: [['id_code', 'roleid'], ['ds_name', 'rolename'], ['is_active', 'roVisible']],
        include,
        distinct: true,
        // limit: perPage,
        // offset: (page - 1) * perPage,
        order: [['id_code', 'DESC']]
      })

    res.status(HttpStatusCode.OK).json({
      message: 'Fetched Roles successfully.',
      data: rows,
      // next: (perPage * page < count && perPage > 0) ? page + 1 : null,
      // previous: page > 1 ? page - 1 : null,
      count
    })
  } catch (error) {
    errorHandler(error, req, res, next)
  }
}

const getPermissions = async (req, res, next) => {
  try {
    const include = [
      {
        model: Features,
        attributes: ['id_code'],
        include: [
          {
            model: Modules,
            attributes: ['id_code']
          }
        ]
      }
    ]
    const { count, rows } = await Permission.findAndCountAll(
      {
        include,
        distinct: true
      })

    res.status(HttpStatusCode.OK).json({
      message: 'Fetched Permissions successfully.',
      results: rows,
      count
    })
  } catch (error) {
    errorHandler(error, req, res, next)
  }
}

const getPermissionsByrole = async (req, res, next) => {
  const roleId = req.query.id ? parseInt(req.query.id) : false
  let permissionsIds = []
  const where = {
    is_active: 1,
    id_concept: 1
  }

  if (roleId) {
    where.id_role = roleId
  }

  try {
    if (roleId) {
      permissionsIds = await RoleConceptPermisions.findAll(
        {
          distinct: true,
          attributes: ['id_reference'],
          where
        }
      )
    }

    const include = [
      {
        model: Features,
        attributes: ['id_code', 'ds_name'],
        include: [
          {
            model: Modules,
            attributes: ['id_code', 'ds_name']
          }
        ]
      }
    ]

    const { count, rows } = await Permission.findAndCountAll(
      {
        include,
        distinct: true
      })

    const parsed = count > 0 ? await parsedData(rows, permissionsIds) : []

    res.status(HttpStatusCode.OK).json({
      message: 'Fetched Permissions successfully.',
      data: parsed,
      count
    })
  } catch (error) {
    errorHandler(error, req, res, next)
  }
}

const parsedData = async (data, permissionsIds) => {
  const ids = {}

  if (permissionsIds.length) {
    permissionsIds.forEach(element => {
      ids[element.id_reference] = true
    })
  }
  return data.map((i) => {
    return {
      id_code: i.id_code,
      mname: i.feature.module.ds_name,
      fname: i.feature.ds_name,
      ds_permissions: i.ds_permissions,
      hasPermission: !!ids[i.id_code]
    }
  })
}

const generateTokens = async (payload) => {
  const options = {
    expiresIn: '1h' // Tiempo de expiración del token
  }

  const token = jwt.sign(payload, JwtSecret, options)

  return token
}

const formatUser = async (user) => {
  const response = {
    user: {
      username: user.ds_username,
      name: user.ds_names,
      email: user.ds_email,
      usLastName: user.ds_lastNames,
      id: user.id_code,
      profilestatus: 'Admin',
      picture: '',
      permissions: [],
      url: [],
      role: null
    },
    token: null,
    status: true
  }

  if (user.user_roles.length) {
    const role = user.user_roles[0].role
    response.user.role = role.dataValues.usRole
    if (role.role_concept_permissions.length) {
      const roleConceptPermissions = role.role_concept_permissions
      const permisssions = {}
      const urls = []
      roleConceptPermissions.forEach(row => {
        const permission = row.permission
        let feature = row.permission.feature.ds_name.replace(/[^\w ]/g, function (char) { return dict[char] || char })

        feature = feature.toLowerCase() + ' ' + permission.ds_permissions.toLowerCase()
        feature = feature.replace(/ /g, '-')
        permisssions[feature] = true
        urls.push(permission.ds_url)
      })
      response.user.permissions.push(permisssions)
      response.user.url = urls
    }
  }

  if (user.users_concepts.length) {
    const conceptId = user.users_concepts[0].id_concept
    response.user.conceptId = conceptId
  }

  const userInfo = {
    users: {
      email: user.ds_email,
      name: user.ds_username
    },
    type: 'web'
  }

  const jwt = await generateTokens(userInfo)
  response.token = jwt

  return response
}

const postUser = async (req, res, next) => {
  const data = req.body
  const userName = data.username || false
  const pass = data.pass || false

  if (!userName || !pass) {
    res.status(HttpStatusCode.NOT_FOUND).end()
  }

  try {
    const include = [
      {
        model: UserRoles,
        required: false,
        where: {
          is_active: 1
        },
        attributes: ['id_usuario'],
        include: [
          {
            model: Roles,
            attributes: [['id_code', 'usRole'], 'ds_name'],
            include: [
              {
                model: RoleConceptPermisions,
                required: false,
                distinct: true,
                attributes: ['id_reference'],
                where: {
                  is_active: 1
                },
                include: [
                  {
                    model: Permission,
                    attributes: ['id_code', 'ds_permissions', 'ds_url'],
                    include: [
                      {
                        model: Features,
                        attributes: ['id_code', 'ds_name']
                      }
                    ]
                  },
                  {
                    model: Concepts,
                    attributes: ['id_code'],
                    where: {
                      is_active: 1
                    }
                  }
                ]
              }
            ]
          }
        ]
      },
      {
        model: UsersConcepts,
        required: false,
        where: {
          is_active: 1
        },
        attributes: ['id_concept']
      }
    ]
    const user = await Users.findOne(
      {
        where: {
          ds_username: userName,
          ds_password: pass
        },
        include
      })

    if (!user) {
      const response = {
        user: {

        },
        token: 'tokenNew',
        status: false
      }
      res.status(HttpStatusCode.UNAUTHORIZED).json(response)
    } else {
      const parsedData = await formatUser(user)
      // const jsontype = JSON.stringify(parsedData)
      // const jsonSaml = new Buffer(jsontype).toString('base64')
      const jsonType = JSON.stringify(parsedData)
      const jsonSaml = Buffer.from(jsonType).toString('base64')
      // res.jsonp(jsonSaml);
      res.status(HttpStatusCode.OK).json({
        message: 'Fetched User successfully.',
        results: jsonSaml
      })
    }
  } catch (error) {
    errorHandler(error, req, res, next)
  }
}

const postRolePermission = async (req, res, next) => {
  const data = req.body
  const rolePermissions = data.values || []
  const roleid = data.roleid || false
  const userId = data.user_id || false
  const conceptId = data.concept_id || false
  const name = data.name || false

  if (!rolePermissions.length && !roleid && !conceptId && !name) {
    return res.status(HttpStatusCode.BAD_REQUEST).json({
      message: 'Role no found',
      status: 1,
      success: false
    })
  }

  const role = await Roles.findOne({
    where: {
      id_code: roleid,
      is_active: 1
    }
  })

  if (!role) {
    return res.status(HttpStatusCode.BAD_REQUEST).json({
      message: 'Role not found',
      status: 1,
      success: false
    })
  }

  try {
    const currentDate = new Date()
    const formattedDate = moment(currentDate).format('YYYY-MM-DD HH:mm:ss.SSS')
    await deleteRolePermissions(roleid, conceptId)

    for (const rolePermission of rolePermissions) {
      await insertRolePermission(roleid, userId, rolePermission, formattedDate)
    }

    await updateRole(name, role.id_code)

    res.status(HttpStatusCode.OK).json({
      message: 'Role updated successfully',
      success: true,
      status: 0
    })
  } catch (error) {
    errorHandler(error, req, res, next)
  }
}

const deleteRolePermissions = async (roleId, conceptId) => {
  try {
    await sequelize.transaction(async t => {
      const sql = 'DELETE garden.role_concept_permissions WHERE id_role =:roleId AND id_concept=:id_concept'

      await sequelize.query(sql,
        {
          type: sequelize.QueryTypes.DELETE,
          replacements: {
            roleId,
            id_concept: conceptId
          },
          plain: true
        }, { transaction: t })
    })
  } catch (error) {
    throw new Error(error)
  }
}

const insertRolePermission = async (roleId, userId, rolePermission, formattedDate) => {
  try {
    await sequelize.transaction(async t => {
      const sql = `INSERT INTO garden.role_concept_permissions (id_role,id_reference, id_concept, id_user_creator, id_user_modifier, is_active, createdAt)
                VALUES (:roleId,:id_reference,:id_concept,:userId,:userId,1,GETDATE())`

      await sequelize.query(sql,
        {
          type: sequelize.QueryTypes.INSERT,
          replacements: {
            roleId,
            id_reference: rolePermission.id_code,
            id_concept: rolePermission.id_concept,
            userId,
            date: formattedDate
          },
          plain: true
        }, { transaction: t })
    })
  } catch (error) {
    throw new Error(error)
  }
}

const postRoles = async (req, res, next) => {
  const data = req.body
  const permissions = data.roles || []
  const name = data.name || false
  const userId = data.user_id || false

  if (!name.length && !userId) {
    return res.status(HttpStatusCode.BAD_REQUEST).json({
      message: 'Role no found',
      status: 1,
      success: false
    })
  }

  try {
    const currentDate = new Date()
    const formattedDate = moment(currentDate).format('YYYY-MM-DD HH:mm:ss.SSS')
    const roleid = await createRole(name, formattedDate)

    for (const rolePermission of permissions) {
      await insertRolePermission(roleid, userId, rolePermission, formattedDate)
    }

    res.status(HttpStatusCode.OK).json({
      message: 'Role created successfully',
      success: true,
      status: 0
    })
  } catch (error) {
    errorHandler(error, req, res, next)
  }
}

const createRole = async (name, date) => {
  try {
    const result = await sequelize.transaction(async t => {
      const sql = `INSERT INTO garden.roles (ds_name, is_active, createdAt) 
                  OUTPUT INSERTED.id_code
                  VALUES (:name, 1, :date)`

      const [createdRole] = await sequelize.query(sql,
        {
          type: sequelize.QueryTypes.INSERT,
          replacements: {
            name,
            date
          },
          transaction: t
        })

      const roleId = createdRole[0].id_code
      return roleId
    })

    return result
  } catch (error) {
    throw new Error(error)
  }
}

const updateRole = async (name, id) => {
  try {
    const result = await sequelize.transaction(async t => {
      const sql = 'UPDATE garden.roles SET ds_name =:name , updatedAt = GETDATE() where id_code =:id'

      await sequelize.query(sql,
        {
          type: sequelize.QueryTypes.INSERT,
          replacements: {
            name,
            id
          },
          transaction: t
        })
    })

    return result
  } catch (error) {
    throw new Error(error)
  }
}

export {
  getUsers,
  getUserRoles,
  getRoles,
  getPermissions,
  getPermissionsByrole,
  postUser,
  postRolePermission,
  postRoles,
  getUnappUsers,
  getPasswords,
  createUser,
  getLocations,
  addLocation,
  whatToStudy,
  whatToStudyUpdate,
  getUserFirstStage
}
