import "dotenv/config";
import { MailerSend, EmailParams, Sender, Recipient } from "mailersend";
import { Users } from "../models/users/users.js";

const mailerSend = new MailerSend({
  apiKey: process.env.MAILERSEND_API_KEY,
});

const findUserByEmail = async (email) => {
  return await Users.findOne({where: {email}})
}

const sentFrom = new Sender("no-reply@careersearch.cl", "CareerSearch");

export async function sendPasswordResetEmail(userEmail) {
  // Link directo a la vista de tu app (ej: app móvil o web)
  // const resetLink = `http://localhost:5173/reset-password?email=${encodeURIComponent(userEmail)}`; // o deep link: miapp://reset-password
  const resetLink = `careersearchapp://reset-password?email=${encodeURIComponent(userEmail)}`
  const recipients = [new Recipient(userEmail, "Usuario")];

  const user = await findUserByEmail(userEmail);

const emailParams = new EmailParams()
  .setFrom(sentFrom)
  .setTo([new Recipient(userEmail, user.nombre)])
  .setSubject("Recupera tu contraseña 🔑") // obligatorio
  .setTemplateId("3zxk54vy5yq4jy6v")
  .setPersonalization([
    {
      email: userEmail,
      data: {
        name: user.nombre || "Usuario",
        account_name: "CareerSearch", // ← sin puntos
        reset_link: resetLink,
        support_email: "soporte@careersearch.cl",
      },
    },
  ]);


  try {
    const response = await mailerSend.email.send(emailParams);
    console.log("Correo enviado ✅", response);
  } catch (error) {
    console.error("Error enviando correo ❌", error);
  }
}