import {
  Users, UserRoles, Roles, Location, Password, WhatToStudy,
  Area_Carrera,
  Area_Interes,
  Maestra_Carreras,
  Segunda_Alternativa,
  PuntajesUsuario,
  Info_Carreras,
  Simulaciones,
  InteresesUsuario,
  InteresPersonal,
  InteresAcademico,
  Info_Instituciones,
  PuntajesHistoricos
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
import { Op, Sequelize, col } from 'sequelize'
// const moment = require('moment')
import moment from 'moment'
import bcrypt from 'bcryptjs';


const dict = { á: 'a', Á: 'A', é: 'e', É: 'E', ó: 'o', Ó: 'O', í: 'i', Í: 'I', ñ: 'n', Ñ: 'N', ü: 'u' }
const JwtSecret = 'UnappKey2024'

const ITEMS_PER_PAGE = 5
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


const createUser = async (req, res) => {
  const { nombre, apellido, email, telefono, fecha_nacimiento, genero, pass, pass2 } = req.body;
  try {
    // //Encriptar contraseñas
    // const hashedPassword = await bcrypt.hash(pass, 10);
    // const hashedPassword2 = await bcrypt.hash(pass2, 10);
    if(!nombre || !apellido || !email || !telefono || !fecha_nacimiento || !genero  || !pass || !pass2){
      return res.status(HttpStatusCode.BAD_REQUEST).json({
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
    errorHandler(error, req, res)
}
}

const editUser = async (req , res) => {
  const {actualEmail} = req.params;
  const { nombre, apellido, email, telefono, fecha_nacimiento, genero, nombre_ciudad } = req.body;

  try {
     if(!nombre || !apellido || !email || !telefono || !fecha_nacimiento || !genero || !nombre_ciudad ){
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        message: 'Todos los datos son obligatorios',
        success: false
      })
    }
    const user = await findUserByEmail(actualEmail)
    if(!user){
       return res.status(HttpStatusCode.BAD_REQUEST).json({
        message: 'Usuario no encontrado',
        success: false
       })
    }
    const updatedUser = await findUserByEmail(email)
    if(updatedUser){
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        message: 'Correo electronico ya esta registrado',
        success: false
       })
    }

    const ciudad = await Location.findOne({
     where: { nombre_ciudad },
    });

    if (!ciudad) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        message: 'La ciudad no está registrada',
        success: false
      });
    }
    const nuevoUsuario = await Users.update({
      nombre,
      apellido,
      email,
      telefono,
      fecha_nacimiento,
      genero,
      id_region: ciudad.id_region,
      id_ciudad: ciudad.id_ciudad,
    },{
      where:{id_usuario:user.id_usuario}
    });

      res.status(HttpStatusCode.OK).json(
      { mensaje: 'Usuario actualizado exitosamente',
        data:nuevoUsuario 
      });

  } catch (error) {
    errorHandler(error, req, res)
  }
}

const addLocation = async (req, res) => {
  const { email } = req.params;
  const {nombre_ciudad} = req.body;

  try{
    if(!nombre_ciudad){
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        message: 'El Campo nombre_ciudad es obligatorio',
        success: false
      })
    }
    const user = await findUserByEmail(email)

    if (!user) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({ 
        success: false,
        message: "Usuario no encontrado" 
      });
    }

     const ciudad = await Location.findOne({
     where: { nombre_ciudad },
    });

    if (!ciudad) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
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
    errorHandler(error, req, res)

  }
}

