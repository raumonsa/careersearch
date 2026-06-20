import {
  Users,
  UserRoles,
  Roles,
  Location,
  Password,
  WhatToStudy,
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
  PuntajesHistoricos,
  News,
  Becas,
  Segmentacion,
  UsuariosNoSaben,
} from "../../models/users/users.js";
import { generateCareerNarratives } from "../../services/llm.js";
import { Features, Permission } from "../../models/users/feature.js";
import { Concepts, RoleConceptPermisions } from "../../models/users/concept.js";
import HttpStatusCode from "../../util/http-status-code.js";
import { errorHandler } from "../../util/error-handler.js";
// import jwt from 'jsonwebtoken'
import { sequelize } from "../../util/database.js";
import { Op, Sequelize, where } from "sequelize";
// const moment = require('moment')
import { sendPasswordResetEmail } from "../../util/mailer-send.js";
import { Metricas } from "../../models/users/feedback.js";

// const dict = { á: 'a', Á: 'A', é: 'e', É: 'E', ó: 'o', Ó: 'O', í: 'i', Í: 'I', ñ: 'n', Ñ: 'N', ü: 'u' }
// const JwtSecret = 'UnappKey2024'

const ITEMS_PER_PAGE = 5;
const DEFAULT_PAGE = 1;
const CURRENT_TIMESTAMP = Sequelize.literal("GETDATE()");

const getUser = async (req, res, next) => {
  const { email } = req.params;
  try {
    console.log(`Buscando usuario con email: ${email}`);
    const user = await findUserByEmail(email);

    if (!user) {
      return res.status(HttpStatusCode.NOT_FOUND).json({
        message: "Usuario no encontrado",
        success: false,
      });
    }
    console.log(`Usuario encontrado: `, user);
    res.status(HttpStatusCode.OK).json({
      message: "Fetched User successfully.",
      data: user,
    });
  } catch (error) {
    errorHandler(error, req, res, next);
  }
};
      

