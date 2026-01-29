import Sequelize, { where } from 'sequelize'
import { errorHandler } from '../../util/error-handler.js'
import HttpStatusCode from '../../util/http-status-code.js'
import { calificacion, Categorias } from '../../models/users/feedback.js'
import { Users } from '../../models/users/users.js'

const { Op } = Sequelize

    const getCategories = async (req, res, next) => {
        try {
            const categories = await Categorias.findAll(
                { where: { categoría: ['Problema encontrado', 'Recomienda App'] } }
            )

            return res.status(HttpStatusCode.OK).json({
                message: 'Categories fetched successfully',
                success: true,
                data: categories
            })
        } catch (error) {
            return errorHandler(res, error)
        }
    }

    const createFeedback = async (req, res, next) => {
        try {
            const { feedbackDifficulty,ratingStars,feedbackIssue, comments,recommendRange } = req.body
            const {email} = req.params

            console.log(ratingStars)

            const user = await Users.findOne({ where: { email: email } })
            if (!user) {
                return res.status(HttpStatusCode.NOT_FOUND).json({
                    message: 'User not found',
                    success: false
                })
            }

            const feedbackExists = await calificacion.findOne({ where: { id_usuario: user.id_usuario } })
            if (feedbackExists) {
                return res.status(HttpStatusCode.CONFLICT).json({
                    message: 'Ya enviaste tu feedback anteriormente',
                    success: false
                })
            }
            
            const newFeedback = await calificacion.create({
                id_usuario: user.id_usuario,
                usabilidad: feedbackDifficulty,
                problema_encontrado: feedbackIssue,
                comentarios: comments,
                rating_stars: ratingStars,
                fecha_calificacion: Sequelize.literal('GETDATE()'),
                recomienda_app: recommendRange
                })
            return res.status(HttpStatusCode.CREATED).json({
                message: 'Feedback created successfully',
                success: true,
                data: newFeedback
            })
        } catch (error) {
            return errorHandler(error, req, res, next)
        }
    }

    const hasSentFeedback = async (req, res, next) => {
        try {
            const {email} = req.params

            const user = await Users.findOne({ where: { email: email } })
            if (!user) {
                return res.status(HttpStatusCode.NOT_FOUND).json({
                    message: 'User not found',
                    success: false
                })
            }
            const feedback = await calificacion.findOne({ where: { id_usuario: user.id_usuario } })
            return res.status(HttpStatusCode.OK).json({
                message: 'Feedback fetch successfully',
                success: true,
                data: feedback ? true : false
            })
        } catch (error) {
            return errorHandler(error, req, res, next)

        }
    }
export {
    getCategories,
    createFeedback,
    hasSentFeedback
 
}