const whatToStudy = async (req, res) => { 

  const { email } = req.params;
  const {sabes_estudiar} = req.body;

  try {
    const user = await findUserByEmail(email)

    if(!user){
      return res.status(HttpStatusCode.BAD_REQUEST).json({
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
      return res.status(HttpStatusCode.OK).json({ 
        success: true,
        message: "Usuario sabe que estudiar creado",
      });
    } 
    await whatToStudy.update({
      sabes_estudiar: sabes_estudiar
    });
    res.status(HttpStatusCode.OK).json({ 
      success: true,
      message: "Sabe que estudiar actualizado",
    });
    
  } catch (error) {
    errorHandler(error, req, res)
  }
}

const findUserByEmail = async (email) => {
  return await Users.findOne({where: {email}})
}
const findCareer = async (id_carrera, id_area_carrera) => {
  return await Maestra_Carreras.findOne({where: {id_carrera, id_area_carrera} })
}
const interestArea = async (id_usuario, id_carrera, id_area_carrera) => {
  return await Area_Interes.findOne({where: {id_usuario, id_carrera, id_area_carrera} })
}

const academicPreferences = async (req, res) => {
  const { email } = req.params;
  const {
    region_preferencia,
    id_tipo_institucion,
    id_area_carrera,
    id_carrera,
    second_choice,
    id_area_carrera2,
    id_carrera2,
  } = req.body;

  try {
    if (!region_preferencia || !id_tipo_institucion || !id_area_carrera || !id_carrera) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "Los campos id_carrera, id_area_carrera, region_preferencia y tipo_institucion son obligatorios",
      });
    }

    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "Usuario no encontrado",
      });
    }

    const region = await Location.findOne({ where: { nombre_region: region_preferencia } });
    if (!region) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "Región no encontrada",
      });
    }

    const tipo_institucion = await Maestra_Carreras.findOne({
      where: { id_tipo_institucion },
    });
    if (!tipo_institucion) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "Tipo de institución no encontrada",
      });
    }

    const carrera1 = await findCareer(id_carrera, id_area_carrera);
    if (!carrera1) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "Carrera principal no encontrada",
      });
    }

    const areas_interes_existentes = await Area_Interes.findAll({
      where: { id_usuario: user.id_usuario },
      order: [["id", "ASC"]],
    });

    // Actualiza o crea la primera área de interés
    if (areas_interes_existentes[0]) {
      await areas_interes_existentes[0].update({
        id_carrera: carrera1.id_carrera,
        id_area_carrera: carrera1.id_area_carrera,
      });
    } else {
      await Area_Interes.create({
        id_usuario: user.id_usuario,
        id_carrera: carrera1.id_carrera,
        id_area_carrera: carrera1.id_area_carrera,
      });
    }

    await user.update({
      id_region_preferencia: region.id_region,
      id_tipo_institucion: id_tipo_institucion,
    });

    if (Number(second_choice) === 0) {
      await Segunda_Alternativa.upsert({
        id_usuario: user.id_usuario,
        segunda_alternativa: 0,
      });

      // Si había una segunda opción antes, la borramos
      if (areas_interes_existentes[1]) {
        await areas_interes_existentes[1].destroy();
      }

      return res.status(HttpStatusCode.OK).json({
        success: true,
        message: "Usuario no tiene segunda alternativa",
      });
    }

    // Validación de segunda opción
    if (!id_area_carrera2 || !id_carrera2) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "Los campos id_carrera e id_area_carrera de la segunda alternativa son obligatorios",
      });
    }

    const carrera2 = await findCareer(id_carrera2, id_area_carrera2);
    if (!carrera2) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "Carrera secundaria no encontrada",
      });
    }

    // Actualiza o crea la segunda área de interés
    if (areas_interes_existentes[1]) {
      await areas_interes_existentes[1].update({
        id_carrera: carrera2.id_carrera,
        id_area_carrera: carrera2.id_area_carrera,
      });
    } else {
      await Area_Interes.create({
        id_usuario: user.id_usuario,
        id_carrera: carrera2.id_carrera,
        id_area_carrera: carrera2.id_area_carrera,
      });
    }

    await Segunda_Alternativa.upsert({
      id_usuario: user.id_usuario,
      segunda_alternativa: 1,
    });

    res.status(HttpStatusCode.OK).json({
      success: true,
      message: "Área(s) de interés guardada(s)",
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const userScores = async (req, res ) => {
  const {email} = req.params;
  const {mat, mat2, leng, ciencias, historia, ranking, nem} = req.body
  try {
    const user = await Users.findOne({
      where: {email:email}
    })
    if(!user){
      return res.status(HttpStatusCode.BAD_REQUEST).json({ 
        success: false,
        message: 'Usuario no encontrado '
      }); 
    }
    
    if(!mat|| !mat2 || !leng|| !ciencias|| !historia|| !ranking|| !nem){
      return res.status(HttpStatusCode.BAD_REQUEST).json({ 
        success: true,
        message: "Todos los campos de puntaje son obligatorios"
      });
    }

    if ([mat, mat2,  leng, ciencias, historia, ranking, nem].some(v => v < 350 || v > 1000)) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({ 
        success: false,
        message: 'Los puntajes no pueden ser menores que 350 o mayores que 1000 '
      }); 
    }

    const newScores = await PuntajesUsuario.create({
      id_usuario: user.id_usuario,
      matematica1: mat,
      matematica2: mat2,
      lenguaje: leng,
      ciencias: ciencias,
      historia: historia,
      ranking: ranking,
      nem: nem
    })

    res.status(HttpStatusCode.OK).json({ 
      success: true,
      message: "Puntajes registrados con exito",
      data: newScores  
    });

  } catch (error) {
    errorHandler(error, req, res)  
  }
}

const calculateScore = async (req, res) => {
  const { email } = req.params;
  const page = parseInt(req.query.page) || DEFAULT_PAGE;
  const perPage = req.query.per_page ? parseInt(req.query.per_page) : ITEMS_PER_PAGE;

  try {
    const user = await findUserByEmail(email);
    if (!user) {
      console.error('Usuario no encontrado', { email });
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: 'Usuario no encontrado'
      });
    }

    const userScores = await PuntajesUsuario.findOne({
      where: { id_usuario: user.id_usuario },
      attributes: ["id_usuario", "nem", "ranking", "lenguaje", "matematica1", "matematica2", "ciencias", "historia"]
    });

    if (!userScores) {
      console.error('El usuario no tiene puntajes registrados', { userId: user.id_usuario });
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: 'El usuario no tiene puntajes registrados'
      });
    }

    const interestCareers = await Area_Interes.findAll({
      where: { id_usuario: user.id_usuario }
    });

    if (!interestCareers || interestCareers.length === 0) {
      console.error('El usuario no tiene intereses registrados', { userId: user.id_usuario });

    return res.status(HttpStatusCode.OK).json({
      success: true,
      data: interestCareers,
    });
    }
    const carreras = []

    for(let i = 0; i < interestCareers.length; i++) {
     const masterCareer = await Maestra_Carreras.findAll({
        where: {
          id_carrera: interestCareers[i].id_carrera,
          region_sede_id: user.id_region_preferencia,
          id_tipo_institucion: user.id_tipo_institucion
        },
      });
      for (let j = 0; j < masterCareer.length; j++) {
        const infoCarrera = await Info_Carreras.findOne({
          where: { id_carrera: masterCareer[j].id_carrera , id_tipo_institucion: masterCareer[j].id_tipo_institucion, comuna_sede: masterCareer[j].comuna_sede },
        });
        console.log('Procesando carrera:', masterCareer[j].nombre_carrera , ' ID:', masterCareer[j].id_carrera, 'nombre_institucion', masterCareer[j].nombre_institucion, ' Tipo Institución:', masterCareer[j].id_tipo_institucion, ' Comuna Sede:', masterCareer[j].comuna_sede);
        if (!infoCarrera) {
          console.error('Información de carrera no encontrada', { id_carrera: masterCareer[j].id_carrera });
          continue;
        }
        const institution = await Info_Instituciones.findOne({
          where: { id_institucion: masterCareer[j].id_institucion },
          attributes: ['url_logo', 'url_portada', 'url_web']
        });
        if (!institution) {
          console.error('Institución no encontrada', { id_institucion: masterCareer[j].id_institucion });
          continue;
        }
        const puntaje =
            (userScores.ranking || 0) * (infoCarrera.req_ranking || 0) +
            (userScores.nem || 0) * (infoCarrera.req_nem || 0) +
            (userScores.lenguaje || 0) * (infoCarrera.req_lenguaje || 0) +
            (userScores.matematica1 || 0) * (infoCarrera.req_matematica1 || 0) +
            (userScores.matematica2 || 0) * (infoCarrera.req_matematica2 || 0) +
            (userScores.ciencias || 0) * (infoCarrera.req_ciencias || 0) +
            (userScores.historia || 0) * (infoCarrera.req_historia || 0);

          let porcentajeAceptacion = Math.trunc((puntaje / infoCarrera.ultimo_matriculado) * 100);
          let cumple = 'no cumple';

          if (puntaje >= infoCarrera.ultimo_matriculado) {
            porcentajeAceptacion = 100;
            cumple = 'cumple';
          }

          await Simulaciones.create({
            id_usuario: user.id_usuario,
            id_carrera: infoCarrera.id_carrera,
            id_institucion: infoCarrera.id_institucion,
            region_sede_id: infoCarrera.region_sede_id,
            fecha_simulacion: moment().format('YYYY-MM-DD'),
            nombre_carrera: masterCareer[j].nombre_carrera,
          });

          console.log('Simulación creada para el usuario:', user.email, ' con puntaje:', puntaje);
        carreras.push({
          id_carrera: masterCareer[j].id_carrera,
          id_institucion: masterCareer[j].id_institucion,
          nombreCarrera: masterCareer[j].nombre_carrera,
          sede: masterCareer[j].comuna_sede,
          region_sede: masterCareer[j].region_sede,
          semestres: infoCarrera.duracion_carrera_semestres,
          nombreInstitucion: masterCareer[j].nombre_institucion,
          porcentajeAceptacion,
          puntajeSimulacion: Math.trunc(puntaje),
          arancel: infoCarrera.valor_arancel,
          ultimo_matriculado: infoCarrera.ultimo_matriculado,
          porcFaltante: 100 - porcentajeAceptacion,
          modalidad: infoCarrera.modalidad,
          institucion_acreditada: infoCarrera.institucion_acreditada,
          carrera_acreditada: infoCarrera.carrera_acreditada,
          logo_institucion: institution.url_logo,
          portad_institucion: institution.url_portada,
          url_institucion: institution.url_web,
          cumple,
          pond_min_postulacion: infoCarrera.pond_min_postulacion,
          vac_1er: infoCarrera.vac_1er,

        });
      }
    }


       res.status(HttpStatusCode.OK).json({ 
        success: true,
        message: "Puntajes historicos obtenidos con exito",
        data: carreras  
      });
      
  } catch (error) {
    console.error('Error en calculateScore:', error);
    errorHandler(error, req, res);
  }
};
// const puntaje =
//             (userScores.ranking || 0) * (career.req_ranking || 0) +
//             (userScores.nem || 0) * (career.req_nem || 0) +
//             (userScores.lenguaje || 0) * (career.req_lenguaje || 0) +
//             (userScores.matematica1 || 0) * (career.req_matematica1 || 0) +
//             (userScores.matematica2 || 0) * (career.req_matematica2 || 0) +
//             (userScores.ciencias || 0) * (career.req_ciencias || 0) +
//             (userScores.historia || 0) * (career.req_historia || 0);