const getUsers = async (req, res, next) => {
  const page = parseInt(req.query.page) || DEFAULT_PAGE;
  const perPage = req.query.per_page
    ? parseInt(req.query.per_page)
    : ITEMS_PER_PAGE;

  try {
    const include = [
      {
        model: UserRoles,
        required: false,
        where: {
          is_active: 1,
        },
        attributes: ["id_user"],
        include: [
          {
            model: Roles,
            attributes: ["ds_name"],
            include: [
              {
                model: RoleConceptPermisions,
                required: false,
                distinct: true,
                attributes: ["id_reference"],
                where: {
                  is_active: 1,
                },
                include: [
                  {
                    model: Permission,
                    attributes: ["id_code", "ds_permissions", "ds_url"],
                    include: [
                      {
                        model: Features,
                        attributes: ["id_code", "ds_name"],
                      },
                    ],
                  },
                  {
                    model: Concepts,
                    attributes: ["id_code"],
                    where: {
                      // id_code: 2,
                      is_active: 1,
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
    ];
    const { count, rows } = await Users.findAndCountAll({
      include,
      distinct: true,
      limit: perPage,
      offset: (page - 1) * perPage,
    });

    res.status(HttpStatusCode.OK).json({
      message: "Fetched Users successfully.",
      results: rows,
      next: perPage * page < count && perPage > 0 ? page + 1 : null,
      previous: page > 1 ? page - 1 : null,
      count,
    });
  } catch (error) {
    errorHandler(error, req, res, next);
  }
};

const getUserFirstStage = async (req, res, next) => {
  const { email } = req.params;

  try {
    const user = await Users.findOne({
      where: { email: email },
      attributes: [
        "id_usuario",
        "nombre",
        "apellido",
        "email",
        "telefono",
        "fecha_nacimiento",
        "genero",
      ],
    });

    if (!user) {
      return res.status(HttpStatusCode.NOT_FOUND).json({
        message: "Usuario no encontrado",
        success: false,
      });
    }
    const pass = await Password.findOne({
      where: { id_usuario: user.id_usuario },
      attributes: ["pass", "pass2"],
    });

    res.status(HttpStatusCode.OK).json({
      message: "Fetched User successfully.",
      data: { user, pass },
    });
  } catch (error) {
    errorHandler(error, req, res, next);
  }
};

const getPasswords = async (req, res, next) => {
  const page = parseInt(req.query.page) || DEFAULT_PAGE;
  const perPage = req.query.per_page
    ? parseInt(req.query.per_page)
    : ITEMS_PER_PAGE;

  try {
    const include = [
      {
        model: Users,
        attributes: ["id_usuario"],
      },
    ];
    const { count, rows } = await Password.findAndCountAll({
      include,
      distinct: true,
      limit: perPage,
      offset: (page - 1) * perPage,
    });

    res.status(HttpStatusCode.OK).json({
      message: "Fetched Passwords successfully.",
      results: rows,
      next: perPage * page < count && perPage > 0 ? page + 1 : null,
      previous: page > 1 ? page - 1 : null,
      count,
    });
  } catch (error) {
    errorHandler(error, req, res, next);
  }
};

const changePassword = async (req, res) => {
  const { email } = req.params;
  const { pass, newPass, newPass2 } = req.body;
  try {
    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        message: "Usuario no encontrado",
        success: false,
      });
    }
    const passwordRecord = await Password.findOne({
      where: { id_usuario: user.id_usuario },
    });
    if (!passwordRecord) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        message: "Registro de contraseña no encontrado",
        success: false,
      });
    }
    if (pass !== passwordRecord.pass) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        message: "La contraseña actual es incorrecta",
        success: false,
      });
    }
    if (newPass !== newPass2) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        message: "Las nuevas contraseñas no coinciden",
        success: false,
      });
    }
    await Password.update(
      {
        pass: newPass,
        pass2: newPass2,
      },
      {
        where: { id_usuario: user.id_usuario },
      },
    );
    res.status(HttpStatusCode.OK).json({
      message: "Contraseña actualizada exitosamente",
      success: true,
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const recoverPassword = async (req, res) => {
  const { email } = req.params;
  const { newPass, newPass2 } = req.body;
  try {
    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        message: "Usuario no encontrado",
        success: false,
      });
    }

    if (newPass !== newPass2) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        message: "Las nuevas contraseñas no coinciden",
        success: false,
      });
    }
    await Password.update(
      {
        pass: newPass,
        pass2: newPass2,
      },
      {
        where: { id_usuario: user.id_usuario },
      },
    );
    res.status(HttpStatusCode.OK).json({
      message: "Contraseña actualizada exitosamente",
      success: true,
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const getLocations = async (req, res, next) => {
  try {
    const locations = await Location.findAll();

    res.status(HttpStatusCode.OK).json({
      message: "Fetched Locations successfully.",
      results: locations,
    });
  } catch (error) {
    errorHandler(error, req, res, next);
  }
};

const createUser = async (req, res) => {
  const {
    nombre,
    apellido,
    email,
    telefono,
    fecha_nacimiento,
    genero,
    pass,
    pass2,
  } = req.body;
  try {
    // //Encriptar contraseñas
    // const hashedPassword = await bcrypt.hash(pass, 10);
    // const hashedPassword2 = await bcrypt.hash(pass2, 10);
    if (
      !nombre ||
      !apellido ||
      !email ||
      !telefono ||
      !fecha_nacimiento ||
      !genero ||
      !pass ||
      !pass2
    ) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        message: "Todos los datos son obligatorios",
        success: false,
      });
    }
    if (pass !== pass2) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        message: "Las contraseñas no coinciden",
        success: false,
      });
    }

    const userExist = await findUserByEmail(email);

    if (userExist) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        message: "El email ya está registrado",
        success: false,
      });
    }

    const nuevoUsuario = await Users.create({
      nombre,
      apellido,
      email,
      telefono,
      fecha_nacimiento,
      genero,
      createdAt: Sequelize.literal("GETDATE()"),
    });
    // Crear la contraseña asociada al usuario
    await Password.create({
      id_usuario: nuevoUsuario.id_usuario,
      pass: pass,
      pass2: pass2,
    });

    res.status(HttpStatusCode.OK).json({
      mensaje: "Cuenta creada exitosamente",
      usuario: nuevoUsuario,
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const editUser = async (req, res) => {
  const { actualEmail } = req.params;
  const {
    nombre,
    apellido,
    email,
    telefono,
    fecha_nacimiento,
    genero,
    nombre_ciudad,
  } = req.body;

  try {
    if (
      !nombre ||
      !apellido ||
      !email ||
      !telefono ||
      !fecha_nacimiento ||
      !genero ||
      !nombre_ciudad
    ) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        message: "Todos los datos son obligatorios",
        success: false,
      });
    }
    const user = await findUserByEmail(actualEmail);
    if (!user) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        message: "Usuario no encontrado",
        success: false,
      });
    }

    const ciudad = await Location.findOne({
      where: { nombre_ciudad },
    });

    if (!ciudad) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        message: "La ciudad no está registrada",
        success: false,
      });
    }
    const nuevoUsuario = await Users.update(
      {
        nombre,
        apellido,
        email,
        telefono,
        fecha_nacimiento,
        genero,
        id_region: ciudad.id_region,
        id_ciudad: ciudad.id_ciudad,
        updatedAt: Sequelize.literal("GETDATE()"),
      },
      {
        where: { id_usuario: user.id_usuario },
      },
    );

    res.status(HttpStatusCode.OK).json({
      mensaje: "Usuario actualizado exitosamente",
      data: nuevoUsuario,
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const addLocation = async (req, res) => {
  const { email } = req.params;
  const { nombre_ciudad } = req.body;

  try {
    if (!nombre_ciudad) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        message: "El Campo nombre_ciudad es obligatorio",
        success: false,
      });
    }
    const user = await findUserByEmail(email);

    if (!user) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "Usuario no encontrado",
      });
    }

    const ciudad = await Location.findOne({
      where: { nombre_ciudad },
    });

    if (!ciudad) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        message: "La ciudad no está registrada",
        success: false,
      });
    }

    await user.update({
      id_ciudad: ciudad.id_ciudad,
      id_region: ciudad.id_region,
    });

    res.status(HttpStatusCode.OK).json({
      success: true,
      message: "Usuario actualizado",
      data: user,
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const whatToStudy = async (req, res) => {
  const { email } = req.params;
  const { sabes_estudiar } = req.body;

  try {
    const user = await findUserByEmail(email);

    if (!user) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        message: "Usuario no encontrado",
        success: false,
      });
    }
    const whatToStudy = await WhatToStudy.findOne({
      where: { id_usuario: user.id_usuario },
    });
    if (!whatToStudy) {
      await WhatToStudy.create({
        id_usuario: user.id_usuario,
        sabes_estudiar: sabes_estudiar,
        createdAt: CURRENT_TIMESTAMP,
        updatedAt: CURRENT_TIMESTAMP,
      });
      return res.status(HttpStatusCode.OK).json({
        success: true,
        message: "Usuario sabe que estudiar creado",
      });
    }
    await whatToStudy.update({
      sabes_estudiar: sabes_estudiar,
      updatedAt: CURRENT_TIMESTAMP,
    });
    res.status(HttpStatusCode.OK).json({
      success: true,
      message: "Sabe que estudiar actualizado",
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const findUserByEmail = async (email) => {
  return await Users.findOne({ where: { email } });
};
const findCareer = async (id_carrera) => {
  return await Maestra_Carreras.findOne({
    where: { id_carrera },
  });
};
const interestArea = async (id_usuario, id_carrera, id_area_carrera) => {
  return await Area_Interes.findOne({
    where: { id_usuario, id_carrera, id_area_carrera },
  });
};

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
    if (
      !region_preferencia ||
      !id_tipo_institucion ||
      !id_carrera
    ) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "Falta agregar tu carrera",
      });
    }


    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "Usuario no encontrado",
      });
    }

    const region = await Location.findOne({
      where: { nombre_region: region_preferencia },
    });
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

    const carrera1 = await findCareer(id_carrera);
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
        updatedAt: CURRENT_TIMESTAMP,
      });
    } else {
      await Area_Interes.create({
        id_usuario: user.id_usuario,
        id_carrera: carrera1.id_carrera,
        id_area_carrera: carrera1.id_area_carrera,
        createdAt: CURRENT_TIMESTAMP,
        updatedAt: CURRENT_TIMESTAMP,
      });
    }

    await user.update({
      id_region_preferencia: region.id_region,
      id_tipo_institucion: id_tipo_institucion,
      segunda_region_reco: null,
      tercera_region_reco: null,
    });

    if (Number(second_choice) === 0) {
      const secondChoiceRecord = await Segunda_Alternativa.findOne({
        where: { id_usuario: user.id_usuario },
      });

      if (secondChoiceRecord) {
        await secondChoiceRecord.update({
          segunda_alternativa: 0,
          updatedAt: CURRENT_TIMESTAMP,
        });
      } else {
        await Segunda_Alternativa.create({
          id_usuario: user.id_usuario,
          segunda_alternativa: 0,
          createdAt: CURRENT_TIMESTAMP,
          updatedAt: CURRENT_TIMESTAMP,
        });
      }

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
    if (!id_carrera2) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message:
          "Los campos id_carrera e id_area_carrera de la segunda alternativa son obligatorios",
      });
    }

    const carrera2 = await findCareer(id_carrera2);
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
        updatedAt: CURRENT_TIMESTAMP,
      });
    } else {
      await Area_Interes.create({
        id_usuario: user.id_usuario,
        id_carrera: carrera2.id_carrera,
        id_area_carrera: carrera2.id_area_carrera,
        createdAt: CURRENT_TIMESTAMP,
        updatedAt: CURRENT_TIMESTAMP,
      });
    }

    const secondChoiceRecord = await Segunda_Alternativa.findOne({
      where: { id_usuario: user.id_usuario },
    });

    if (secondChoiceRecord) {
      await secondChoiceRecord.update({
        segunda_alternativa: 1,
        updatedAt: CURRENT_TIMESTAMP,
      });
    } else {
      await Segunda_Alternativa.create({
        id_usuario: user.id_usuario,
        segunda_alternativa: 1,
        createdAt: CURRENT_TIMESTAMP,
        updatedAt: CURRENT_TIMESTAMP,
      });
    }

    res.status(HttpStatusCode.OK).json({
      success: true,
      message: "Área(s) de interés guardada(s)",
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const userScores = async (req, res) => {
  const { email } = req.params;
  const { mat, mat2, leng, ciencias, historia, ranking, nem } = req.body;

  // Helper: parsea y normaliza números; '' | null | undefined => null
  const parseNum = (v) => {
    if (v === undefined || v === null) return null;
    if (typeof v === "string") {
      const t = v.trim();
      if (t === "") return null;
      const n = Number(t);
      return Number.isFinite(n) ? n : NaN;
    }
    const n = Number(v);
    return Number.isFinite(n) ? n : NaN;
  };

  try {
    const user = await Users.findOne({ where: { email } });
    if (!user) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "Usuario no encontrado ",
      });
    }

    // Normalizar entradas
    const vMat = parseNum(mat);
    const vLeng = parseNum(leng);
    const vRank = parseNum(ranking);
    const vNem = parseNum(nem);

    const vMat2 = parseNum(mat2);
    const vCie = parseNum(ciencias);
    const vHis = parseNum(historia);

    // Validar requeridos presentes y numéricos
    if ([vMat, vLeng, vRank, vNem].some((v) => v === null || Number.isNaN(v))) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message:
          "Los campos mat, leng, ranking y nem son obligatorios y deben ser numéricos",
      });
    }

    // Validar rango solo en requeridos
    if (![vMat, vLeng, vRank, vNem].every((v) => v >= 150 && v <= 1000)) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "Los puntajes requeridos deben estar entre 150 y 1000",
      });
    }

    // Validar opcionales solo si vienen con valor
    const optionals = [
      ["mat2", vMat2],
      ["ciencias", vCie],
      ["historia", vHis],
    ];
    const invalidOptional = optionals.find(
      ([_, v]) => v !== null && (Number.isNaN(v) || v < 150 || v > 1000),
    );
    if (invalidOptional) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: `El puntaje de ${invalidOptional[0]} debe estar entre 150 y 1000 cuando se envía`,
      });
    }

    const newScores = await PuntajesUsuario.create({
      id_usuario: user.id_usuario,
      matematica1: vMat,
      matematica2: vMat2 ?? 0,
      lenguaje: vLeng,
      ciencias: vCie ?? 0,
      historia: vHis ?? 0,
      ranking: vRank,
      nem: vNem,
      createdAt: CURRENT_TIMESTAMP,
      updatedAt: CURRENT_TIMESTAMP,
    });

    // No devolver id ni id_usuario
    const respuesta = {
      matematica1: newScores.matematica1,
      matematica2: newScores.matematica2,
      lenguaje: newScores.lenguaje,
      ciencias: newScores.ciencias,
      historia: newScores.historia,
      ranking: newScores.ranking,
      nem: newScores.nem,
    };

    res.status(HttpStatusCode.OK).json({
      success: true,
      message: "Puntajes registrados con exito",
      data: respuesta,
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const calculateScore = async (req, res) => {
  const { email } = req.params;
  const page = parseInt(req.query.page) || DEFAULT_PAGE;
  const perPage = req.query.per_page
    ? parseInt(req.query.per_page)
    : ITEMS_PER_PAGE;

  try {
    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "Usuario no encontrado",
      });
    }

    const userScores = await PuntajesUsuario.findOne({
      where: { id_usuario: user.id_usuario },
      attributes: [
        "id_usuario",
        "nem",
        "ranking",
        "lenguaje",
        "matematica1",
        "matematica2",
        "ciencias",
        "historia",
      ],
    });

    if (!userScores) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "El usuario no tiene puntajes registrados",
      });
    }

    const interestCareers = await Area_Interes.findAll({
      where: { id_usuario: user.id_usuario },
    });

    if (!interestCareers || interestCareers.length === 0) {
      return res.status(HttpStatusCode.OK).json({
        success: true,
        data: interestCareers,
      });
    }
    const carreras = [];

    const regionesFiltro = [user.id_region_preferencia];

    if (user.segunda_region_reco) {
      regionesFiltro.push(Number(user.segunda_region_reco));
    }

    if (user.tercera_region_reco) {
      regionesFiltro.push(Number(user.tercera_region_reco));
    }

    const regionFilter =
      regionesFiltro.length > 1
        ? { [Op.in]: regionesFiltro }
        : user.id_region_preferencia;

      //console.log("Regiones disponibles para filtro:", user.id_region_preferencia, user.segunda_region_reco, user.tercera_region_reco);

      //console.log("Region filter:", regionFilter);

    for (let i = 0; i < interestCareers.length; i++) {
      const masterCareer = await Maestra_Carreras.findAll({
        where: {
          id_carrera: interestCareers[i].id_carrera,
          region_sede_id: regionFilter,
          id_tipo_institucion: user.id_tipo_institucion,
        },
      });
      for (let j = 0; j < masterCareer.length; j++) {
        const infoCarrera = await Info_Carreras.findOne({
          where: {
            id_carrera: masterCareer[j].id_carrera,
            id_tipo_institucion: masterCareer[j].id_tipo_institucion,
            comuna_sede: masterCareer[j].comuna_sede,
            id_institucion: masterCareer[j].id_institucion,
          },
        });
        if (!infoCarrera) {
          continue;
        }
        const institution = await Info_Instituciones.findOne({
          where: { id_institucion: masterCareer[j].id_institucion },
          attributes: ["url_logo", "url_portada", "url_web"],
        });
        if (!institution) {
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

        let porcentajeAceptacion = Math.trunc(
          (puntaje / infoCarrera.ultimo_matriculado) * 100,
        );
        let cumple = "no cumple";

        if (puntaje >= infoCarrera.ultimo_matriculado) {
          porcentajeAceptacion = 100;
          cumple = "cumple";
        }

        const newSimulation = await Simulaciones.create({
          id_usuario: user.id_usuario,
          id_carrera: infoCarrera.id_carrera,
          id_institucion: infoCarrera.id_institucion,
          region_sede_id: masterCareer[j].region_sede_id,
          fecha_simulacion: sequelize.literal("GETDATE()"),
          nombre_carrera: masterCareer[j].nombre_carrera,
          puntaje: Math.trunc(puntaje),
        });

        //console.log(newSimulation);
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
          req_ranking: infoCarrera.req_ranking,
          req_nem: infoCarrera.req_nem,
          req_lenguaje: infoCarrera.req_lenguaje,
          req_matematica1: infoCarrera.req_matematica1,
          req_matematica2: infoCarrera.req_matematica2,
          req_ciencias: infoCarrera.req_ciencias,
          req_historia: infoCarrera.req_historia,
        });
      }
    }

    res.status(HttpStatusCode.OK).json({
      success: true,
      message: "Puntajes historicos obtenidos con exito",
      data: carreras,
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

export const getPuntajeHistorico = async (req, res) => {
  const { id_carrera, id_institucion, comuna_sede } = req.params;

  try {
    const puntajeHistorico = await PuntajesHistoricos.findOne({
      where: { id_carrera, id_institucion, comuna_sede },
    });

    if (!puntajeHistorico) {
      return res.status(HttpStatusCode.NOT_FOUND).json({
        success: false,
        message: "Puntaje historico no encontrado",
      });
    }

    res.status(HttpStatusCode.OK).json({
      success: true,
      message: "Puntajes historicos obtenidos con exito",
      data: puntajeHistorico,
    });
  } catch (error) {
    res.status(HttpStatusCode.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error?.message || "Error al obtener puntajes históricos",
    });
  }
};

const getScores = async (req, res) => {
  const { email } = req.params;

  try {
    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "Usuario no encontrado ",
      });
    }
    const userScores = await PuntajesUsuario.findOne({
      where: { id_usuario: user.id_usuario },
      attributes: [
        "nem",
        "ranking",
        "lenguaje",
        "matematica1",
        "matematica2",
        "ciencias",
        "historia",
      ],
    });

    if (!userScores) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "El usuario no tiene puntajes registrados",
      });
    }
    res.status(HttpStatusCode.OK).json({
      success: true,
      data: userScores,
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const changeScores = async (req, res) => {
  const { email } = req.params;
  const {
    matematica1,
    matematica2,
    lenguaje,
    ciencias,
    historia,
    ranking,
    nem,
  } = req.body;

  // Normalizador: '' | null | undefined => null; números válidos => Number; inválidos => NaN
  const parseNum = (v) => {
    if (v === undefined || v === null) return null;
    if (typeof v === "string") {
      const t = v.trim();
      if (t === "") return null;
      const n = Number(t);
      return Number.isFinite(n) ? n : NaN;
    }
    const n = Number(v);
    return Number.isFinite(n) ? n : NaN;
  };

  try {
    const user = await Users.findOne({ where: { email } });
    if (!user) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "Usuario no encontrado ",
      });
    }

    // Parsear requeridos
    const vMat1 = parseNum(matematica1);
    const vLeng = parseNum(lenguaje);
    const vRank = parseNum(ranking);
    const vNem = parseNum(nem);

    // Parsear opcionales
    const vMat2 = parseNum(matematica2);
    const vCie = parseNum(ciencias);
    const vHis = parseNum(historia);

    // Validar requeridos presentes y numéricos
    if (
      [vMat1, vLeng, vRank, vNem].some((v) => v === null || Number.isNaN(v))
    ) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message:
          "matematica1, lenguaje, ranking y nem son obligatorios y deben ser numéricos",
      });
    }

    // Validar rango de requeridos
    if (![vMat1, vLeng, vRank, vNem].every((v) => v >= 150 && v <= 1000)) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "Los puntajes requeridos deben estar entre 150 y 1000",
      });
    }

    // Validar opcionales solo si vienen
    const optionals = [
      ["matematica2", vMat2],
      ["ciencias", vCie],
      ["historia", vHis],
    ];
    const invalidOptional = optionals.find(
      ([_, v]) => v !== null && (Number.isNaN(v) || v < 150 || v > 1000),
    );
    if (invalidOptional) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: `El puntaje de ${invalidOptional[0]} debe estar entre 150 y 1000 cuando se envía`,
      });
    }

    // Construir payload solo con campos a actualizar
    const updateData = {
      matematica1: vMat1,
      lenguaje: vLeng,
      ranking: vRank,
      nem: vNem,
      matematica2: vMat2 ?? 0,
      ciencias: vCie ?? 0,
      historia: vHis ?? 0,
      updatedAt: CURRENT_TIMESTAMP,
    };
    if (vMat2 !== null) updateData.matematica2 = vMat2;
    if (vCie !== null) updateData.ciencias = vCie;
    if (vHis !== null) updateData.historia = vHis;

    const [affected] = await PuntajesUsuario.update(updateData, {
      where: { id_usuario: user.id_usuario },
    });

    if (affected === 0) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "El usuario no tiene puntajes registrados para actualizar",
      });
    }

    res.status(HttpStatusCode.OK).json({
      success: true,
      message: "Puntajes actualizados con éxito",
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const getUserProfileData = async (req, res) => {
  const { email } = req.params;

  try {
    const user = await Users.findOne({
      where: { email: email },
      attributes: [
        "nombre",
        "apellido",
        "email",
        "telefono",
        "fecha_nacimiento",
        "genero",
        "id_ciudad",
        "id_region",
      ],
    });
    if (!user) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "Usuario no encontrado ",
      });
    }
    const location = await Location.findOne({
      where: { id_ciudad: user.id_ciudad },
    });
    if (!location) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "Usuario no tiene información de ubicacion ",
      });
    }

    const userData = {
      names: user.nombre,
      lastNames: user.apellido,
      email: user.email,
      phone: user.telefono,
      birthDate: user.fecha_nacimiento,
      genre: user.genero,
      city: location.nombre_ciudad,
      region: location.nombre_region,
    };

    res.status(HttpStatusCode.OK).json({
      success: true,
      data: userData,
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const getInterestAreas = async (req, res) => {
  try {
    const areas = await Area_Carrera.findAll({
      order: [["nombre_area", "ASC"]],
    });

    res.status(HttpStatusCode.OK).json({
      success: true,
      data: areas,
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const getCareers = async (req, res) => {
  const { id_area_carrera, id_tipo_institucion, region_sede } = req.query;
  try {
    // Validate id_tipo_institucion
    const tipoInstitucion = Number(id_tipo_institucion);
    if (![1, 2, 3].includes(tipoInstitucion)) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message:
          "El tipo de institución debe ser 1 (Universidad), 2 (Instituto) o 3 (CFT)",
      });
    }

    const where = {
      id_tipo_institucion: tipoInstitucion,
    };
    if (id_area_carrera) {
      where.id_area_carrera = id_area_carrera;
    }
    if (region_sede) {
      where.region_sede = region_sede;
    }

    const careers = await Maestra_Carreras.findAll({
      attributes: [
        "nombre_carrera",
        "id_area_carrera",
        "id_carrera",
        "id_tipo_institucion",
      ],
      group: [
        "nombre_carrera",
        "id_area_carrera",
        "id_carrera",
        "id_tipo_institucion",
      ],
      where,
    });

    res.status(HttpStatusCode.OK).json({
      success: true,
      data: careers,
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const getUserCareers = async (req, res) => {
  const { email } = req.params;

  try {
    const user = await findUserByEmail(email);
    if (!user)
      return res
        .status(HttpStatusCode.BAD_REQUEST)
        .json({ success: false, message: "Usuario no encontrado" });

    const interests = await Area_Interes.findAll({
      where: { id_usuario: user.id_usuario },
    });

    if (!interests.length)
      return res
        .status(HttpStatusCode.BAD_REQUEST)
        .json({
          success: false,
          message: "El usuario no tiene intereses registrados",
        });

    const [location, ...careersData] = await Promise.all([
      Location.findOne({ where: { id_region: user.id_region_preferencia } }),
      ...interests.map(async ({ id_area_carrera, id_carrera }) => {
        const [area, carrera] = await Promise.all([
          Area_Carrera.findOne({ where: { id_area_carrera } }),
          Maestra_Carreras.findOne({ where: { id_carrera } }),
        ]);
        return {
          id_carrera: carrera?.id_carrera,
          id_area_carrera: area.id_area_carrera,
          area: area?.nombre_area,
          nombreCarrera: carrera?.nombre_carrera,
        };
      }),
    ]);

    const institucion = ["Universidad", "Instituto", "CFT"][
      user.id_tipo_institucion - 1
    ];

    const data = {
      region: location?.nombre_region,
      institucion,
      id_tipo_institucion: user.id_tipo_institucion,
      ...careersData[0],
      ...(careersData[1] && {
        area2: careersData[1].area,
        nombreCarrera2: careersData[1].nombreCarrera,
        id_area_carrera2: careersData[1].id_area_carrera,
        id_carrera2: careersData[1].id_carrera,
      }),
    };

    res.status(HttpStatusCode.OK).json({ success: true, data });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const getSimulations = async (req, res) => {
  const { email } = req.params;

  try {
    const user = await findUserByEmail(email);
    if (!user)
      return res
        .status(HttpStatusCode.BAD_REQUEST)
        .json({ success: false, message: "Usuario no encontrado" });

    const simulations = await Simulaciones.findAll({
      where: { id_usuario: user.id_usuario },
    });
    if (!simulations)
      return res
        .status(HttpStatusCode.BAD_REQUEST)
        .json({
          success: false,
          message: "Usuario no tiene simulaciones registradas",
        });

    res.status(HttpStatusCode.OK).json({ success: true, simulations });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const getLastSimulations = async (req, res) => {
  const { email } = req.params;

  try {
    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "Usuario no encontrado",
      });
    }

    const user_id = user.id_usuario

    const simulations = await sequelize.query(
      `
      WITH simulaciones AS (
          SELECT DISTINCT
              b.nombre_institucion,
              b.comuna_sede,
              nombre_carrera,
              a.id_carrera,
              puntaje AS mi_ptje,
              b.ultimo_matriculado AS corte,
              CASE WHEN a.puntaje > b.ultimo_matriculado THEN 'VERDE' ELSE 'AMARILLO' END AS semaforo,
              ROUND((b.ultimo_matriculado - a.puntaje), 0) AS puntos_diferencia,
              a.fecha_simulacion
          FROM cs.carreras_simulacion a
          LEFT JOIN cs.info_carreras b 
              ON a.id_institucion = b.id_institucion 
              AND a.id_carrera = b.id_carrera 
              AND a.region_sede_id = b.region_sede_id
          WHERE id_usuario = :user_id
      ),
      -- Por cada carrera, me quedo con la sede donde supero el puntaj de corte y con fecha más reciente, si no hay VERDE me traigo el más reciente
      por_carrera AS (
          SELECT *,
              ROW_NUMBER() OVER (
                  PARTITION BY id_carrera
                  ORDER BY 
                      CASE WHEN semaforo = 'VERDE' THEN 0 ELSE 1 END ASC,
                      fecha_simulacion DESC
              ) AS rn
          FROM simulaciones
      ),
      -- De las carreras únicas, me dejó las 3 simuladas más recientes
      top_carreras AS (
          SELECT TOP 3 *
          FROM por_carrera
          WHERE rn = 1
          ORDER BY fecha_simulacion DESC
      )
      SELECT
          nombre_institucion,
          comuna_sede,
          nombre_carrera,
          id_carrera,
          mi_ptje,
          corte,
          semaforo,
          puntos_diferencia,
          fecha_simulacion
      FROM top_carreras
      ORDER BY fecha_simulacion DESC
      `,
      {
        replacements: { user_id },
        type: sequelize.QueryTypes.SELECT,
      },
    );

    if (!simulations || simulations.length === 0) {
      return res.status(HttpStatusCode.OK).json({
        success: true,
        message: "El usuario no tiene simulaciones registradas",
        results: [],
      });
    }

    res.status(HttpStatusCode.OK).json({
      success: true,
      message: "Ultimas simulaciones obtenidas exitosamente",
      results: simulations,
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const getInterests = async (req, res) => {
  try {
    const interesesPersonales = await InteresPersonal.findAll();
    const interesesAcademicos = await InteresAcademico.findAll();

    res.status(HttpStatusCode.OK).json({
      success: true,
      data: { interesesPersonales, interesesAcademicos },
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const setInterests = async (req, res) => {
  const { email } = req.params;
  const { ip_1, ip_2, ip_3, ip_4, ia_1, ia_2, ia_3, ia_4 } = req.body;
  const ips = [ip_1, ip_2, ip_3, ip_4];
  const ias = [ia_1, ia_2, ia_3, ia_4];

  const ipUniques = new Set(ips).size === ips.length;
  const iaUniques = new Set(ias).size === ias.length;

  try {
    const user = await findUserByEmail(email);
    if (!user)
      return res
        .status(HttpStatusCode.BAD_REQUEST)
        .json({ success: false, message: "Usuario no encontrado" });

    // Validar que no haya duplicados
    if (!ipUniques)
      return res
        .status(HttpStatusCode.BAD_REQUEST)
        .json({
          success: false,
          message: "Los Intereses Personales no pueden estar duplicados",
        });
    if (!iaUniques)
      return res
        .status(HttpStatusCode.BAD_REQUEST)
        .json({
          success: false,
          message: "Los Intereses Academicos no pueden estar duplicados",
        });

    const interestPers = await InteresPersonal.findAll({
      where: {
        id_interes_personal: {
          [Op.in]: ips,
        },
      },
    });
    if (interestPers.length < ips.length)
      return res
        .status(HttpStatusCode.BAD_REQUEST)
        .json({
          success: false,
          message: "Uno o mas Intereses Personales no fueron encontrados",
        });

    const interestAcad = await InteresAcademico.findAll({
      where: {
        id_interes_academico: {
          [Op.in]: ias,
        },
      },
    });
    if (interestAcad.length < ias.length)
      return res
        .status(HttpStatusCode.BAD_REQUEST)
        .json({
          success: false,
          message: "Uno o mas Intereses Academicos no fueron encontrados",
        });

    const interesUser = await InteresesUsuario.findOne({
      where: { id_usuario: user.id_usuario },
    });

    if (interesUser) {
      // Usuario ya tiene intereses, actualizar
      await interesUser.update({
        ip_1: ip_1,
        ip_2: ip_2,
        ip_3: ip_3,
        ip_4: ip_4,
        ia_1: ia_1,
        ia_2: ia_2,
        ia_3: ia_3,
        ia_4: ia_4,
        updatedAt: CURRENT_TIMESTAMP,
      });
      return res
        .status(HttpStatusCode.OK)
        .json({
          success: true,
          message: "Intereses actualizados exitosamente",
          data: interesUser,
        });
    }

    // Usuario no tiene intereses, crear nuevos
    const newInterest = await InteresesUsuario.create({
      id_usuario: user.id_usuario,
      ip_1: ip_1,
      ip_2: ip_2,
      ip_3: ip_3,
      ip_4: ip_4,
      ia_1: ia_1,
      ia_2: ia_2,
      ia_3: ia_3,
      ia_4: ia_4,
      createdAt: CURRENT_TIMESTAMP,
      updatedAt: CURRENT_TIMESTAMP,
    });
    res
      .status(HttpStatusCode.OK)
      .json({
        success: true,
        message: "Intereses creados exitosamente",
        data: newInterest,
      });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const getUserInterests = async (req, res) => {
  const { email } = req.params;
  try {
    const user = await findUserByEmail(email);
    if (!user)
      return res
        .status(HttpStatusCode.BAD_REQUEST)
        .json({ success: false, message: "Usuario no encontrado" });
    const interests = await InteresesUsuario.findOne({
      where: { id_usuario: user.id_usuario },
      attributes: [
        "ip_1",
        "ip_2",
        "ip_3",
        "ip_4",
        "ia_1",
        "ia_2",
        "ia_3",
        "ia_4",
      ],
    });
    if (!interests)
      return res
        .status(HttpStatusCode.BAD_REQUEST)
        .json({
          success: false,
          message: "Usuario no tiene intereses registrados",
        });
    res.status(HttpStatusCode.OK).json({ success: true, interests });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const getHomeCareers = async (req, res) => {
  const { email } = req.params;

  try {
    const user = await findUserByEmail(email);
    if (!user)
      return res
        .status(HttpStatusCode.BAD_REQUEST)
        .json({ success: false, message: "Usuario no encontrado" });

    const interestCareer = await Area_Interes.findAll({
      where: { id_usuario: user.id_usuario },
    });
    if (!interestCareer) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "El usuario no tiene intereses registrados",
      });
    }

    const simulaciones = [];
    for (let i = 0; i < interestCareer.length; i++) {
      const masterCareer = await Maestra_Carreras.findAll({
        where: {
          id_carrera: interestCareer[i].id_carrera,
          region_sede_id: user.id_region_preferencia,
          id_tipo_institucion: user.id_tipo_institucion,
        },
      });
      if (!masterCareer) {
        return res.status(HttpStatusCode.BAD_REQUEST).json({
          success: false,
          message: "Carrera no encontrada",
        });
      }
      for (let mc = 0; mc < masterCareer.length; mc++) {
        const infoCareer = await Info_Carreras.findAll({
          where: {
            id_carrera: masterCareer[mc].id_carrera,
            region_sede: masterCareer[mc].region_sede,
          },
        });
        const infoInstitution = await Info_Instituciones.findOne({
          where: { id_institucion: infoCareer[mc].id_institucion },
        });

        if (!infoInstitution || infoInstitution.length == 0) {
          return res.status(HttpStatusCode.BAD_REQUEST).json({
            success: false,
            message: "Institucion no encontrada",
          });
        }

        if (!infoCareer || infoCareer.length == 0) {
          continue;
        }
        simulaciones.push({
          nombreCarrera: masterCareer[mc].nombre_carrera,
          sede: masterCareer[mc].comuna_sede,
          semestres: infoCareer[mc].duracion_carrera_semestres,
          nombreInstitucion: infoCareer[mc].nombre_institucion,
          porcentajeAceptacion: 100,
          puntajeSimulacion: 100,
          arancel: infoCareer[mc].valor_arancel,
          ultimo_matriculado: infoCareer[mc].ultimo_matriculado,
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
      message: "Fetched User Careers successfully.",
      simulaciones,
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const getAcreditacionInfo = async (req, res) => {
  try {
    const info = await sequelize.query(
      `
     SELECT
      nombre_institucion,
      acreditacion,
      adscrita_a_gratuidad,
      id_tipo_institucion,
      region_sede,
      url_logo
      FROM cs.maestra_instituciones
    `,
      {
        type: sequelize.QueryTypes.SELECT,
      },
    );

    res.status(HttpStatusCode.OK).json({
      success: true,
      message: "Acreditaciones obtenidas exitosamente",
      results: info,
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
};
const getAdmisionEspecial = async (req, res) => {
  try {
    const info = await sequelize.query(
      `
    SELECT DISTINCT
      nombre_institucion,
      url_admision_especial,
      url_logo
      FROM cs.maestra_instituciones
      WHERE id_tipo_institucion = 1 AND url_admision_especial IS NOT NULL
    `,
      {
        type: sequelize.QueryTypes.SELECT,
      },
    );

    res.status(HttpStatusCode.OK).json({
      success: true,
      message: "Admisiones especiales obtenidas exitosamente",
      results: info,
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const sumInfoMetrics = async (req, res) => {
  const { card_description } = req.body;
  try {
    const metric = await Metricas.update(
      {
        views: sequelize.literal("views+1"),
        last_view: new Date(),
      },
      {
        where: { card_description },
      },
    );

    res.status(HttpStatusCode.OK).json({
      success: true,
      message: "Metrica sumada correctamente",
      results: metric,
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const getBecasInfo = async (req, res) => {
  try {
    const becas = await Becas.findAll();

    res.status(HttpStatusCode.OK).json({
      success: true,
      message: 'Becas obtenidas exitosamente',
      results: becas
    })
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const getCareersInfo = async (req, res) => {
  try {
    const careers = await sequelize.query(
      `
      select
        distinct
        a.id_carrera,
        a.nombre_carrera,
        a.nombre_institucion,
        a.id_tipo_institucion,
        a.id_area_carrera,
        c.nombre_area as nombre_area_carrera,
        a.region_sede,
        a.comuna_sede,
        b.ultimo_matriculado
        from cs.maestra_carreras a
        left join cs.info_carreras b
        on (a.id_carrera = b.id_carrera and a.id_institucion = b.id_institucion
        and a.id_tipo_institucion = b.id_tipo_institucion and a.comuna_sede = b.comuna_sede)
        left join cs.areas_carreras c
        on a.id_area_carrera = c.id_area_carrera
        order by id_tipo_institucion;
    `,
      {
        type: sequelize.QueryTypes.SELECT,
      },
    );
    res.status(HttpStatusCode.OK).json({
      success: true,
      message: 'Carreras obtenidas exitosamente',
      results: careers
    })
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const compareSimulations = async (req, res) => {
  const { email } = req.params;
  try {
    //console.log("Comparing simulations for user:", email);
    const user = await findUserByEmail(email);
    //console.log("User found:", user);
    if (!user)
      return res
        .status(HttpStatusCode.BAD_REQUEST)
        .json({ success: false, message: "Usuario no encontrado" });

        //console.log("Executing query for user ID:", user.id_usuario);

    const rows = await sequelize.query(
      `
      WITH q AS (
        SELECT
          c.nombre_institucion AS Casa_Estudio,
          d.institucion_acreditada AS Acreditada,
          b.nombre_carrera AS Carrera,
          c.comuna_sede AS Sede,
          d.region_sede,
          d.valor_arancel,
          d.ultimo_matriculado,
          b.puntaje,
          ROW_NUMBER() OVER (
            PARTITION BY b.id_carrera, b.id_institucion, b.region_sede_id
            ORDER BY d.valor_arancel ASC
          ) AS rn
        FROM cs.usuarios_registrados a
        INNER JOIN cs.carreras_simulacion b
          ON a.id_usuario = b.id_usuario
        INNER JOIN cs.maestra_carreras c
          ON b.id_carrera = c.id_carrera
          AND b.id_institucion = c.id_institucion
          AND b.region_sede_id = c.region_sede_id
        INNER JOIN cs.info_carreras d
          ON c.id_carrera = d.id_carrera
          AND c.id_institucion = d.id_institucion
          AND c.id_tipo_institucion = d.id_tipo_institucion
          AND c.region_sede_id = d.region_sede_id
        WHERE a.id_usuario = :id_usuario
      )
      SELECT
        Casa_Estudio,
        Acreditada,
        Carrera,
        Sede,
        region_sede,
        valor_arancel,
        ultimo_matriculado,
        puntaje
      FROM q
      WHERE rn = 1
      ORDER BY Carrera, valor_arancel ASC
    `,
      {
        replacements: { id_usuario: user.id_usuario },
        type: sequelize.QueryTypes.SELECT,
      },
    );

    if (!rows || rows.length === 0) {
      return res.status(HttpStatusCode.OK).json({
        success: true,
        message: "El usuario no tiene simulaciones registradas",
        data: [],
      });
    }

    res.status(HttpStatusCode.OK).json({
      success: true,
      message: "Simulaciones comparadas exitosamente",
      data: rows,
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const login = async (req, res) => {
  const { email, pass } = req.body;

  try {
    if (!email || !pass) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "Debe ingresar un correo y contraseña validos",
      });
    }
    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(HttpStatusCode.UNAUTHORIZED).json({
        success: false,
        message: "El usuario o contraseña son incorrectos",
      });
    }
    const password = await Password.findOne({
      where: { id_usuario: user.id_usuario },
    });
    if (password.pass != pass) {
      return res.status(HttpStatusCode.UNAUTHORIZED).json({
        success: false,
        message: "El usuario o contraseña son incorrectos",
      });
    }
    res.status(HttpStatusCode.OK).json({
      success: true,
      message: "Inicio de sesion exitoso",
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const getNews = async (req, res, next) => {
  // Paginación para noticias
  const page = parseInt(req.query.page) || DEFAULT_PAGE;
  const perPage = req.query.per_page
    ? parseInt(req.query.per_page)
    : ITEMS_PER_PAGE;
  const totalPages = Math.ceil((await News.count()) / perPage);
  try {
    const { count, rows } = await News.findAndCountAll({
      order: [["fecha_publicacion", "DESC"]],
      limit: perPage,
      offset: (page - 1) * perPage,
    });
    res.status(HttpStatusCode.OK).json({
      message: "Fetched News successfully.",
      results: rows,
      next: perPage * page < count && perPage > 0 ? page + 1 : null,
      previous: page > 1 ? page - 1 : null,
      count,
      totalPages,
    });
  } catch (error) {
    errorHandler(error, req, res, next);
  }
};

const normalizeNewsDateTime = (value) => {
  if (!value || typeof value !== "string") return null;

  const trimmedValue = value.trim();
  if (!trimmedValue) return null;
//console.log("Normalizing date:", trimmedValue);
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmedValue)) {
    return `${trimmedValue} 00:00:00.000`;
  }

  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d{1,3})?$/.test(trimmedValue)) {
    return trimmedValue.includes(".")
      ? trimmedValue
      : `${trimmedValue}.000`;
  }

  return null;
};

const createNews = async (req, res, next) => {
  const { titulo, cuerpo, fecha_publicacion, autor, url_imagen } = req.body;
  try {
    if (!titulo || !cuerpo || !fecha_publicacion || !autor || !url_imagen) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "Todos los campos son obligatorios",
      });
    }
    //console.log("Received fecha_publicacion:", fecha_publicacion);
    const formattedFechaPublicacion = normalizeNewsDateTime(fecha_publicacion);
    //console.log("Formatted fecha_publicacion:", formattedFechaPublicacion);
    if (!formattedFechaPublicacion) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message:
          "fecha_publicacion debe venir como YYYY-MM-DD o YYYY-MM-DD HH:mm:ss.SSS",
      });
    }
    await sequelize.query(
      `
      INSERT INTO cs.noticias (
        titulo,
        cuerpo,
        url_imagen,
        autor,
        fecha_publicacion
      ) VALUES (
        :titulo,
        :cuerpo,
        :url_imagen,
        :autor,
        CONVERT(DATETIME, :fecha_publicacion, 121)
      )
      `,
      {
        replacements: {
          titulo,
          cuerpo,
          url_imagen,
          autor,
          fecha_publicacion: formattedFechaPublicacion,
        },
        type: sequelize.QueryTypes.INSERT,
      },
    );

    const newNews = await News.findOne({
      order: [["id_noticia", "DESC"]],
    });

    res.status(HttpStatusCode.CREATED).json({
      success: true,
      message: "Noticia creada exitosamente",
      data: newNews,
    });
  } catch (error) {
    errorHandler(error, req, res, next);
  } 
};

const getEvents = async (req, res, next) => {
  try {
    const events = await sequelize.query(
      `
      SELECT TOP 3
        id,
        fecha,
        nombre,
        fecha_carga
      FROM cs.eventos_paes
      WHERE fecha > GETDATE()
      ORDER BY fecha ASC
      `,
      {
        type: sequelize.QueryTypes.SELECT,
      },
    );

    res.status(HttpStatusCode.OK).json({
      message: "Fetched Events successfully.",
      results: events,
    });
  } catch (error) {
    errorHandler(error, req, res, next);
  }
};



const editNews = async (req, res, next) => {
  const { id } = req.params;
  const body = req.body?.body || req.body;
  try {
    const news = await News.findByPk(id);
    if (!news) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "Noticia no encontrada",
      });
    }
    const formattedFechaPublicacion = body.fecha_publicacion
      ? normalizeNewsDateTime(body.fecha_publicacion)
      : news.fecha_publicacion;

    if (body.fecha_publicacion && !formattedFechaPublicacion) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message:
          "fecha_publicacion debe venir como YYYY-MM-DD o YYYY-MM-DD HH:mm:ss.SSS",
      });
    }

    await sequelize.query(
      `
      UPDATE cs.noticias
      SET
        titulo = :titulo,
        autor = :autor,
        fecha_publicacion = CONVERT(DATETIME, :fecha_publicacion, 121),
        url_imagen = :url_imagen,
        cuerpo = :cuerpo
      WHERE id_noticia = :id
      `,
      {
        replacements: {
          id,
          titulo: body.titulo || news.titulo,
          autor: body.autor || news.autor,
          fecha_publicacion: formattedFechaPublicacion,
          url_imagen: body.url_imagen || news.url_imagen,
          cuerpo: body.cuerpo || news.cuerpo,
        },
        type: sequelize.QueryTypes.UPDATE,
      },
    );

    const updatedNews = await News.findByPk(id);

    res.status(HttpStatusCode.OK).json({
      success: true,
      message: "Noticia actualizada exitosamente",
      data: updatedNews,
    });
  } catch (error) {
    errorHandler(error, req, res, next);
  }
};

const deleteNews = async (req, res, next) => {
  const { id } = req.params;
  try {
    const news = await News.findByPk(id);
    if (!news) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "Noticia no encontrada",
      });
    }
    await news.destroy();
    res.status(HttpStatusCode.OK).json({
      success: true,
      message: "Noticia eliminada exitosamente",
    });
  }
    catch (error) {
      errorHandler(error, req, res, next);
    }
};

const sendRecoveryPasswordEmail = async (req, res) => {
  const { email } = req.body;
  try {
    if (!email) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "El correo es obligatorio",
      });
    }

    await sendPasswordResetEmail(email);

    res.status(HttpStatusCode.OK).json({
      success: true,
      message: "Se ha enviado un correo con la nueva contraseña",
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
}

const getInfoCarrera = async ( id_carrera) => {
  try {    
    if (!id_carrera) {
      console.error("ID de carrera no proporcionado");
    }
    const infoCarrera = await Info_Carreras.findOne({
      where: {
        id_carrera, 
      },
    });
    if (!infoCarrera) {
      console.error("Información de carrera no encontrada");
    }
    return infoCarrera;
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const getRecommendation = async (req, res, next) => {
  // eslint-disable-next-line camelcase
  const email = req.query.email
  try {
    // eslint-disable-next-line camelcase
    if (!email) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: 'El correo es obligatorio'
      })
    }

    const user = await findUserByEmail(email)
    if (!user) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({  
        success: false,
        message: 'Usuario no encontrado'
      })
    }

    const user_id = user.id_usuario
    //console.log('ID USUARIO:', user_id)

    await sequelize
      .query(
        'EXECUTE cs.sp_recomendar_top3_sector @uid= :id_usuario, @version_modelo=:version;',
        {
          replacements: { id_usuario: user_id, version: 'v1' },
          type: sequelize.QueryTypes.SELECT
        })

    const rows = await sequelize.query(`
    WITH user_data AS (
    SELECT
        rec.carrera_id,
        rec.carrera_recomendada,
        rec.[rank] AS ranking,
        us.id_region AS region_usuario
    FROM cs.usuarios_recomendacion rec
    LEFT JOIN cs.usuarios_registrados us
        ON rec.id_usuario = us.id_usuario
    WHERE rec.id_usuario = :user_id
),

base AS (
    SELECT
        a.carrera_id,
        a.carrera_recomendada,
        a.ranking,
        a.region_usuario,
        b.id_institucion,
        b.nombre_institucion,
        b.valor_arancel,
        b.ultimo_matriculado,
        b.region_sede_id,
        b.region_sede,
        ABS(b.region_sede_id - a.region_usuario) AS distancia_region
    FROM user_data a
    INNER JOIN cs.info_carreras b
        ON a.carrera_id = b.id_carrera
    where b.id_tipo_institucion = 1    
),

min_distancia AS (
    SELECT
        carrera_id,
        MIN(distancia_region) AS min_dist
    FROM base
    GROUP BY carrera_id
),

base_filtrada AS (
    SELECT b.*
    FROM base b
    INNER JOIN min_distancia m
        ON b.carrera_id = m.carrera_id
       AND b.distancia_region = m.min_dist
),

agg AS (
    SELECT
        carrera_id,
        carrera_recomendada,
        ranking,
        region_usuario,
        region_sede_id                              AS region_resultado,
        region_sede                                 AS region_resultado_name,
        distancia_region,
        COUNT(DISTINCT id_institucion)              AS instituciones_imparten,
        ROUND(AVG(valor_arancel), 0)                AS valor_promedio_arancel,
        MIN(NULLIF(ultimo_matriculado, 0))          AS corte_mas_bajo
    FROM base_filtrada
    GROUP BY carrera_id, carrera_recomendada, ranking,
             region_usuario, region_sede_id, region_sede, distancia_region
),


agg_priorizada AS (
    SELECT *,
        ROW_NUMBER() OVER (
            PARTITION BY carrera_id           
           ORDER BY corte_mas_bajo ASC            ) AS rn
    FROM agg
)

SELECT TOP 3                                
    a.carrera_id,
    a.carrera_recomendada,
    a.ranking,
    a.region_resultado,
    a.region_resultado_name,
    a.distancia_region,
    CASE WHEN a.distancia_region = 0 THEN 'Tu región'
         ELSE 'Región más cercana donde encuentras esta carrera'
    END AS disponibilidad_region,
    a.valor_promedio_arancel,
    a.corte_mas_bajo,
    x.nombre_institucion AS institucion_menor_corte
FROM agg_priorizada a
CROSS APPLY (
    SELECT TOP 1 nombre_institucion
    FROM base_filtrada b
    WHERE b.carrera_id = a.carrera_id
      AND b.region_sede_id = a.region_resultado
    ORDER BY b.ultimo_matriculado ASC
) x
WHERE a.rn = 1                              
ORDER BY a.ranking ASC;

    `, {
      replacements: { user_id: user_id, version: 'v1' },
      type: sequelize.QueryTypes.SELECT
    })

    if (!rows || rows.length === 0) {
      return res.status(HttpStatusCode.OK).json({
        success: true,
        message: 'El usuario no tiene recomendaciones registradas',
        data: []
      })
    }

    res.status(HttpStatusCode.OK).json({
      success: true,
      message: 'Recomendaciones obtenidas exitosamente',
      data: rows
    })
  } catch (error) {
    errorHandler(error, req, res)
  }
}

const getAcceptRecommendation = async (req, res) => {
  // eslint-disable-next-line camelcase
  const email = req.query.email
  // eslint-disable-next-line camelcase
  const career_id = parseInt(req.query.career_id) || false
  try {
    // eslint-disable-next-line camelcase
    if (!email || !career_id) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: 'El correo o la carrera es obligatorio'
      })
    }

    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: 'Usuario no encontrado'
      });
    }

    const user_id = user.id_usuario

    await sequelize
      .query(
        'EXECUTE cs.sp_aceptar_recomendacion @uid= :id_usuario, @id_carrera=:id_carrera;',
        {
          replacements: { id_usuario: user_id, id_carrera: career_id },
          type: sequelize.QueryTypes.SELECT
        })

    res.status(HttpStatusCode.OK).json({
      success: true,
      message: 'Recomendación aceptada exitosamente',
      data: []
    })
  } catch (error) {
    //console.log('Error en getAcceptRecommendation:', error)
    errorHandler(error, req, res)
  }
}


const getSegmentacion = async (req, res) => {
  try {
    const segmentacion = await Segmentacion.findAll(
      {order: [["Descripcion", "ASC"]]},
    );

    res.status(HttpStatusCode.OK).json({
      success: true,
      data: segmentacion,
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const setOtherRegions = async (req, res) => {
  const { email } = req.params;
  const { segunda_region, tercera_region } = req.body;
  try {
     
    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "Usuario no encontrado",
      });
    }
    
    await Users.update({
      segunda_region_reco: segunda_region,
      tercera_region_reco: tercera_region
    }, {
      where: { id_usuario: user.id_usuario }
    });
    res.status(HttpStatusCode.OK).json({
      success: true,
      message: "Regiones actualizadas exitosamente",
      data: []
    });

  } catch (error) {
    errorHandler(error, req, res);
    
  }
};
    


const setSoftSkills = async (req, res) => {
  const { email } = req.params;
  const { data } = req.body;
  //console.log(email);
  //console.log("Data recibida en setSoftSkills:", data);
  try {
    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "Usuario no encontrado",
      });
    }

    const existingSoftSkills = await UsuariosNoSaben.findOne({
      where: { id_usuario: user.id_usuario },
    });
    if (existingSoftSkills) {
      //console.log("Soft skills existentes encontradas, actualizando:");
      await existingSoftSkills.update({
        edad: data.edad,
        nivel_academico: data.nivel_academico,
        hab_blandas_1: data.hab_blandas_1,
        hab_blandas_2: data.hab_blandas_2,
        hab_blandas_3: data.hab_blandas_3,
      });
      return res.status(HttpStatusCode.OK).json({
        success: true,
        message: "Soft skills actualizadas exitosamente",
        data: existingSoftSkills,
      });
    }
    //console.log("No se encontraron soft skills existentes, creando nuevas");
    const newSoftSkills = await UsuariosNoSaben.create({
      id_usuario: user.id_usuario,
      edad: data.edad,
      nivel_academico: data.nivel_academico,
      hab_blandas_1: data.hab_blandas_1,
      hab_blandas_2: data.hab_blandas_2,
      hab_blandas_3: data.hab_blandas_3,
      createdAt: CURRENT_TIMESTAMP,
    });
    res.status(HttpStatusCode.OK).json({
      success: true,
      message: "Soft skills guardadas exitosamente",
      data: newSoftSkills,
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
};

const getUserPlan = async (req, res) => {
  const { email } = req.params
  try {
    const user = await findUserByEmail(email)
    if (!user) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({ success: false, message: 'Usuario no encontrado' })
    }
    // Auto-downgrade si el plan premium venció
    if (user.plan_rol === 'premium' && user.plan_renovacion && new Date(user.plan_renovacion) < new Date()) {
      await Users.update(
        { plan_rol: 'free', reco_limite: 3, chat_limite: 3 },
        { where: { email } }
      )
      user.plan_rol = 'free'
      user.reco_limite = 3
      user.chat_limite = 3
    }

    const reco_usadas = user.reco_usadas ?? 0
    const reco_limite = user.reco_limite ?? 3
    const reco_creditos_extra = user.reco_creditos_extra ?? 0
    const disponibles = reco_limite + reco_creditos_extra - reco_usadas

    res.set('Cache-Control', 'no-store')
    res.status(HttpStatusCode.OK).json({
      success: true,
      data: {
        plan_rol: user.plan_rol ?? 'free',
        reco_usadas,
        reco_limite,
        reco_creditos_extra,
        disponibles: Math.max(disponibles, 0),
        plan_renovacion: user.plan_renovacion
          ? new Date(user.plan_renovacion).toISOString().split('T')[0]
          : null
      }
    })
  } catch (error) {
    errorHandler(error, req, res)
  }
}

const cancelPlan = async (req, res) => {
  const { email } = req.body
  if (!email) return res.status(400).json({ success: false, message: 'email requerido' })
  try {
    const user = await Users.findOne({ where: { email } })
    if (!user) return res.status(404).json({ success: false, message: 'Usuario no encontrado' })
    if (user.plan_rol !== 'premium') return res.status(400).json({ success: false, message: 'El usuario no tiene plan premium' })

    await Users.update(
      { plan_rol: 'free', reco_limite: 3, chat_limite: 3, plan_renovacion: null },
      { where: { email } }
    )
    return res.json({ success: true, message: 'Plan cancelado correctamente' })
  } catch (error) {
    errorHandler(error, req, res)
  }
}

const generateRecommendationNarrative = async (req, res) => {
  const email = req.query.email
  try {
    if (!email) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: 'El correo es obligatorio'
      })
    }

    const user = await findUserByEmail(email)
    if (!user) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: 'Usuario no encontrado'
      })
    }

    const user_id = user.id_usuario

    // Validar cuota de recomendaciones
    const cuotaDisponible = (user.reco_limite ?? 3) + (user.reco_creditos_extra ?? 0) - (user.reco_usadas ?? 0)
    if (cuotaDisponible <= 0) {
      return res.status(402).json({
        success: false,
        upgrade_required: true,
        plan_rol: user.plan_rol ?? 'free',
        reco_usadas: user.reco_usadas ?? 0,
        reco_limite: user.reco_limite ?? 3,
        message: 'Has agotado tus recomendaciones disponibles. Adquiere más para continuar.'
      })
    }

    // Run recommendation SP
    await sequelize.query(
      'EXECUTE cs.sp_recomendar_top3_sector @uid= :id_usuario, @version_modelo=:version;',
      { replacements: { id_usuario: user_id, version: 'v1' }, type: sequelize.QueryTypes.SELECT }
    )

    // Fetch top-3 recommendations
    const rows = await sequelize.query(`
      WITH user_data AS (
        SELECT rec.carrera_id, rec.carrera_recomendada, rec.[rank] AS ranking, us.id_region AS region_usuario
        FROM cs.usuarios_recomendacion rec
        LEFT JOIN cs.usuarios_registrados us ON rec.id_usuario = us.id_usuario
        WHERE rec.id_usuario = :user_id
      ),
      base AS (
        SELECT a.carrera_id, a.carrera_recomendada, a.ranking, a.region_usuario,
          b.id_institucion, b.nombre_institucion, b.valor_arancel, b.ultimo_matriculado,
          b.region_sede_id, b.region_sede,
          ABS(b.region_sede_id - a.region_usuario) AS distancia_region
        FROM user_data a
        INNER JOIN cs.info_carreras b ON a.carrera_id = b.id_carrera
        WHERE b.id_tipo_institucion = 1
      ),
      min_distancia AS (
        SELECT carrera_id, MIN(distancia_region) AS min_dist FROM base GROUP BY carrera_id
      ),
      base_filtrada AS (
        SELECT b.* FROM base b
        INNER JOIN min_distancia m ON b.carrera_id = m.carrera_id AND b.distancia_region = m.min_dist
      ),
      agg AS (
        SELECT carrera_id, carrera_recomendada, ranking, region_usuario,
          region_sede_id AS region_resultado, region_sede AS region_resultado_name, distancia_region,
          COUNT(DISTINCT id_institucion) AS instituciones_imparten,
          ROUND(AVG(valor_arancel), 0) AS valor_promedio_arancel,
          MIN(NULLIF(ultimo_matriculado, 0)) AS corte_mas_bajo
        FROM base_filtrada
        GROUP BY carrera_id, carrera_recomendada, ranking, region_usuario, region_sede_id, region_sede, distancia_region
      ),
      agg_priorizada AS (
        SELECT *, ROW_NUMBER() OVER (PARTITION BY carrera_id ORDER BY corte_mas_bajo ASC) AS rn FROM agg
      )
      SELECT TOP 3
        a.carrera_id, a.carrera_recomendada, a.ranking, a.region_resultado, a.region_resultado_name,
        a.distancia_region,
        CASE WHEN a.distancia_region = 0 THEN 'Tu región' ELSE 'Región más cercana donde encuentras esta carrera' END AS disponibilidad_region,
        a.valor_promedio_arancel, a.corte_mas_bajo,
        x.nombre_institucion AS institucion_menor_corte
      FROM agg_priorizada a
      CROSS APPLY (
        SELECT TOP 1 nombre_institucion FROM base_filtrada b
        WHERE b.carrera_id = a.carrera_id AND b.region_sede_id = a.region_resultado
        ORDER BY b.ultimo_matriculado ASC
      ) x
      WHERE a.rn = 1
      ORDER BY a.ranking ASC;
    `, { replacements: { user_id }, type: sequelize.QueryTypes.SELECT })

    if (!rows || rows.length === 0) {
      return res.status(HttpStatusCode.OK).json({
        success: true,
        message: 'El usuario no tiene recomendaciones registradas',
        data: []
      })
    }

    // Fetch user scores
    const userScores = await PuntajesUsuario.findOne({
      where: { id_usuario: user_id },
      attributes: ['matematica1', 'matematica2', 'lenguaje', 'ciencias', 'historia', 'ranking', 'nem']
    })

    // Fetch user interests
    let intereses = null
    const interesesUsuario = await InteresesUsuario.findOne({ where: { id_usuario: user_id } })
    if (interesesUsuario) {
      const ipIds = [interesesUsuario.ip_1, interesesUsuario.ip_2, interesesUsuario.ip_3, interesesUsuario.ip_4].filter(Boolean)
      const iaIds = [interesesUsuario.ia_1, interesesUsuario.ia_2, interesesUsuario.ia_3, interesesUsuario.ia_4].filter(Boolean)
      const [personales, academicos] = await Promise.all([
        ipIds.length ? InteresPersonal.findAll({ where: { id_interes_personal: { [Op.in]: ipIds } }, attributes: ['nombre_interes'] }) : [],
        iaIds.length ? InteresAcademico.findAll({ where: { id_interes_academico: { [Op.in]: iaIds } }, attributes: ['nombre_interes'] }) : []
      ])
      intereses = { personales, academicos }
    }

    // Incrementar contador de recomendaciones usadas
    await Users.update(
      { reco_usadas: (user.reco_usadas ?? 0) + 1 },
      { where: { id_usuario: user_id } }
    )

    // Call LLM
    let narrativeMap = {}
    try {
      const llmResult = await generateCareerNarratives({
        userScores,
        userProfile: { id_tipo_institucion: user.id_tipo_institucion, id_region_preferencia: user.id_region_preferencia },
        intereses,
        recommendations: rows
      })
      for (const n of llmResult.narratives) {
        narrativeMap[n.carrera_id] = n.narrative
      }
    } catch (llmError) {
      console.error('LLM error:', llmError?.message)
    }

    const enriched = rows.map(r => ({
      ...r,
      narrative: narrativeMap[r.carrera_id] || null
    }))

    res.status(HttpStatusCode.OK).json({
      success: true,
      message: 'Recomendaciones con análisis obtenidas exitosamente',
      data: enriched
    })
  } catch (error) {
    errorHandler(error, req, res)
  }
}

const setSegmentacion = async (req, res) => {
  const { email } = req.params;
  const { data } = req.body;
  //console.log(email);
  //console.log("Data recibida en setSegmentacion:", data);
  try {
    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(HttpStatusCode.BAD_REQUEST).json({
        success: false,
        message: "Usuario no encontrado",
      });
    }

    const existingSegmentacion = await UsuariosNoSaben.findOne({
      where: { id_usuario: user.id_usuario },
    });

    let segmentacionRecord;

    if (existingSegmentacion) {
      await existingSegmentacion.update({
        forma_aprendizaje: data.forma_aprendizaje,
        tipo_educacion: data.tipo_educacion,
        uso_herramientas: data.uso_herramientas,
        otra_region: data.otra_region,
        sector_interes: data.sector_interes,
      });
      segmentacionRecord = existingSegmentacion;
    } else {
      segmentacionRecord = await UsuariosNoSaben.create({
        id_usuario: user.id_usuario,
        forma_aprendizaje: data.forma_aprendizaje,
        tipo_educacion: data.tipo_educacion,
        uso_herramientas: data.uso_herramientas,
        otra_region: data.otra_region,
        sector_interes: data.sector_interes,
        createdAt: CURRENT_TIMESTAMP,
      });
    }

    await Users.update({
      id_tipo_institucion: 1,
      id_region_preferencia: user.id_region_preferencia,
    }, {
      where: { id_usuario: user.id_usuario },
    });

    res.status(HttpStatusCode.OK).json({
      success: true,
      message: "Información guardada exitosamente",
      data: segmentacionRecord,
    });
  } catch (error) {
    errorHandler(error, req, res);
  }
};
export {
  getUser,
  getUsers,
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
  getLastSimulations,
  setInterests,
  getHomeCareers,
  getInterestAreas,
  login,
  changeScores,
  getInterests,
  getUserInterests,
  editUser,
  getNews,
  changePassword,
  sendRecoveryPasswordEmail,
  recoverPassword,
  compareSimulations,
  getAcreditacionInfo,
  getBecasInfo,
  getCareersInfo,
  getAdmisionEspecial,
  sumInfoMetrics,
  getRecommendation,
  getAcceptRecommendation,
  generateRecommendationNarrative,
  getUserPlan,
  cancelPlan,
  getSegmentacion,
  setSoftSkills,
  setSegmentacion,
  setOtherRegions,
  createNews,
  getEvents,
  editNews,
  deleteNews
};
