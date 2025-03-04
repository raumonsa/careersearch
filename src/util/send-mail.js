import nodemailer from 'nodemailer'
import sendgridTransport from 'nodemailer-sendgrid-transport'
import logger from './logger.js'
import { sequelizeTenant } from './database.js'
import { QueryTypes } from 'sequelize'

const transporter = nodemailer.createTransport(
  sendgridTransport({
    auth: {
      api_key: process.env.SENDGRID_API_KEY
    }
  })
)

const sendMail = (to, from, subject, body) => {
  if (process.env.SEND_EMAILS === 'false') {
    logger.info('Emails are disabled')
    return
  }

  transporter.sendMail({
    to,
    from: from || 'noreply@syscode.cloud',
    subject,
    html: body
  }).then(() => {
    logger.info('Email sent')
  }).catch((error) => {
    logger.error(error)
  })
}

const sendMailToStudents = async (tenantConnection) => {
  const result = await sequelizeTenant(tenantConnection)
    .query(
      'SELECT ds_value FROM upl_config WHERE ds_property="NOTIFICATIONS" AND ds_key="unapp"',
      { type: QueryTypes.SELECT, plain: true })
  return result.ds_value === '1'
}

export {
  sendMail,
  sendMailToStudents
}