//           let porcentajeAceptacion = Math.trunc((puntaje / career.ultimo_matriculado) * 100);
//           let cumple = 'no cumple';

//           if (puntaje >= career.ultimo_matriculado) {
//             porcentajeAceptacion = 100;
//             cumple = 'cumple';
//           }

//  simulaciones.push({
//             id_carrera: career.id_carrera,
//             id_institucion: career.id_institucion,
//             nombreCarrera: masterCareer.nombre_carrera,
//             sede: masterCareer.comuna_sede,
//             semestres: career.duracion_carrera_semestres,
//             nombreInstitucion: career.nombre_institucion,
//             porcentajeAceptacion,
//             puntajeSimulacion: Math.trunc(puntaje),
//             arancel: career.valor_arancel,
//             ultimo_matriculado: career.ultimo_matriculado,
//             porcFaltante: 100 - porcentajeAceptacion,
//             modalidad: career.modalidad,
//             institucion_acreditada: career.institucion_acreditada,
//             carrera_acreditada: career.carrera_acreditada,
//             logo_institucion: institution.url_logo,
//             portad_institucion: institution.url_portada,
//             url_institucion: institution.url_web,
//             cumple
//           });

export const getPuntajeHistorico = async (req, res) => {
  const { id_carrera, id_institucion, comuna_sede } = req.params;

  try {
    const puntajeHistorico = await PuntajesHistoricos.findOne({
      where: { id_carrera, id_institucion, comuna_sede },
    });

    if (!puntajeHistorico) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: 'Puntaje historico no encontrado'
      });
    }

    res.status(HttpStatusCode.OK).json({ 
      success: true,
      message: "Puntajes historicos obtenidos con exito",
      data: puntajeHistorico  
    });

  } catch (error) {
    errorHandler(error, req, res);
  }
}

