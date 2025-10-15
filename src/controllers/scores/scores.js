import Sequelize from 'sequelize'
import { NemScores } from '../../models/users/nem_scores.js'
import { errorHandler } from '../../util/error-handler.js'
import HttpStatusCode from '../../util/http-status-code.js'

const { Op } = Sequelize

/**
 * Obtiene el puntaje NEM correspondiente a un grupo y una nota de enseñanza media.
 * Busca el registro en la tabla cuyo valor 'NEM' es el más cercano y mayor o igual
 * a la nota proporcionada por el usuario.
 */
const getNemScoreByValue = async (req, res, next) => {
  const { grupo, nem } = req.query
  console.log(' grupo :', grupo)
  console.log(' nem :', nem)

  if (!grupo || !nem) {
    return res.status(HttpStatusCode.BAD_REQUEST).json({
      status: 0,
      message: 'Los parámetros "grupo" y "nem" son requeridos en la consulta.'
    })
  }

  const nemValue = parseFloat(nem)
  if (isNaN(nemValue)) {
    return res.status(HttpStatusCode.BAD_REQUEST).json({
      status: 0,
      message: 'El parámetro "nem" debe ser un número válido.'
    })
  }

  try {
    // Lógica para encontrar el puntaje:
    // 1. Filtra por el 'Grupo' especificado.
    // 2. Busca donde el 'NEM' de la tabla sea mayor o igual al 'nem' proporcionado.
    // 3. Ordena de forma ascendente por 'NEM' para encontrar el valor más cercano.
    const scoreRecord = await NemScores.findOne({
      where: {
        Grupo: grupo,
        NEM: {
          [Op.gte]: nemValue
        }
      },
      order: [
        ['NEM', 'ASC']
      ]
    })

    if (!scoreRecord) {
      // Si no se encuentra, podría ser que el NEM es más alto que cualquiera en la tabla.
      // En ese caso, se podría devolver el puntaje máximo para ese grupo.
      const maxScoreForGroup = await NemScores.findOne({
        where: { Grupo: grupo },
        order: [['Puntaje', 'DESC']]
      })

      if (maxScoreForGroup) {
        return res.status(HttpStatusCode.OK).json({
          status: 1,
          message: 'Puntaje NEM obtenido (máximo del grupo).',
          data: maxScoreForGroup
        })
      }

      return res.status(HttpStatusCode.NOT_FOUND).json({
        status: 0,
        message: `No se encontró un puntaje para el grupo '${grupo}' y el NEM proporcionado.`
      })
    }

    res.status(HttpStatusCode.OK).json({
      status: 1,
      message: 'Puntaje NEM obtenido correctamente.',
      data: scoreRecord
    })
  } catch (error) {
    errorHandler(error, req, res)
  }
}

/**
 * Obtiene todos los registros de la tabla de puntajes NEM.
 * Útil para propósitos de administración o debugging.
 */
const getAllNemScores = async (req, res, next) => {
  try {
    const allScores = await NemScores.findAll()
    res.status(HttpStatusCode.OK).json({
      status: 1,
      message: 'Todos los puntajes NEM obtenidos.',
      data: allScores
    })
  } catch (error) {
    console.log(' error :', error)
    errorHandler(error, req, res)
  }
}

export {
  getNemScoreByValue,
  getAllNemScores
}
