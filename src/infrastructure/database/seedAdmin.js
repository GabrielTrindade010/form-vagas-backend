require('dotenv').config();
const bcrypt = require('bcryptjs');
const sequelize = require('./index');
const AdminUserModel = require('./models/AdminUserModel');

async function seedAdmin() {
  try {
    await sequelize.authenticate();
    console.log('Conectado ao banco para o seed...');

    const email = process.env.ADMIN_SEED_EMAIL || 'admin@formeld.com';
    const senha = process.env.ADMIN_SEED_PASSWORD || 'Admin@FormelD2026';
    const nome = process.env.ADMIN_SEED_NOME || 'Administrador Principal';

    let user = await AdminUserModel.findOne({ where: { email } });
    const senhaHash = await bcrypt.hash(senha, 12);

    if (user) {
      console.log(`Usuário ${email} já existe. Atualizando dados de seed...`);
      user.senhaHash = senhaHash;
      user.nome = nome;
      user.role = 'admin';
      user.ativo = true;
      await user.save();
    } else {
      console.log(`Criando novo usuário administrador: ${email}...`);
      user = await AdminUserModel.create({
        nome,
        email,
        senhaHash,
        role: 'admin',
        ativo: true,
      });
    }

    console.log('Admin seed concluído com sucesso!');
    console.log(`Email: ${email}`);
    console.log(`Role: admin`);
  } catch (error) {
    console.error('Erro ao executar seed do admin:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  seedAdmin().then(() => process.exit(0));
}

module.exports = seedAdmin;