const getScores = async (req, res) => {
  const {email} = req.params

  try {

    const user = await findUserByEmail(email)
    if(!user){
      return res.status(HttpStatusCode.BAD_REQUEST).json({ 
        success: false,
        message: 'Usuario no encontrado '
      }); 
    }
    const userScores = await PuntajesUsuario.findOne({
      where: {id_usuario: user.id_usuario},
      attributes: ["nem", "ranking","lenguaje", "matematica1", "matematica2", "ciencias", "historia" ]})

    if(!userScores){
      return res.status(HttpStatusCode.BAD_REQUEST).json({ 
        success: false,
        message: 'El usuario no tiene puntajes registrados'
      }); 
    }
    res.status(HttpStatusCode.OK).json({ 
      success: true,
      data: userScores
    })
    
  } catch (error) {
    errorHandler(error, req, res)
  }
}

const changeScores = async ( req , res) => {

  const {email} = req.params;
  const {matematica1, matematica2, lenguaje, ciencias, historia, ranking, nem} = req.body
  try {
    const user = await Users.findOne({
      where: {email:email}
    })
    if(!user){
      return res.status(HttpStatusCode.BAD_REQUEST).json({ 
        success: false,
        message: 'Usuario no encontrado '
      }); 
    }
    
    if(!matematica1|| !matematica2 || !lenguaje|| !ciencias|| !historia|| !ranking|| !nem){
      return res.status(HttpStatusCode.BAD_REQUEST).json({ 
        success: false,
        message: "Todos los campos de puntaje son obligatorios"
      });
    }

    if ([matematica1, matematica2,  lenguaje, ciencias, historia, ranking, nem].some(v => v < 350 || v > 1000)) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({ 
        success: false,
        message: 'Los puntajes no pueden ser menores que 350 o mayores que 1000 '
      }); 
    }

    const newScores = await PuntajesUsuario.update({
      id_usuario: user.id_usuario,
      matematica1: matematica1,
      matematica2: matematica2,
      lenguaje: lenguaje,
      ciencias: ciencias,
      historia: historia,
      ranking: ranking,
      nem: nem
    }, {
      where:{id_usuario:user.id_usuario}
    }
  )
    res.status(HttpStatusCode.OK).json({ 
      success: true,
      message: "Puntajes actualizados con exito",
    });
  } catch (error) {
    errorHandler(error, req, res)
  }

}

