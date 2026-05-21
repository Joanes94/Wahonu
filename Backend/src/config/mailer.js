const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const sendMail = async ({ to, subject, html }) => {
  const mailOptions = {
    from: `"${process.env.FROM_NAME}" <${process.env.FROM_EMAIL}>`,
    to,
    subject,
    html,
  };
  return transporter.sendMail(mailOptions);
};

const emailTemplates = {
  resetPassword: (name, resetUrl) => `
    <!DOCTYPE html>
    <html>
    <head><meta charset="UTF-8"></head>
    <body style="font-family: 'Segoe UI', sans-serif; background: #f5f5f5; margin:0; padding:20px;">
      <div style="max-width:500px; margin:0 auto; background:#fff; border-radius:12px; overflow:hidden; box-shadow:0 4px 20px rgba(0,0,0,0.08);">
        <div style="background: linear-gradient(135deg, #FF6B35, #F7C59F); padding:30px; text-align:center;">
          <h1 style="color:#fff; margin:0; font-size:28px; letter-spacing:2px;">Wahonù</h1>
          <p style="color:rgba(255,255,255,0.85); margin:5px 0 0;">🛒 Votre marché en ligne</p>
        </div>
        <div style="padding:30px;">
          <h2 style="color:#1a1a2e; margin-top:0;">Réinitialisation de mot de passe</h2>
          <p style="color:#555; line-height:1.6;">Bonjour <strong>${name}</strong>,</p>
          <p style="color:#555; line-height:1.6;">Vous avez demandé à réinitialiser votre mot de passe. Cliquez sur le bouton ci-dessous. Ce lien expire dans <strong>1 heure</strong>.</p>
          <div style="text-align:center; margin:30px 0;">
            <a href="${resetUrl}" style="background:#FF6B35; color:#fff; padding:14px 32px; border-radius:8px; text-decoration:none; font-weight:600; font-size:16px; display:inline-block;">
              Réinitialiser mon mot de passe
            </a>
          </div>
          <p style="color:#999; font-size:13px;">Si vous n'avez pas fait cette demande, ignorez cet email. Votre mot de passe reste inchangé.</p>
          <hr style="border:none; border-top:1px solid #eee; margin:20px 0;">
          <p style="color:#bbb; font-size:12px; text-align:center;">© 2024 Wahonù — L'Afrique commerce ensemble</p>
        </div>
      </div>
    </body>
    </html>
  `,

  welcome: (name, role) => `
    <!DOCTYPE html>
    <html>
    <head><meta charset="UTF-8"></head>
    <body style="font-family: 'Segoe UI', sans-serif; background: #f5f5f5; margin:0; padding:20px;">
      <div style="max-width:500px; margin:0 auto; background:#fff; border-radius:12px; overflow:hidden; box-shadow:0 4px 20px rgba(0,0,0,0.08);">
        <div style="background: linear-gradient(135deg, #FF6B35, #F7C59F); padding:30px; text-align:center;">
          <h1 style="color:#fff; margin:0; font-size:28px; letter-spacing:2px;">Wahonù</h1>
          <p style="color:rgba(255,255,255,0.85); margin:5px 0 0;">🛒 Votre marché en ligne</p>
        </div>
        <div style="padding:30px;">
          <h2 style="color:#1a1a2e;">Bienvenue sur Wahonù ! 🎉</h2>
          <p style="color:#555; line-height:1.6;">Bonjour <strong>${name}</strong>,</p>
          <p style="color:#555; line-height:1.6;">
            Votre compte ${role === 'vendor' ? 'vendeur' : 'client'} a bien été créé. 
            ${role === 'vendor' ? 'Vous pouvez maintenant créer votre boutique et commencer à vendre !' : 'Explorez les boutiques et faites vos achats !'}
          </p>
          <hr style="border:none; border-top:1px solid #eee; margin:20px 0;">
          <p style="color:#bbb; font-size:12px; text-align:center;">© 2024 Wahonù — L'Afrique commerce ensemble</p>
        </div>
      </div>
    </body>
    </html>
  `,
};

module.exports = { sendMail, emailTemplates };