const getUserProfileData = async (req,res) => {
  const {email} = req.params

  try {
    const user = await Users.findOne({
      where: {email: email},
      attributes:["nombre", "apellido", "email", "telefono", "fecha_nacimiento", "genero", "id_ciudad", "id_region"]
    })
    if(!user){
      return res.status(HttpStatusCode.BAD_REQUEST).json({ 
        success: false,
        message: 'Usuario no encontrado '
      }); 
    }
    const location = await Location.findOne({
      where: {id_ciudad: user.id_ciudad}
    })
    if(!location){
      return res.status(HttpStatusCode.BAD_REQUEST).json({ 
        success: false,
        message: 'Usuario no tiene información de ubicacion '
      }); 
    }
    
    const userData = {
      names: user.nombre ,
      lastNames: user.apellido,
      email: user.email,
      phone: user.telefono,
      birthDate: user.fecha_nacimiento,
      genre: user.genero,
      city: location.nombre_ciudad,
      region: location.nombre_region
    }

    res.status(HttpStatusCode.OK).json({ 
      success: true,
      data: userData
    })
    
  } catch (error) {
    errorHandler(error, req, res)
  }
}

const getInterestAreas = async (req,res) => {

  try {
    const areas = await Area_Carrera.findAll()

    res.status(HttpStatusCode.OK).json({ 
      success: true,
      data: areas
    })

    
  } catch (error) {
    errorHandler(error, req, res)
  }
}

const getCareers = async (req, res) => {
  const { id_area_carrera, id_tipo_institucion } = req.query;
  try {
    // Validate id_tipo_institucion
    const tipoInstitucion = Number(id_tipo_institucion);
    if (![1, 2, 3].includes(tipoInstitucion)) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: 'El tipo de institución debe ser 1 (Universidad), 2 (Instituto) o 3 (CFT)'
      });
    }

    const where = {
      id_tipo_institucion: tipoInstitucion
    };
    if (id_area_carrera) {
      where.id_area_carrera = id_area_carrera;
    }

    const careers = await Maestra_Carreras.findAll({
      attributes: ['nombre_carrera', 'id_area_carrera', 'id_carrera','id_tipo_institucion'],
      group: ['nombre_carrera', 'id_area_carrera', 'id_carrera','id_tipo_institucion'],
      where
    });

    res.status(HttpStatusCode.OK).json({
      success: true,
      data: careers
    });

  } catch (error) {
    errorHandler(error, req, res);
  }
};

const getUserCareers = async (req, res) => {
  const { email } = req.params;

  try {
    const user = await findUserByEmail(email);
    if (!user) return res.status(HttpStatusCode.BAD_REQUEST).json({ success: false, message: 'Usuario no encontrado' });

    const interests = await Area_Interes.findAll({ where: { id_usuario: user.id_usuario } });
    console.log(interests)
    if (!interests.length) return res.status(HttpStatusCode.BAD_REQUEST).json({ success: false, message: 'El usuario no tiene intereses registrados' });

    const [location, ...careersData] = await Promise.all([
      Location.findOne({ where: { id_region: user.id_region_preferencia } }),
      ...interests.map(async ({ id_area_carrera, id_carrera }) => {
        const [area, carrera] = await Promise.all([
          Area_Carrera.findOne({ where: { id_area_carrera } }),
          Maestra_Carreras.findOne({ where: { id_carrera } }),
        ]);
        return {id_carrera:carrera?.id_carrera, area: area?.nombre_area, nombreCarrera: carrera?.nombre_carrera };
      }),
    ]);

    const institucion = ['Universidad', 'Instituto', 'CFT'][user.id_tipo_institucion - 1];

    const data = {
      region: location?.nombre_region,
      institucion,
      id_tipo_institucion: user.id_tipo_institucion,
      ...careersData[0],
      ...(careersData[1] && { area2: careersData[1].area, nombreCarrera2: careersData[1].nombreCarrera }),
    };

    res.status(HttpStatusCode.OK).json({ success: true, data });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const getSimulations = async (req , res) => {

  const {email} = req.params;

  try {

    const user = await findUserByEmail(email);
    if (!user) return res.status(HttpStatusCode.BAD_REQUEST).json({ success: false, message: 'Usuario no encontrado' });

    const simulations = await Simulaciones.findAll({
      where: {id_usuario : user.id_usuario}
    })
    if (!simulations) return res.status(HttpStatusCode.BAD_REQUEST).json({ success: false, message: 'Usuario no tiene simulaciones registradas' });

    res.status(HttpStatusCode.OK).json({ success: true, simulations });
    
  } catch (error) {
    errorHandler(error, req, res)
  }
}

const getInterests = async (req , res) => {

  try {
    const interesesPersonales = await InteresPersonal.findAll()
    const interesesAcademicos = await InteresAcademico.findAll()

    res.status(HttpStatusCode.OK).json({ 
      success: true,
      data: {interesesPersonales, interesesAcademicos}
    })

    
  } catch (error) {
    errorHandler(error, req, res)
  }
}

const setInterests = async (req, res) => {
  const {email} = req.params;
  const {ip1, ip2, ip3, ip4, ia1, ia2, ia3,ia4} = req.body;
  const ips = [ip1, ip2, ip3, ip4]
  const ias = [ia1, ia2, ia3,ia4]

  const ipUniques = new Set(ips).size === ips.length;
  const iaUniques = new Set(ias).size === ias.length;

  try {
    const user = await findUserByEmail(email);
    if (!user) return res.status(HttpStatusCode.BAD_REQUEST).json({ success: false, message: 'Usuario no encontrado' });

    const interesUser = await InteresesUsuario.findOne({
      where: {id_usuario : user.id_usuario}
    })
    if (interesUser) return res.status(HttpStatusCode.BAD_REQUEST).json({ success: false, message: 'Usuario ya tiene sus intereses registrados' });

    
    const interestPers = await InteresPersonal.findAll({
      where: {
        id_interes_personal: {
          [Op.in]: ips 
        }
      }
    });
    if(interestPers.length < ips.length) return res.status(HttpStatusCode.BAD_REQUEST).json({ success: false, message: 'Uno o mas Intereses Personales no fueron encontrados o estan duplicados' });

    const interestAcad = await InteresAcademico.findAll({
      where: {
        id_interes_academico: {
          [Op.in]: ias 
        }
      }
    })
    if(interestAcad.length < ias.length) return res.status(HttpStatusCode.BAD_REQUEST).json({ success: false, message: 'Uno o mas Intereses Academicos no fueron encontrados o estan duplicados' });

    const newInterest = await InteresesUsuario.create({
      id_usuario: user.id_usuario,
      ip_1: ip1,
      ip_2: ip2,
      ip_3: ip3,
      ip_4: ip4,
      ia_1: ia1,
      ia_2: ia2,
      ia_3: ia3,
      ia_4: ia4,
    })
    res.status(HttpStatusCode.OK).json({ success: true, newInterest });

    
  } catch (error) {
    errorHandler(error, req, res)
  }
}

const getHomeCareers = async (req, res) => {

  const {email}= req.params

  try {

    const user = await findUserByEmail(email);
    if (!user) return res.status(HttpStatusCode.BAD_REQUEST).json({ success: false, message: 'Usuario no encontrado' });
    
    const interestCareer = await Area_Interes.findAll({
      where: {id_usuario: user.id_usuario}})
      if(!interestCareer){
        return res.status(HttpStatusCode.BAD_REQUEST).json({ 
          success: false,
          message: 'El usuario no tiene intereses registrados'
        }); 
      }
   
      const simulaciones = []
      for ( let i = 0; i < interestCareer.length; i++){
        const masterCareer = await Maestra_Carreras.findAll({
          where:{id_carrera: interestCareer[i].id_carrera, region_sede_id: user.id_region_preferencia, id_tipo_institucion: user.id_tipo_institucion}
        })
        if(!masterCareer){
          return res.status(HttpStatusCode.BAD_REQUEST).json({ 
            success: false,
            message: 'Carrera no encontrada'
          }); 
        }  
        for(let mc = 0; mc < masterCareer.length; mc++){
          const infoCareer = await Info_Carreras.findAll({
            where: {id_carrera: masterCareer[mc].id_carrera, region_sede: masterCareer[mc].region_sede}
          })
           const infoInstitution = await Info_Instituciones.findOne({
              where: {id_institucion: infoCareer[mc].id_institucion }
            })

            if(!infoInstitution || infoInstitution.length == 0){
                return res.status(HttpStatusCode.BAD_REQUEST).json({ 
                  success: false,
                  message: 'Institucion no encontrada'
                }); 
              }  
        console.log(infoCareer.length)
          if(!infoCareer || infoCareer.length == 0){
            continue
          }
            simulaciones.push({ 
              nombreCarrera: masterCareer[mc].nombre_carrera,
              sede: masterCareer[mc].comuna_sede,
              semestres: infoCareer[mc].duracion_carrera_semestres,
              nombreInstitucion: infoCareer[mc].nombre_institucion,
              porcentajeAceptacion: 100,
              puntajeSimulacion:100,
              arancel: infoCareer[mc].valor_arancel,
              ultimo_matriculado:infoCareer[mc].ultimo_matriculado, 
              porcFaltante: 100,
              modalidad: infoCareer[mc].modalidad,
              institucion_acreditada: infoCareer[mc].institucion_acreditada,
              carrera_acreditada: infoCareer[mc].carrera_acreditada,
              logo_institucion: infoInstitution.url_logo,
              portad_institucion: infoInstitution.url_portada,
              url_institucion: infoInstitution.url_web,
            });
        }
        }

        res.status(HttpStatusCode.OK).json({
          message: 'Fetched User Careers successfully.',
          simulaciones,
        })
  } catch (error) {
    errorHandler(error, req, res)
  }
}

const login = async (req,res) => {
  const {email, pass} = req.body

  try {
    console.log(email)
    if(!email || !pass){
      return res.status(HttpStatusCode.BAD_REQUEST).json({ 
        success: false,
        message: 'Debe ingresar un correo y contraseña validos'
      }); 
    }
    const user = await findUserByEmail(email)
    if(!user){
      return res.status(HttpStatusCode.UNAUTHORIZED).json({ 
        success: false,
        message: 'El usuario o contraseña son incorrectos'
      }); 
    }
    const password = await Password.findOne({
      where: {id_usuario : user.id_usuario}
    })
    if(password.pass != pass){
      return res.status(HttpStatusCode.UNAUTHORIZED).json({ 
            success: false,
            message: 'El usuario o contraseña son incorrectos'
          }); 
    }
    res.status(HttpStatusCode.OK).json({ 
      success: true,
      message: 'Inicio de sesion exitoso'
    }); 

  } catch (error) {
    errorHandler(error, req, res)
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
  getPasswords,
  createUser,
  getLocations,
  addLocation,
  whatToStudy,
  getUserFirstStage,
  academicPreferences,
  userScores,
  calculateScore,
  getScores,
  getUserProfileData,
  getCareers,
  getUserCareers,
  getSimulations,
  setInterests,
  getHomeCareers,
  getInterestAreas,
  login,
  changeScores,
  getInterests,
  editUser
}
